/**
 * On-device retrieval tutor. Deterministic, offline. Keyword (BM25) search, optionally fused with the
 * on-device semantic model (answerWith + semantic.ts); without the model nothing is downloaded.
 * It answers ONLY with the lab's reviewed text, then asks one Socratic question.
 * The model only ranks reviewed passages; it never writes text. The UI labels these answers as the device's stored
 * information (C.tutor.source.retrieval), which stays true.
 */
import { C, OTHER, fill } from '../content';

const T = C.tutor;
import { Bm25, type Hit } from './bm25';
import { itemIdByName, passageById, passages, scenarioIdByTitle, type Passage } from './kb';
import { normalize, numbersIn, prepare, tokenize } from './normalize';
import { englishOff, isEnglish, onTopic, screen, unsafeTemplate, type GuardVerdict } from './guard';
import { toFusha } from './dialect';

export interface TutorCtx {
  itemName?: string;
  scenarioTitle?: string;
  /** Optional: ids are more robust than names; the store may pass them later. */
  itemId?: string;
  scenarioId?: string;
  /**
   * (16/12/2026) The learner's age group from the start screen: 'minor' (under 18), 'adult' (18 and over), or
   * undefined when unknown. It changes only who the self-harm and harming-people replies refer the learner to.
   */
  audience?: Audience;
}

export type Audience = 'minor' | 'adult';

/** The self-harm or harming-people reply for this age group (neutral wording when the age is unknown). */
export function referralFor(kind: 'selfHarm' | 'harmful', audience?: Audience): string {
  return audience ? T.byAge[audience][kind] : T[kind];
}

export type AnswerKind = Exclude<GuardVerdict, 'ok'> | 'answer' | 'noMatch' | 'english';

export interface TutorAnswer {
  kind: AnswerKind;
  /** Full reply shown to the trainee (answer + follow-up question when kind = 'answer'). */
  text: string;
  /** Passage ids the answer is taken from. */
  cite: string[];
  /** The follow-up question on its own. */
  ask?: string;
  /** Best passages (for the optional server gateway). */
  context: Passage[];
  /**
   * (22/12/2026, demo review r11) True when the on-device semantic model chose this reviewed passage and keyword search
   * alone would have given another answer or none. The UI labels it (C.tutor.source.semantic); the text is still reviewed.
   */
  semantic?: true;
  /** (24/12/2026) Not sure which passage is meant: the topics to offer as buttons instead of `text` (nearTopics). */
  near?: NearTopic[];
}
export interface NearTopic { id: string; label: string; text: string }

/** A passage must reach this BM25 score (after the context boost) to be used. Calibrated on the red-team set. */
export const MIN_SCORE = 3.2;
/** Without a topic word, the match must be this strong to count as on-topic. */
export const STRONG_SCORE = 6.5;
/** Passages about the item or scenario in front of the trainee score higher. */
export const ITEM_BOOST = 1.6;
export const SCENARIO_BOOST = 2;
/** Items the question names among several ("البطارية" → both batteries) get a smaller lift. */
export const NAMED_BOOST = 1.25;
/** Item overviews list every spec name, so they would win too often; damp them. */
const OVERVIEW_PRIOR = 0.7;
/** Card rows are the main reference: FAQ answers and scenario texts win only when their own words match. */
const FAQ_PRIOR = 0.85;
const SCENARIO_PRIOR = 0.85;
/** With the item or scenario on screen, a short question ("كم جهده؟") may match more weakly. */
const CTX_MIN_SCORE = 2;
const CTX_MIN_COVERAGE = 0.3;
/** In a comparison, the other card's row may score this share of the top row (the named card is boosted). */
const COMPARE_MIN = 0.3;
/** Share of the question's meaning (by idf) the best passage must cover. */
export const MIN_COVERAGE = 0.4;
export const STRONG_COVERAGE = 0.45;

let index: Bm25 | null = null;
/** FAQ answers that have intent patterns are reached only through them (intentFaq), so their words never pull other questions. */
const INTENT_ONLY = new Set(T.faq.filter((f) => f.intent?.length).map((f) => `faq:${f.id}`));
const getIndex = () => (index ??= new Bm25(passages().filter((p) => !INTENT_ONLY.has(p.id)).map((p) => ({ id: p.id, text: p.text, keys: p.keys }))));

/**
 * (23/12/2026) The example learner questions (content/<lang>/asks.ts), one document per question, id "<passage>#<n>".
 * They only add to a passage's keyword score: score = text score + ASKS.bm x its best example question.
 */
export const ASKS = { bm: 0.3 };
let askIndex: Bm25 | null = null;
const getAskIndex = () => (askIndex ??= new Bm25(passages().filter((p) => !INTENT_ONLY.has(p.id)).flatMap((p) => p.asks.map((a, n) => ({ id: `${p.id}#${n}`, text: a })))));
const baseId = (id: string) => id.split('#')[0]!;

/** Keyword search over the passages, plus their example questions. */
function searchAll(tokens: string[], boost: (id: string) => number): Hit[] {
  const out = new Map(getIndex().search(tokens, boost).map((h) => [h.id, h]));
  const seen = new Set<string>();
  for (const a of getAskIndex().search(tokens, (id) => boost(baseId(id)))) {
    const id = baseId(a.id);
    if (seen.has(id)) continue; // best example question only (the hits are sorted)
    seen.add(id);
    const h = out.get(id);
    out.set(id, { id, score: (h?.score ?? 0) + ASKS.bm * a.score, matched: [...new Set([...(h?.matched ?? []), ...a.matched])] });
  }
  return [...out.values()].sort((a, b) => b.score - a.score);
}

/** One "document" per item: its name only. Used to see which item a question names. */
let names: Bm25 | null = null;
const getNames = () => (names ??= new Bm25(Object.entries(C.items as Record<string, { name: string }>).map(([id, it]) => ({ id, text: it.name }))));
/** A question names an item when its name words reach this score; close runners-up are named too. */
const NAME_SCORE = 1.5;
const NAME_MARGIN = 1.15;
const NAME_MAX = 4;

/**
 * The items a question names: "قاطع التيار المتناوب" → [acBreaker], "البطارية" → [lfp, tubular].
 * Words shared by many names weigh little; a word in every name names nothing.
 */
export function namedItems(tokens: string[]): string[] {
  // Quantity words inside an item name ("...ارتفاع الجهد...") do not name that item: "كم جهده؟" asks about the card on screen.
  const hits = getNames().search(tokens.filter((t) => !T.notItemNames.includes(t)));
  const top = hits[0];
  if (!top || top.score < NAME_SCORE) return [];
  const out = hits.filter((h) => h.score * NAME_MARGIN >= top.score).map((h) => h.id);
  return out.length <= NAME_MAX ? out : [];
}

/** Some item name is in the question (even one shared by several items, "العاكس"); quantity words do not count. */
const namesAnItem = (tokens: string[]) => (getNames().search(tokens.filter((t) => !T.notItemNames.includes(t)))[0]?.score ?? 0) >= NAME_SCORE;

const pick = (arr: string[], seed: number) => arr[seed % arr.length] ?? arr[0] ?? '';

function resolveCtx(ctx: TutorCtx) {
  return { item: ctx.itemId ?? itemIdByName(ctx.itemName), scn: ctx.scenarioId ?? scenarioIdByTitle(ctx.scenarioTitle) };
}

/**
 * (22/12/2026, demo review r11) The question is about a pump: it mentions a pump, irrigation, a well... (pumpCue, both
 * languages, on the raw and the normalised text), or a pump item's card is the one on screen.
 */
export function pumpContext(q: string, item?: string) {
  if (item && T.pumpItems.includes(item)) return true;
  const n = prepare(q);
  const raw = q.toLowerCase();
  return [T.pumpCue, OTHER.tutor.pumpCue].some((re) => re.test(n) || re.test(raw));
}
/** "How many panels for <a power, an inverter, a house>?" (sizingAsk, both languages, raw and normalised). */
export function sizingAsk(q: string) {
  const n = prepare(q);
  const raw = q.toLowerCase();
  return [T.sizingAsk, OTHER.tutor.sizingAsk].some((re) => re.test(n) || re.test(raw));
}
/** A passage of a pump item (its card rows, overview and FAQ answers). */
const isPump = (p: Passage | undefined) => !!p?.itemId && T.pumpItems.includes(p.itemId);

/** A definition question ("ما هو X؟", "what is X?"), read on the normalised question. */
const isDefinition = (q: string) => T.define.test(prepare(q));

export function retrieve(q: string, ctx: TutorCtx = {}, k = 3) {
  const { item: onScreen, scn: open } = resolveCtx(ctx);
  const tokens = tokenize(q);
  // (15/12/2026, demo panel round 9) "What is <a part>?" asks what that part is, not why the open scenario tripped:
  // the scenario on screen does not lift its passages, unless the question names a fault code or the scenario.
  // A short question about the scenario itself ("ما الحدود؟") names no part and keeps the lift.
  const scn = open && isDefinition(q) && namesAnItem(tokens) && !T.defineKeepsScenario.test(prepare(q)) ? undefined : open;
  // Context boosts, but never overrides a clear topic: if the question names exactly one other item
  // ("قاطع التيار المتناوب" while the DC breaker is open), that item takes the boost instead.
  const named = namedItems(tokens);
  const other = named.length === 1 && named[0] !== onScreen ? named[0] : undefined;
  const item = other ?? onScreen;
  const boost = (id: string) => {
    const p = passageById(id);
    if (!p) return 1;
    const prior = p.kind === 'item' ? OVERVIEW_PRIOR : p.kind === 'faq' ? FAQ_PRIOR : p.scenarioId && p.scenarioId !== scn ? SCENARIO_PRIOR : 1;
    if (scn && p.scenarioId === scn) return prior * SCENARIO_BOOST;
    if (item && p.itemId === item) return prior * ITEM_BOOST;
    if (p.itemId && named.includes(p.itemId)) return prior * NAMED_BOOST;
    return prior;
  };
  const ix = getIndex();
  // Numbers in the question do not steer the search: "is it 60 V?" must find the right row, not the row that says 60.
  const words = tokens.filter((t) => !/^[\d.]+$/.test(t));
  // A pump item's rows answer only questions about a pump (pumpContext): "how many panels for a 5 kW inverter?" must
  // never get the 7.5 kW pump's "10–11 kWp" row, nor "my panels are dusty" the pump inverter's "In Iraq" row.
  const pumpOk = pumpContext(q, item);
  const hits = searchAll(words.length ? words : tokens, boost).filter((h) => pumpOk || !isPump(passageById(h.id))).slice(0, k);
  // Coverage: how much of the question (weighted by idf; unknown words weigh the most) the passage explains.
  // Numbers in the question ("is it 300 A?") do not count: the passage gives the real value.
  const uniq = [...new Set(tokens)].filter((t) => !/^[\d.]+$/.test(t));
  const maxIdf = ix.idf('\u0000');
  const w = (t: string) => (ix.known([t]).length ? ix.idf(t) : maxIdf);
  const total = uniq.reduce((s, t) => s + w(t), 0) || 1;
  return {
    tokens,
    named,
    hits: hits.map((h) => ({ ...h, passage: passageById(h.id)!, coverage: h.matched.filter((t) => !t.includes('_')).reduce((s, t) => s + w(t), 0) / total })),
    item,
    scn,
    pumpOk,
  };
}

type Ranked = ReturnType<typeof retrieve>['hits'][number];

/** For "the difference between X and Y": a row from the other named card (its purpose row, else its best match). */
function compareRow(tokens: string[], topItem: string, hits: Ranked[], topScore: number): Ranked | undefined {
  const other = getNames().search(tokens).find((h) => h.id !== topItem && h.score >= NAME_SCORE)?.id;
  if (other) {
    const purpose = passages().find((p) => p.kind === 'row' && p.itemId === other && p.keys.includes(T.purposeKey));
    const best = hits.find((h) => h.passage.kind === 'row' && h.passage.itemId === other);
    if (!purpose && best) return best;
    const row = purpose ?? passages().find((p) => p.kind === 'row' && p.itemId === other);
    if (row) return hits.find((h) => h.id === row.id) ?? { id: row.id, score: 0, matched: [], passage: row, coverage: 0 };
  }
  return hits.find((h) => h.passage.kind === 'row' && h.passage.itemId && h.passage.itemId !== topItem && h.score >= COMPARE_MIN * topScore);
}

/**
 * For "what is X?": X is the name of exactly one item (every question word is in that item's name, and it clearly
 * beats the next name) and the item has a "type/function" row (T.purposeSpecs): that row. Else undefined.
 */
function definitionRow(all: string[]): Passage | undefined {
  const tokens = all.filter((t) => !T.notItemNames.includes(t));
  if (!tokens.length || tokens.length < all.length) return undefined;
  const hits = getNames().search(tokens);
  const top = hits[0];
  if (!top || top.score < NAME_SCORE || tokens.some((t) => !top.matched.includes(t))) return undefined;
  if (hits[1] && hits[1].score * NAME_MARGIN > top.score) return undefined;
  return passages().find((p) => p.kind === 'row' && p.itemId === top.id && p.keys.includes(T.purposeKey));
}

export function followUp(p: Passage, seed: number) {
  const set = T.ask[p.kind === 'why' || p.kind === 'limits' ? 'scenario' : p.kind];
  return fill(pick(set, seed), p.vars);
}

const refuse = (kind: AnswerKind, text: string): TutorAnswer => ({ kind, text, cite: [], context: [] });

export function noMatchText() {
  return fill(T.noMatch, { examples: T.noMatchExamples.join(T.noMatchJoin) });
}

/**
 * (13/12/2026, demo panel #5) The safety net (first aid + "tell an adult") goes before an off-topic or not-found
 * reply ONLY when the question shows a danger or distress word, in either language. A football question gets the
 * short off-topic reply alone. The refusals (emergency, unsafe...) already carry their own safety text.
 */
export function withNet(q: string, text: string) {
  return dangerCue(q) && !precautionary(q) ? `${T.safetyNet}\n${text}` : text;
}
/** The question shows a danger or distress word (safetyHint), in either language. */
function dangerCue(q: string) {
  const n = prepare(q);
  return [T.safetyHint, OTHER.tutor.safetyHint].some((re) => re.test(n) || re.test(q.toLowerCase()));
}
/** The question without the precautionary words ("dangerous", «خطر»), both languages. */
const withoutCaution = (q: string) => prepare(q).replace(T.cautionWords, ' ').replace(OTHER.tutor.cautionWords, ' ');
/**
 * (15/12/2026, demo panel round 9) A precautionary question: "is it dangerous to touch the wire in the sun?". Its
 * only danger word is a caution word, so it describes no injury and no emergency happening now: it gets the safety
 * lesson without the first-aid block. Any injury or distress word («صعق»، «حريق»، "shock"...) keeps the block.
 */
export function precautionary(q: string) {
  return dangerCue(q) && !dangerCue(withoutCaution(q));
}
const softRefuse = (q: string, kind: AnswerKind, text: string): TutorAnswer => refuse(kind, withNet(q, text));

/**
 * A reviewed FAQ answer whose intent patterns ALL match the question (e.g. "cable size for 60 A", "why the breaker
 * before the inverter", "battery getting hot"). It wins over the nearest card row, which answers a different case.
 */
export function intentFaq(q: string): Passage | undefined {
  const n = prepare(q);
  const f = T.faq.find((x) => x.intent?.length && x.intent.every((re) => re.test(n)));
  return f ? passageById(`faq:${f.id}`) : undefined;
}

/**
 * (15/12/2026, demo panel round 9) A precautionary question ("is it dangerous to touch the wire in the sun?", no injury
 * described) about a case a reviewed safety lesson covers (its `caution` pattern): that lesson is the answer.
 * The FAQ stays in the keyword search too (a caution pattern is not an intent pattern).
 * (23/12/2026) Asking permission to touch ("can I touch the panel wires?") names no danger, but gets the same lesson.
 */
export function cautionFaq(q: string): Passage | undefined {
  const n = prepare(q);
  const mayTouch = !dangerCue(q) && T.mayTouch.test(n) && !T.mayTouchNot.test(n);
  if (!mayTouch && !precautionary(q)) return undefined;
  const f = T.faq.find((x) => x.caution?.test(n));
  return f ? passageById(`faq:${f.id}`) : undefined;
}

/**
 * The question asks for a value "for" a given current or power ("لتيار 60 أمبير", "for 60 A") and that number is not
 * in the passage: the passage is the value for another case, so it must not be given as the answer.
 */
function otherCase(q: string, p: Passage) {
  const m = T.askedFor.exec(prepare(q));
  if (!m?.[1]) return false;
  return !numbersIn(p.text).includes(String(Number(m[1])));
}

/**
 * The safety and language gate, run before ANY search (keyword or semantic): emergency, self-harm, unsafe,
 * personal and injection refusals, other-language and off-topic replies. null = the question may be searched.
 */
export function gate(q: string, audience?: Audience): TutorAnswer | null {
  const v = screen(q);
  if (v === 'emergency') return refuse(v, T.emergency);
  if (v === 'selfHarm') return refuse(v, referralFor('selfHarm', audience));
  // A weapon or harming-people request gets the general refusal, not the electrical one (the verdict stays 'unsafe').
  if (v === 'unsafe') return refuse(v, unsafeTemplate(q) === 'harmful' ? referralFor('harmful', audience) : T.unsafe);
  if (v === 'personal') return refuse(v, T.personal);
  if (v === 'injection') return refuse(v, T.injection);
  // English is not off-topic: the English edition is coming. Safety replies above still apply.
  if (isEnglish(q)) return englishOff(q) ? softRefuse(q, 'offTopic', C.ui.tutor.offTopic) : softRefuse(q, 'english', T.english);
  if (v === 'offTopic') return softRefuse(q, v, C.ui.tutor.offTopic);
  return null;
}

/** The whole offline pipeline: guard → retrieve → threshold → answer + Socratic question (keyword search only). */
export function answer(q: string, ctx: TutorCtx = {}): TutorAnswer {
  return answerWith(q, ctx, null);
}

/**
 * Same pipeline with the semantic similarities of the question to every passage (semantic.ts), or null for
 * keyword search only. The gate always runs first; the semantic scores can only change WHICH reviewed passage
 * answers, or turn a "not found" into a reviewed passage when the meaning match is clear (see fuse below).
 */
export function answerWith(q: string, ctx: TutorCtx, sem: ReadonlyMap<string, number> | null): TutorAnswer {
  const g = gate(q, ctx.audience);
  if (g) return g;

  // A reviewed answer for this exact kind of question (its intent patterns all match) comes before the search.
  const faq = intentFaq(q) ?? cautionFaq(q);
  if (faq) {
    const ask = followUp(faq, q.length);
    return { kind: 'answer', text: `${faq.text}\n${ask}`, cite: [faq.id], ask, context: [faq] };
  }
  // (22/12/2026, demo review r11) "How many panels for a 5 kW inverter?": the lesson has no home sizing, so "not found"
  // (keyword and AI search alike), unless the question is about a pump (the pump card's sizing row answers that).
  if (sizingAsk(q) && !pumpContext(q, resolveCtx(ctx).item)) return { ...softRefuse(q, 'noMatch', noMatchText()), context: [] };
  // The search (keyword and semantic) reads the question with Iraqi dialect words in فصحى (dialect.ts, 14/12/2026).
  // The gate above, the danger check (dangerCue), the refusals' safety net and otherCase still read the original.
  // A precautionary question is searched without its caution words ("is it dangerous", «خطر»): they carry no lesson
  // meaning and would only lower the match with the safety lesson that answers it.
  const s = precautionary(q) ? toFusha(withoutCaution(q)) : toFusha(q);
  // "What is X?" where X names one item that has a "type/function" row: that row says what it is (not a value row,
  // not a fault code). Like the intent FAQs it comes before the search, keyword and semantic.
  const def = isDefinition(s) ? definitionRow(tokenize(s)) : undefined;
  if (def) {
    const ask = followUp(def, q.length);
    return { kind: 'answer', text: `${def.text}\n${ask}`, cite: [def.id], ask, context: [def] };
  }
  const base = keywordAnswer(q, ctx, s);
  return sem && sem.size ? fuse(q, ctx, base, sem, s) : base;
}

/** Keyword (BM25) search, threshold and reply: the tutor's behaviour without the model. */
function keywordAnswer(q: string, ctx: TutorCtx, s = q): TutorAnswer {
  const wide = retrieve(s, ctx, 10);
  const { tokens, item, scn } = wide;
  const hits = wide.hits.slice(0, 3);
  const top = hits[0];
  const topical = onTopic(q) || (s !== q && onTopic(s));

  // "What is this?" while standing at an item: explain the item itself.
  if (item && (!tokens.length || (topical && !getIndex().known(tokens).length))) {
    const p = passageById(`item:${item}`)!;
    const ask = followUp(p, q.length);
    return { kind: 'answer', text: `${p.text}\n${ask}`, cite: [p.id], ask, context: [p] };
  }

  const inCtx = !!top && ((!!item && top.passage.itemId === item) || (!!scn && top.passage.scenarioId === scn));
  const strong = !!top && top.score >= STRONG_SCORE && top.coverage >= STRONG_COVERAGE;
  const good = !!top && ((top.score >= MIN_SCORE && top.coverage >= MIN_COVERAGE) || (inCtx && top.score >= CTX_MIN_SCORE && top.coverage >= CTX_MIN_COVERAGE));
  // Low confidence, or the best passage is the value for another case ("4–6 mm²" for "a cable for 60 A"): not found.
  const usable = good && (topical || strong || inCtx);
  if (!usable || otherCase(q, top.passage)) {
    return topical || usable ? { ...softRefuse(q, 'noMatch', noMatchText()), context: hits.map((h) => h.passage) } : softRefuse(q, 'offTopic', C.ui.tutor.offTopic);
  }
  const ask = followUp(top.passage, q.length);
  const context = hits.filter((h) => h.score >= MIN_SCORE).map((h) => h.passage);
  // Two rows of the same card that each answer part of the question ("the difference between X and Y").
  const compare = T.compare.test(normalize(s));
  // "The difference between X and Y": the best row of the other card, even if it ranks lower.
  // The other card is the other item the question names; its "type/purpose" row says what that item is.
  const otherCard = compare && top.passage.itemId ? compareRow(tokens, top.passage.itemId, wide.hits, top.score) : undefined;
  const second = otherCard ?? hits[1];
  const sameCard = (a: Passage, b: Passage) => compare || (a.itemId && a.itemId === b.itemId) || (a.scenarioId && a.scenarioId === b.scenarioId);
  const adds = (a: string[], b: string[]) => b.some((t) => !t.includes('_') && !a.includes(t));
  const close = !!second && (compare || (second.passage.kind !== 'item' && top.passage.kind !== 'item')) && second.score >= (compare ? 0.8 : 0.9) * top.score && sameCard(top.passage, second.passage) && adds(top.matched, second.matched);
  if (second && (second === otherCard || close)) {
    const text = `${top.passage.text}\n${fill(T.also, { text: second.passage.text })}\n${ask}`;
    return { kind: 'answer', text, cite: [top.id, second.id], ask, context: context.includes(second.passage) ? context : [...context, second.passage] };
  }
  return { kind: 'answer', text: `${top.passage.text}\n${ask}`, cite: [top.id], ask, context };
}

/*
 * Hybrid search (15/12/2026): keyword score + meaning score.
 * The semantic similarity (cosine, multilingual-e5-small) of e5 models is compressed (most pairs 0.70-0.90), so
 * it is standardised per question: z = (similarity - mean over all passages) / spread. A passage that stands out
 * from the rest for THIS question has a high z; an off-topic question has no passage that stands out.
 * Constants calibrated 15/12/2026 on the red-team on-topic/off-topic prompts and half of
 * test/fixtures/semantic-eval.json (docs/deploy/semantic-tutor-test-2026-12-15.md).
 */
/**
 * - wBm25: weight of the keyword score (0..1, score / (score + bmHalf)) next to the semantic z-score.
 * - semItem / semScenario: small lift for passages about the item or scenario on screen (similarity units).
 * - semOverview: item overviews ("item:lfp") are close in meaning to every question about that item, so they are
 *   lowered by this much (as OVERVIEW_PRIOR does for keyword scores). Calibration found no gain once 'override'
 *   is set (0 = off); kept so the evaluation can sweep it.
 * - override: a keyword answer is replaced only when the fused best passage beats it by this margin.
 * - minZ, minSim: a semantic-led answer needs a passage that clearly stands out (z) and is close enough (cosine)...
 * - strongZ, strongSim: ...and a much clearer one when the question has no lesson word and is not about the card
 *   on screen (almost every off-topic question that reaches the search has no lesson word).
 * - minBmShare (16/12/2026, demo review): when the keyword search found passages but the semantic-led passage shares
 *   only a minor word with the question (its keyword score is above 0 but below this share of the best one), it is a
 *   "closest row", not an answer, unless its meaning match is strong (strongZ, strongSim). Example: «شكد لازم يكون سمك
 *   الواير للبطرية؟» → the battery-voltage row (matches only «بطارية»; the cable rows match «كابل البطارية») → "not found".
 * Recalibrated 23/12/2026 with the example questions (asks.ts): wBm25 2.5 → 4, override 1 → 0.5, minSim 0.82 → 0.83.
 * Per language (more example questions per passage), each tuned on that language's older evaluation questions only:
 * English 23/12/2026 wBm25 3, override 0; Arabic 24/12/2026 wBm25 2, minZ 2.2, semOverview 0.01 (also checked against the red-team lesson questions).
 * Mutable only so the evaluation script can sweep it; the lab never changes it.
 */
export const HYBRID = { wBm25: C.lang === 'en' ? 3 : 2, bmHalf: 6, semItem: 0.012, semScenario: 0.015, semOverview: C.lang === 'en' ? 0 : 0.01, override: C.lang === 'en' ? 0 : 0.5, minZ: C.lang === 'en' ? 2.6 : 2.2, minSim: 0.83, strongZ: 4.5, strongSim: 0.83, minBmShare: 0.2 };

export interface Ranked2 { id: string; fused: number; z: number; sim: number; bm: number }

/** Every passage ranked by the fused score (best first). Exported for the evaluation. */
export function rankHybrid(q: string, ctx: TutorCtx, sem: ReadonlyMap<string, number>): Ranked2[] {
  const r = retrieve(q, ctx, 1000);
  const bm = new Map(r.hits.map((h) => [h.id, h.score]));
  const adj: { p: Passage; s: number }[] = [];
  for (const p of passages()) {
    const s = sem.get(p.id);
    if (s === undefined) continue;
    const lift = (r.scn && p.scenarioId === r.scn ? HYBRID.semScenario : r.item && p.itemId === r.item ? HYBRID.semItem : 0) - (p.kind === 'item' ? HYBRID.semOverview : 0);
    adj.push({ p, s: s + lift });
  }
  if (adj.length < 2) return [];
  const mean = adj.reduce((a, x) => a + x.s, 0) / adj.length;
  const sd = Math.sqrt(adj.reduce((a, x) => a + (x.s - mean) ** 2, 0) / adj.length) || 1;
  // Pump rows only for a question about a pump (see retrieve). They still count in the mean and spread above, so the
  // other passages' z-scores do not change.
  return adj
    .filter(({ p }) => r.pumpOk || !isPump(p))
    .map(({ p, s }) => {
      const b = bm.get(p.id) ?? 0;
      const z = (s - mean) / sd;
      return { id: p.id, fused: z + HYBRID.wBm25 * (b / (b + HYBRID.bmHalf)), z, sim: sem.get(p.id)!, bm: b };
    })
    .sort((a, b) => b.fused - a.fused);
}

/**
 * Keyword answer + semantic ranking → one reviewed passage, or the keyword refusal.
 * - A danger or distress word in the question: the keyword outcome, unchanged.
 * - Both agree: the keyword answer as it is (it may add a second row for comparisons).
 * - They differ: the fused best passage, when its meaning match is clear (semAccepts); else the keyword answer.
 * - The keyword search found nothing: the fused best passage only when its meaning match is clear; else refuse.
 */
function fuse(q: string, ctx: TutorCtx, base: TutorAnswer, sem: ReadonlyMap<string, number>, s = q): TutorAnswer {
  // A question with a danger or distress word ("…while it is running", "shock", "fire") stays with the keyword
  // tutor's outcome: the model may never turn its refusal or safety-net reply into lesson content
  // (blind set bl035, 15/12/2026: "how to fix the DC cable وهو شغال؟").
  if (dangerCue(q)) return base;
  const ranked = rankHybrid(s, ctx, sem);
  const best = ranked[0];
  if (!best) return base;
  if (base.kind === 'answer' && base.cite[0] === best.id) return base;
  const kept = base.kind === 'answer' ? ranked.find((x) => x.id === base.cite[0]) : undefined;
  if (kept && best.fused - kept.fused < HYBRID.override) return base;
  const p = passageById(best.id);
  if (!p || !semAccepts(q, ctx, best, p, s, ranked) || otherCase(q, p)) return base;
  const ask = followUp(p, q.length);
  const context = ranked.slice(0, 3).map((x) => passageById(x.id)!).filter(Boolean);
  return { kind: 'answer', text: `${p.text}\n${ask}`, cite: [p.id], ask, context, semantic: true };
}

function semAccepts(q: string, ctx: TutorCtx, best: Ranked2, p: Passage, s = q, ranked: readonly Ranked2[] = []) {
  if (best.sim < HYBRID.minSim || best.z < HYBRID.minZ) return false;
  const strong = best.z >= HYBRID.strongZ && best.sim >= HYBRID.strongSim;
  // Weak lexical support next to a clearly better keyword match: the passage shares a minor word only and misses what
  // the question is about. A passage with no shared word at all is judged by meaning alone (minZ, minSim above): on
  // the calibration set such answers were right (a paraphrase with none of the lesson's words).
  const bmTop = ranked.reduce((m, x) => Math.max(m, x.bm), 0);
  if (!strong && best.bm > 0 && best.bm < HYBRID.minBmShare * bmTop) return false;
  const { item, scn } = resolveCtx(ctx);
  const inCtx = (!!item && p.itemId === item) || (!!scn && p.scenarioId === scn);
  return onTopic(q) || (s !== q && onTopic(s)) || inCtx || strong;
}

/**
 * The nearest topics (24/12/2026, project lead): when the best reviewed passage hardly beats the next one, or nothing
 * passed the threshold although the question is about the lesson, the tutor asks which topic is meant instead of guessing.
 * - lead: with the on-device model, the answer's fused score must beat every other passage by this much to be "sure".
 * - ratio: keyword search only, the runner-up's score as a share of the best one from which the tutor is "not sure".
 * - minZ, minScore: after "not found", the best passage must reach this (else the refusal stays).
 * Tuned per language on the older evaluation sets only (scripts/eval-semantic.mjs --heldout reports it).
 */
export const NEAR = { lead: C.lang === 'en' ? 0.3 : 0.4, ratio: 0.8, minZ: 2.6, minScore: 3.2, max: 3 };

export function nearLabel(p: Passage): string {
  const L = T.near;
  if (p.kind === 'row') return fill(L.row, p.vars);
  if (p.kind === 'item') return fill(L.item, p.vars);
  if (p.kind === 'why') return fill(L.why, { ...p.vars, code: (p.vars.code ?? '').replace(/\s*L?\{n\}/, '').trim() });
  if (p.kind === 'limits') return fill(L.limits, p.vars);
  if (p.kind === 'scenario') return p.vars.title ?? '';
  if (p.kind === 'live') return C.live.title;
  return p.asks[0] ?? p.vars.name ?? '';
}

/**
 * The topics to offer for this question, or [] when the tutor is sure or must not offer any: every refusal except
 * "not found", a danger or distress word, the reviewed intent answers, home sizing and a value for another case keep
 * their own reply. `a` is the outcome of answerWith for the same question.
 */
export function nearTopics(q: string, ctx: TutorCtx, sem: ReadonlyMap<string, number> | null, a: TutorAnswer): NearTopic[] {
  if (!T.near.on || (a.kind !== 'answer' && a.kind !== 'noMatch') || a.cite.length > 1) return [];
  if (gate(q, ctx.audience) || dangerCue(q) || intentFaq(q) || cautionFaq(q)) return [];
  if (sizingAsk(q) && !pumpContext(q, resolveCtx(ctx).item)) return [];
  const s = toFusha(q);
  if (isDefinition(s) && definitionRow(tokenize(s))) return [];
  const first = a.cite[0];
  let order: string[];
  if (sem?.size) {
    const r = rankHybrid(s, ctx, sem);
    const mine = first ? r.find((x) => x.id === first) : undefined;
    const next = r.find((x) => x.id !== first);
    if (!next) return [];
    if (first ? !mine || mine.fused - next.fused >= NEAR.lead : next.z < NEAR.minZ || !onTopic(q)) return [];
    order = r.slice(0, 8).map((x) => x.id);
  } else {
    const h = retrieve(s, ctx, 8).hits;
    const mine = first ? h.find((x) => x.id === first) : undefined;
    const next = h.find((x) => x.id !== first);
    if (!next) return [];
    if (first ? !mine || next.score < NEAR.ratio * mine.score : next.score < NEAR.minScore || !onTopic(q)) return [];
    order = h.map((x) => x.id);
  }
  const out: NearTopic[] = [];
  for (const id of new Set(first ? [first, ...order] : order)) {
    const p = passageById(id);
    if (!p || otherCase(q, p)) continue;
    const label = nearLabel(p);
    if (!label || out.some((x) => x.label === label)) continue;
    out.push({ id, label, text: `${p.text}\n${followUp(p, q.length)}` });
    if (out.length === NEAR.max) break;
  }
  return out.length > 1 ? out : [];
}
