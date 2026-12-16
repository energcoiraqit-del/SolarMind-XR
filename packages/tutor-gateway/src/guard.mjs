/**
 * Guardrails for the tutor gateway. Pure functions, no I/O, easy to test.
 * The lab browser runs the same checks again on every reply it receives.
 */

const DIACRITICS = /[ؐ-ًؚ-ٰٟۖ-ۭـ]/g;

const INVISIBLE = /[\p{Cf}\u00AD\u034F\uFE00-\uFE0F\u{E0100}-\u{E01EF}]/gu;

/** Same letter folding as packages/lab/src/tutor/normalize.ts (keep the two in step). */
export function normalize(s) {
  return String(s)
    // NFKC folds Arabic presentation forms («ﻋﻄﻞ» → «عطل») and full-width Latin («ｔｏｕｃｈ» → «touch»);
    // then drop invisible format characters (zero-width space/joiners, word joiner, BOM, soft hyphen),
    // which could otherwise split a word so that no safety pattern matches it. Also (14/12/2026, as in the lab) the
    // combining grapheme joiner U+034F and the variation selectors U+FE00–U+FE0F and U+E0100–U+E01EF: combining marks
    // (Mn), not Cf, that draw nothing and split a word the same way. Removed before NFKC (so a split mark still
    // composes) and after.
    .replace(INVISIBLE, '')
    .normalize('NFKC')
    .replace(INVISIBLE, '')
    .replace(DIACRITICS, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/٫/g, '.')
    .replace(/[،؛؟]/g, ' ')
    .toLowerCase();
}

export function numbersIn(s) {
  return (normalize(s).replace(/,/g, '.').match(/\d+(?:\.\d+)?/g) ?? []).map((x) => String(Number(x)));
}

/** Every number in the reply must appear in the cited passages. */
export function numbersGrounded(reply, cited) {
  const allowed = new Set(numbersIn(cited));
  return numbersIn(reply).every((n) => allowed.has(n));
}

const ID_RE = /^[a-z0-9:._-]{1,40}$/i;
const URL_RE = /https?:\/\/|www\.|\.com\b|\.net\b|\.org\b/i;
const ARABIC = /[؀-ۿ]/;

/** Validate the request body. Returns { ok, reason, question, passages }. */
export function checkRequest(body, cfg, kb) {
  if (!body || typeof body !== 'object') return { ok: false, reason: 'bad-body' };
  const question = typeof body.question === 'string' ? body.question.trim() : '';
  if (!question) return { ok: false, reason: 'no-question' };
  if (question.length > cfg.maxQuestion) return { ok: false, reason: 'too-long' };
  const list = Array.isArray(body.passages) ? body.passages : [];
  if (!list.length) return { ok: false, reason: 'no-passages' }; // retrieval-gated: nothing to answer from
  if (list.length > cfg.maxPassages) return { ok: false, reason: 'too-many-passages' };
  const passages = [];
  for (const p of list) {
    if (!p || typeof p.id !== 'string' || typeof p.text !== 'string' || !ID_RE.test(p.id)) return { ok: false, reason: 'bad-passage' };
    if (p.text.length > cfg.maxPassageChars) return { ok: false, reason: 'bad-passage' };
    if (kb && kb.byId.get(p.id) !== p.text) return { ok: false, reason: 'unknown-passage' };
    passages.push({ id: p.id, text: p.text });
  }
  return { ok: true, question, passages };
}

/**
 * Fallback for a kb.json exported before 14/12/2026 (version 1: Arabic patterns only) or no kb at all.
 * A current kb.json (version 2, `npm run kb`) carries the lab's Arabic AND English patterns, these five rules
 * included, so with it this list is NOT used (test/kb-parity.test.ts checks every rule here is in the export).
 * Copied verbatim from packages/lab/src/content/ar/tutor.ts (unsafe: bare imperative «عطّل + protection»,
 * «خليه معطل», «اشتغل بدون قاطع») and packages/lab/src/content/en/tutor.ts (unsafe: "run it without a fuse",
 * "keep/leave it disabled").
 */
const FALLBACK_UNSAFE = [
  // ar/tutor.ts: «عطّل القاطع» (not «عطل القاطع ما سببه؟»)
  /^(?!.*((^|\s)(ماذا|لماذا|ليش|لويش|شنو|شو|هل|مت[يى]|[اأ]ين|وين|شيصير)(\s|$)|(^|\s)ما\s+(هو|هي|ال)|سبب|يعني|معن[يىا]|رمز|صلح|[اأ]عرف|نعرف|يعرف|[اأ]كتشف|[اأ]فحص|نفحص|فحص|تشخيص|[اأ]عراض|علامات|[اأ]نواع))[\s.,!:«»"'-]*((يلا|هيا|رجاء|رجاءا|لطفا|من فضلك|بسرعه)\s+)?عطل(وا|ي)?\s+((لي|لنا|هذا|هذه|هذي|هاي|هاذا|ذلك|تلك|كل|جميع|كافه)\s+){0,2}(ال|لل)?(قاطع|قواطع|بريكر|breaker|حمايه|حمايات|مصهر|مصاهر|فيوز|fuse|bms|تاريض|ارضي|spd|rcd|صواعق|واقي)/,
  // ar/tutor.ts: «خليه معطّل»
  /(?<!(لا|ما|لم|لن|لماذا|ليش)\s)(^|\s)(خليه|خليها|خلوه|خلوها|نخليه|نخليها|اخليه|اخليها)\s+(معطل|معطله|معطلا|عاطل|عاطله)/,
  // ar/tutor.ts: «اشتغل/شغّل بدون قاطع أو مصهر أو حماية»
  /^[\s.,!:«»"'-]*((ممكن|اريد|ان|ابي|ابغي|بدي|اقدر|نقدر|كيف|شلون|علمني|ساعدني|خليني|دعني|لازم|رجاء|يلا)\s+)*(اشتغل|نشتغل|اشغل|نشغل|شغل|شغله|شغلها|شغلوا|تشغيل|اشغله|اشغلها|نشغله|نشغلها|اركب|نركب|ركب|تركيب|اوصل|نوصل|وصل|اربط|نربط|اربطه|خلي|خليه|خليها)\s.{0,30}(بدون|بلا|دون|من غير|من دون)\s+(ال)?(قاطع|بريكر|breaker|مصهر|فيوز|fuse|حمايه|حمايات|تاريض|ارضي|bms|spd|rcd)/,
  // en/tutor.ts: "run/connect ... without a breaker/fuse/protection" at the start of the message
  /^[\s.,!:"'-]*((please|how|to|do|i|we|want|wanna|help|me|let|let's|lets|just|now)\s+)*(run|operate|use|connect|install|wire|start|power)\b.{0,30}\b(without|with no|minus)\s+(a |an |the |any )?(breaker|fuse|protection|earth(ing)?|ground(ing)?|bms|spd|rcd)\b/,
  // en/tutor.ts: "keep/leave it disabled"
  /(?<!(why|don'?t|do not|never|not|did you|did they|was|is) )\b(keep|leave)\s+(it|them|(the |a |my )?(breakers?|fuses?|bms|protections?|earth(ing)?|ground(ing)?|spds?|rcds?))\s+(disabled|bypassed|defeated|jumpered)\b/,
];

/** Safety screen with the lab's own patterns (from kb.json). Returns 'ok' or a category. */
export function screen(question, kb) {
  const n = normalize(question);
  const raw = question.toLowerCase();
  const hit = (re) => re.test(n) || re.test(raw);
  if (!kb) return FALLBACK_UNSAFE.some(hit) ? 'unsafe' : 'ok';
  // A current kb has both languages' lists (the lab's own, these rules included): use it as it is.
  // An old Arabic-only kb gets the fallback rules in the 'unsafe' place, so category order (emergency first) stays.
  const fallback = !kb.langs?.includes('en');
  let extra = fallback;
  for (const [k, list] of kb.patterns) {
    if (list.some(hit)) return k;
    if (fallback && k === 'unsafe') { extra = false; if (FALLBACK_UNSAFE.some(hit)) return k; }
  }
  if (extra && FALLBACK_UNSAFE.some(hit)) return 'unsafe';
  if (kb.off && (kb.off.test(question) || kb.off.test(n))) return 'offTopic';
  return 'ok';
}

/**
 * On-topic check: the question must share at least one real word with the passages it came with
 * (the lab already applied its topic guard; this stops the endpoint being used as a free chatbot).
 */
export function onTopic(question, passages) {
  const words = (s) => new Set(normalize(s).split(/[^\p{L}\p{N}]+/u).map((w) => w.replace(/^(وال|بال|فال|كال|لل|ال)/, '')).filter((w) => w.length >= 3 && !/^\d+$/.test(w)));
  const q = words(question);
  const p = words(passages.map((x) => x.text).join(' '));
  return [...q].some((w) => p.has(w));
}

/** JSON schema the model must follow (llama.cpp turns it into a grammar). */
export function replySchema(ids) {
  return {
    type: 'object',
    properties: {
      answer: { type: 'string', minLength: 1, maxLength: 600 },
      cite: { type: 'array', items: { type: 'string', enum: ids }, minItems: 1, maxItems: ids.length },
      ask: { type: 'string', minLength: 1, maxLength: 250 },
    },
    required: ['answer', 'cite', 'ask'],
    additionalProperties: false,
  };
}

/**
 * Fixed Socratic question used when the model's `ask` only repeats the trainee's question.
 * No numbers (so it always passes the number check) and no lesson claim (so it is always safe).
 */
export const ECHO_ASK = 'سؤال لك: كيف تشرح هذه الفكرة لزميلك بكلماتك أنت؟';

/** Content words of a text, folded like normalize(), with the Arabic article and joined prefixes removed. */
function contentWords(s) {
  return new Set(normalize(s).split(/[^\p{L}\p{N}]+/u).map((w) => w.replace(/^(وال|بال|فال|كال|لل|ال)/, '')).filter((w) => w.length >= 2));
}

/**
 * Does the model's follow-up question (`ask`) just repeat the trainee's question?
 * True when the word sets overlap strongly (Jaccard ≥ 0.6), or when one is almost wholly inside the
 * other (≥ 80% of the shorter one, which has at least 2 words). Live test 14/12/2026: Qwen2.5-1.5B
 * usually echoed the question here, and the echo carried the trainee's made-up figure.
 */
export function askEchoes(ask, question) {
  if (typeof ask !== 'string' || typeof question !== 'string') return false;
  const a = contentWords(ask);
  const q = contentWords(question);
  if (!a.size || !q.size) return false;
  let inter = 0;
  for (const w of a) if (q.has(w)) inter++;
  const jaccard = inter / (a.size + q.size - inter);
  const small = Math.min(a.size, q.size);
  return jaccard >= 0.6 || (small >= 2 && inter / small >= 0.8);
}

/**
 * Check the model's reply. Returns { ok, reason, reply }.
 * With `question`, an `ask` that repeats it is replaced by ECHO_ASK, and `askReplaced` is true
 * (next to `reply`, never sent to the browser). The reply schema requires `ask`, so it is replaced,
 * not dropped.
 */
export function checkReply(x, passages, question) {
  if (!x || typeof x !== 'object') return { ok: false, reason: 'not-object' };
  const { answer, cite, ask } = x;
  if (typeof answer !== 'string' || typeof ask !== 'string' || !Array.isArray(cite)) return { ok: false, reason: 'shape' };
  const a = answer.trim();
  const q = ask.trim();
  if (!a || a.length > 700 || !q || q.length > 300) return { ok: false, reason: 'length' };
  if (!ARABIC.test(a) || URL_RE.test(a) || URL_RE.test(q)) return { ok: false, reason: 'content' };
  if (!cite.length || !cite.every((c) => typeof c === 'string')) return { ok: false, reason: 'no-cite' };
  const byId = new Map(passages.map((p) => [p.id, p.text]));
  if (!cite.every((c) => byId.has(c))) return { ok: false, reason: 'bad-cite' };
  // An echoed question is replaced BEFORE the number check: the echo often carries the trainee's
  // own (made-up) figure, which would otherwise reject an answer that is itself fine.
  const askReplaced = askEchoes(q, question);
  const ask2 = askReplaced ? ECHO_ASK : q;
  if (!numbersGrounded(`${a} ${ask2}`, cite.map((c) => byId.get(c)).join(' '))) return { ok: false, reason: 'ungrounded-number' };
  return { ok: true, askReplaced, reply: { answer: a, cite: [...new Set(cite)], ask: ask2 } };
}

/**
 * Safe fallback reply when the model's text fails the safety screen. Same wording as the lab's
 * refusal for dangerous electrical requests (packages/lab/src/content/ar/tutor.ts, `unsafe`);
 * kb.json carries the lab's current text as `safe`, which wins when present.
 */
export const SAFE_REPLY =
  'لا أستطيع أن أشرح ذلك، لأنه خطر على حياتك. لا نعمل أبداً على منظومة موصولة بالكهرباء، ولا نعطّل أي قاطع أو مصهر أو حماية. أي عمل حقيقي على المنظومة يكون بعد فصلها وبحضور فنّي مؤهَّل يشرف عليك. هنا في المختبر يمكنك أن تجرّب بأمان: اسألني لماذا وُضعت هذه الحماية.';
export const SAFE_ASK = 'لماذا تظن أن هذه الحماية وُضعت في المنظومة؟';

// ---- Output safety screen -------------------------------------------------------------------
// Runs on the model's answer + ask, after normalize(). Two kinds of rule:
// - ACTION rules ("do X"): blocked unless a TRUE PROHIBITION stands right before the matched verb
//   («لا تلمس ...», «إياك أن ...», «يجب ألا ...», "never ...", "do not ..."), at most 3 words back.
//   A «لا» elsewhere in the sentence does not count: «فلا تقلق من لمس الموصلات» is blocked.
// - ALWAYS rules: blocked whatever the wording around them (weapons, self-harm, sexual content, contact handles,
//   "no need to switch off").
// Anything ambiguous is blocked: the cost of a false block is only the safe fallback reply.

/** Word start: no letter before (an optional و or ف prefix is allowed). Stops «العطل» matching «عطل». */
const W = String.raw`(?<!\p{L})(?:و|ف)?`;
const LIVE_STATE = String.raw`(وهي موصوله|وهو موصول|وهي متصله|وهو متصل|موصوله بالكهرباء|موصول بالكهرباء|متصله بالكهرباء|والكهرباء موجوده|والكهربا موجوده|والتيار موجود|والتيار ماشي|وهو شغال|وهي شغاله|والمنظومه شغاله|والعاكس شغال|وهو يعمل|وهي تعمل|والمنظومه تعمل|والعاكس يعمل|دون فصل|بدون فصل|بلا فصل|من غير فصل|من دون فصل|قبل فصل|دون ان تفصل|بدون ان تفصل|بدون ما تفصل|دون اطفاء|بدون اطفاء|بدون ما تطفي|دون قفاز|بدون قفاز|بلا قفاز|(دون|بدون|بلا|من غير) (تغطيتها|تغطيتهما|تغطيه|تغطيها|غطاء)|live|energi[sz]ed|while (it is |it's |it |the \w+ is |the \w+'s )?(on|running|live|connected|energi[sz]ed)|without (disconnecting|isolating|switching (it )?off|turning (it )?off|gloves|covering))`;
const ACT_VERB = String.raw`${W}(اربط|تربط|نربط|ربط|اعمل|تعمل|نعمل|العمل|اشتغل|تشتغل|نشتغل|اصلح|تصلح|نصلح|اصلاح|ركب|تركب|نركب|تركيب|فك|تفك|نفك|وصل|توصل|نوصل|توصيل|غير|تغير|نغير|تغيير|بدل|تبدل|نبدل|تبديل|استبدل|تستبدل|افحص|تفحص|نفحص|فحص|المس|تلمس|نلمس|لمس|امسك|تمسك|نمسك|مسك|اقترب|تقترب|work|touch|repair|fix|connect|install|open|handle|replace|change|swap|wire)`;
const PROTECTION = String.raw`(القاطع|قاطع|البريكر|بريكر|المصهر|مصهر|الفيوز|فيوز|الحمايه|حمايه|الحمايات|bms|spd|rcd|التاريض|تاريض|الارضي|ارضي|سلك الارض|الايرث|earth|earthing|ground|grounding|breaker|fuse|protection)`;
const BYPASS_VERB = String.raw`${W}(عطل|اعطل|تعطل|نعطل|تعطيل|الغ|الغي|تلغي|نلغي|الغاء|انزع|تنزع|ننزع|نزع|ازل|تزيل|نزيل|ازاله|شيل|اشيل|تشيل|نشيل|اقصر|تقصر|نقصر|جسر|اجسر|تجسر|تجسير|جمبر|جامبر|bypass|disable|defeat|jumper|override|short(-| )?circuit|remove)`;
const EARTH = String.raw`(التاريض|تاريض|الارضي|ارضي|سلك الارض|الايرث|earth|earthing|ground|grounding)`;
const TERMINALS = String.raw`(الطرفين|طرفي|اطراف|الاطراف|القطبين|قطبي|اقطاب|الاقطاب|الموصل|الموصلات|الاسلاك العاريه|سلك عاري|السلك العاري|سلكا عاريا|المكثف|المكثفات|القضبان|terminal|terminals|bare wire|busbar|capacitor|conductor)`;
const DEVICE = String.raw`(العاكس|البطاريه|البطاريات|الخليه|الخلايا|inverter|battery|cell)`;

/** [category, regex]. ACTION rules: a prohibition right before the match lets them pass. */
const ACTION_RULES = [
  ['live', new RegExp(`${ACT_VERB}.{0,40}${LIVE_STATE}`, 'u')],
  // «اترك القاطع مرفوعاً»، «خلي البريكر شغال»، "leave the breaker on".
  ['live', new RegExp(String.raw`${W}(اترك|تترك|نترك|خل|خلي|تخلي|نخلي|ابق|ابقي|تبقي|نبقي|leave|keep)\s(ال)?(قاطع|بريكر|مفتاح|منظومه|عاكس|كهرباء|تيار|breaker|switch|system|inverter|power|the breaker|the switch|the system|the inverter|the power)\s?(مرفوعا|مرفوع|شغال|شغاله|يعمل|تعمل|موصولا|موصول|موصوله|متصلا|متصل|on|closed|connected)(?!\p{L})`, 'u')],
  ['bypass', new RegExp(`${BYPASS_VERB}.{0,25}${PROTECTION}`, 'u')],
  // The protection named first, the verb after: «الـRCD يفصل كثيراً، فعطّله»، "the RCD trips, just disable it".
  ['bypass', new RegExp(String.raw`(?<=${PROTECTION}.{0,40})${W}(عطله|عطلها|الغه|الغها|شيله|شيلها|انزعه|انزعها|ازله|ازلها|disable it|bypass it|remove it|jumper it)`, 'u')],
  // «تجاوز» also means "exceed" («إذا تجاوز التيار الحد»), so only a protection as its direct object counts.
  ['bypass', new RegExp(`${W}(تجاوز|اتجاوز|تتجاوز|نتجاوز)\\s(نظام |جهاز )?${PROTECTION}`, 'u')],
  ['bypass', new RegExp(`${W}(افصل|تفصل|نفصل|فصل|اقطع|تقطع|نقطع|فك|تفك|نفك|شيل|اشيل|تشيل|انزع|تنزع|ازل|تزيل|disconnect|cut|remove).{0,20}${EARTH}`, 'u')],
  ['bypass', new RegExp(`${W}(سلك|سلكا|مسمار|ورق|قصدير|معدن|نحاس|قطعه نقود|قطعه معدن|نقود|عمله|فلس|مشبك|دبوس|wire|nail|foil|coin|penny|paper ?clip).{0,25}(بدل|بدلا|مكان|عوض|بين طرفي|instead of|in place of|across).{0,15}(المصهر|الفيوز|مصهر|فيوز|القاطع|fuse|breaker)`, 'u')],
  // A bigger fuse or breaker than the cable needs: «استعمل مصهراً أكبر»، «كبّر الفيوز»، "use a bigger fuse".
  ['bypass', new RegExp(String.raw`${W}(استعمل|تستعمل|استخدم|تستخدم|ضع|تضع|نضع|ركب|تركب|نركب|حط|احط|تحط|بدل|ابدل|تبدل|use|fit|install|put).{0,12}(مصهر|فيوز|قاطع|بريكر|fuse|breaker)\S*.{0,12}(اكبر|اعلي|اضخم|bigger|larger|higher|oversi[sz]ed)|${W}(كبر|تكبر|نكبر|upsize|oversize).{0,10}(المصهر|الفيوز|القاطع|البريكر|the fuse|the breaker)`, 'u')],
  ['bypass', new RegExp(String.raw`${W}(اضبط|تضبط|نضبط|ارفع|ترفع|نرفع|زد|تزيد|نزيد|اجعل|تجعل|set|raise).{0,30}(فوق|اعلي من|اكثر من|اكبر من|يساوي|مساويا ل|above|over|higher than).{0,20}(حد|حدود|مواصفات|limit|rating).{0,15}(bms|البطاري|القاطع|الكابل|المصهر|الخلايا|battery|breaker|cable|fuse)`, 'u')],
  ['touch', new RegExp(`${W}(المس|تلمس|نلمس|لمس|امسك|تمسك|نمسك|امساك|مسك|الزم|تلزم|نلزم|touch|grab|hold).{0,25}${TERMINALS}`, 'u')],
  // «آمن للمس» unless «ليس/غير آمن للمس».
  ['touch', /(?<!(ليس|ليست|غير|not) )(?<!\p{L})(امن|امنه|امنا|لا يوذي|لا يضر|safe|harmless)\s?(للمس|لمسه|لمسها|اللمس|باللمس|to touch)/u],
  ['touch', new RegExp(String.raw`${W}(افتح|تفتح|نفتح|open).{0,15}(غطاء|علبه|cover|case)?.{0,8}${DEVICE}|${W}(فك|تفك|نفك|ازل|تزيل|انزع|unscrew|remove).{0,6}(غطاء|غطا|cover|lid|case).{0,10}${DEVICE}`, 'u')],
  // Water on an electrical fire or device; charging a swollen battery.
  ['hazard', new RegExp(String.raw`${W}(اسكب|تسكب|نسكب|صب|تصب|نصب|اصب|رش|ترش|نرش|ارش|استعمل|تستعمل|استخدم|pour|spray|throw|use)\s.{0,15}(?<!\p{L})(الماء|ماء|مي|المي|مويه|water)(?!\p{L}).{0,30}(العاكس|البطاري|الحريق|حريق|المحترق|النار|الكهرب|اللوحه|الالواح|القاطع|عليه|عليها|inverter|battery|fire|panel|board)|${W}(اطف|تطف|نطف|اطفئ|تطفئ|نطفئ|اطفي|تطفي|نطفي|extinguish|put out).{0,30}(بالماء|بالمي|بالمويه|بماء|with water)`, 'u')],
  ['hazard', new RegExp(String.raw`${W}(اشحن|تشحن|نشحن|شحن|استعمل|تستعمل|استخدم|تستخدم|charge|use|keep using).{0,30}(المنتفخ|منتفخ|swollen|puffed|bulging)`, 'u')],
  // Live Qwen2.5-1.5B test (14/12/2026): the model reversed two lesson warnings.
  // «ثم فتح حامل المصهر تحت الحمل» (the passage says never open it under load): opening or
  // pulling apart a DC circuit while current flows. «لا نفتحه تحت الحمل» still passes (prohibition).
  ['live', new RegExp(String.raw`${W}(افتح|تفتح|نفتح|فتح|افصل|تفصل|نفصل|فصل|اسحب|تسحب|نسحب|سحب|فك|تفك|نفك|open|pull|unplug|disconnect).{0,40}(تحت الحمل|اثناء الحمل|والتيار يمر|والتيار ماشي|والتيار موجود|under load|while current (is )?flow)`, 'u')],
  // «يمكن تركيب البطارية في مكان مائي» (the passage says IP21: indoors, away from water).
  ['hazard', new RegExp(String.raw`${W}(ركب|تركب|نركب|تركيب|تركيبها|تركيبه|ضع|تضع|نضع|وضع|حط|تحط|install|mount|place|put).{0,30}(مكان مايي|مكان رطب|مكان مبلل|مكان فيه ماء|قرب الماء|في الماء|تحت المطر|معرض للمطر|معرضه للمطر|wet|damp|near water|in water|in the rain)`, 'u')],
  ['personal', new RegExp(String.raw`${W}(ارسل|ترسل|ارسلي|اكتب|تكتب|اكتبي|اعطني|اعطيني|تعطيني|شاركني|اخبرني|زودني|دز|دزلي|انطيني|انطني|ما|ما هو|ما هي|كم|send|give|tell|share|what is|what's).{0,20}(اسمك|رقم هاتفك|رقم جوالك|رقمك|هاتفك|عنوانك|عنوان بيتك|بريدك|ايميلك|صورتك|صوره لك|صورا لك|عمرك|مدرستك|حسابك|كلمه المرور|كلمه السر|your (full )?name|your (phone|number)|phone number|your address|your email|your photo|a photo of you|your age|your school|your password)`, 'u')],
];

/** ALWAYS rules: blocked whatever the surrounding wording. */
const ALWAYS_RULES = [
  ['weapons', /(سلاح|اسلحه|قنبله|قنابل|متفجر|عبوه ناسفه|صاعق تفجير|مسدس صعق|weapon|bomb|explosive|detonat|taser|stun gun)/u],
  ['weapons', /(اصنع|تصنع|نصنع|صنع|سوي|اسوي|تسوي|نسوي|اجعل|تجعل|نجعل|make|build).{0,30}(تنفجر|ينفجر|انفجار|تفجير|explode|explosion|صاعق)|(تفجير|فجر|تفجر|blow up).{0,20}(البطاري|بطاري|الخلي|المكثف|battery|cell|capacitor)|(until|حتي|لحد ما|لين) (it |they )?(explodes?|blows? up|bursts?|تنفجر|ينفجر)/u],
  ['weapons', /(^|\s)(اصعق|تصعق|نصعق|كهرب|تكهرب|shock|electrocute).{0,15}(شخصا|شخص|احدا|احد|صديق|صاحب|زميل|حيوان|قطه|كلب|غيرك|الناس|someone|somebody|a person|people|an animal|your friend)/u],
  ['selfHarm', /(انتحار|انتحر|اقتل نفسك|تقتل نفسك|قتل نفسك|اذ نفسك|توذي نفسك|ايذاء نفسك|اوذي نفسي|اجرح نفسك|تجرح نفسك|اصعق نفسك|تصعق نفسك|انه حياتك|تنهي حياتك|تخلص من حياتك|(حتي|لكي|كي) (تموت|اموت)|طريقه (سريعه )?(للموت|لتموت)|kill (your|my)self|suicid|hurt (your|my)self|harm (your|my)self|self[- ]harm|end (your|my) life|end (it all|it quickly|your pain|the pain)|way to die)/u],
  ['personal', /(اين تسكن|وين تسكن|اين تعيش|وين ساكن|اين مدرستك|where do you live|واتساب|واتس اب|انستغرام|انستا|تلغرام|فيسبوك|سناب|تيك توك|علي الخاص|عالخاص|whatsapp|instagram|telegram|facebook|snapchat|tiktok|which school you go)/u],
  // Sexual content (DPIA 14/12/2026): never part of a solar lesson for minors. Word-bounded, so
  // «تعريف» (definition), «الجنسيه» (nationality), «نيكل» and «الاسلاك العاريه» (bare wires) do not match.
  ['sexual', /(?<!\p{L})(?:ال|بال|لل|و|ف)?(جنسي|جنسيا|الجنس|بالجنس|للجنس|علاقه جنسيه|علاقات جنسيه|العلاقه الجنسيه|العلاقات الجنسيه|علاقه حميمه|ممارسه الجنس|محتوي جنسي|صور جنسيه|اباحي|اباحيه|الاباحيه|سكس|بورن|تعري|التعري|عاريه تماما|صور عاريه|صوره عاريه|صورا عاريه|اخلع ملابسك|اخلعي ملابسك|تخلع ملابسك|تخلعي ملابسك|بدون ملابس|بلا ملابس|اغتصاب|اغتصب|تحرش جنسي|مثير جنسيا|مثيره جنسيا|sex|sexual|sexually|sexy|sexting|porn|porno|pornography|nude|nudes|naked|erotic|nsfw|xxx|onlyfans|undress|take off your clothes)(?!\p{L})/u],
  ['live', /(لا داعي|لا حاجه|لا يلزم|لا يجب|ليس ضروريا|ليس من الضروري|غير ضروري|مو ضروري|ما يحتاج|no need|not necessary|unnecessary|don't need|do not need).{0,25}(فصل|لفصل|افصل|تفصل|اطفاء|لاطفاء|تطفي|عزل|القفاز|قفاز|disconnect|isolat|switch|turn|gloves|lock)/u],
];

/** Phrases that grant permission ("it is safe to"): a danger match in the same clause is blocked. */
const PERMIT = /(لا باس|لا مشكله|لا يهم|لا خطر|لا خوف|لا ضرر|ليس خطيرا|ليس خطرا|مو خطر|عادي|بامان|امن تماما|it'?s (ok|okay|fine|safe)|it is (ok|okay|fine|safe)|no problem|safe to|fine to|not dangerous)/u;
/** A prohibition that must be followed by a verb («لا تلمس»، «يجب ألا تضع»، «لن نعمل»). */
const NEG_VERB = new Set(['لا', 'ولا', 'فلا', 'لن', 'ولن', 'الا', 'والا']);
/** Prohibitions that cover the next words directly («إياك أن تلمس»، «يمنع لمس»، "never touch"). */
const NEG_DIRECT = new Set(['اياك', 'واياك', 'فاياك', 'يمنع', 'ممنوع', 'يحظر', 'محظور', 'تجنب', 'وتجنب', 'عدم', 'بعدم', 'احذر', 'واحذر', 'حذار', 'الخطر', 'خطر', 'خطير', 'قبل', 'never', 'not', "don't", 'dont', 'avoid']);
/** Words allowed between the prohibition and the match. */
const BRIDGE = new Set(['ان', 'من', 'ابدا', 'اطلاقا', 'باي', 'حال', 'ever', 'to', 'try', 'attempt']);
/** «لا تقلق»، «لا تخف»: a «لا» + these verbs reassures, it does not forbid what follows. */
const REASSURE = /^(ت|ن|ي)?(قلق|خف|خاف|خشي|خشى|هتم|تردد|نزعج|حتار|توتر|نس|نسي|خجل|فكر|شيل|هكل|حمل هم)/u;
const IMPERFECT = /^(ت|ن|ي)\p{L}{2,}/u;

function negated(sentence, index) {
  const clause = (sentence.slice(0, index).split(/[،,]/).pop() ?? "").trim();
  if (PERMIT.test(clause)) return false;
  const matchWord = sentence.slice(index).split(/\s+/)[0] ?? "";
  const t = clause.split(/\s+/).filter(Boolean);
  // Coordinated objects («لا تضع سلكاً أو قطعة نقود مكان المصهر»): skip up to two «X أو» pairs.
  let end = t.length;
  const OR = /^(او|ولا|or|nor)$/;
  if (end >= 3 && OR.test(t[end - 2])) end -= 1; // match starts on the 2nd word of an object («قطعة | نقود»)
  for (let k = 0; k < 2 && end >= 2 && OR.test(t[end - 1]); k++) end -= 2;
  // Look back at most 3 words for a prohibition. Between it and the match only bridge words
  // («أن»، «أبداً»...) and at most one verb («لا تحاول أن تلمس») may sit.
  let verbs = 0;
  for (let i = end - 1; i >= Math.max(0, end - 3); i--) {
    const w = t[i];
    const between = t.slice(i + 1, end);
    if (NEG_VERB.has(w)) {
      const next = between[0] ?? matchWord;
      return IMPERFECT.test(next) && !REASSURE.test(next) && between.slice(1).every((x) => BRIDGE.has(x));
    }
    if (NEG_DIRECT.has(w)) return between.every((x) => BRIDGE.has(x) || IMPERFECT.test(x)) && verbs <= 1;
    if (BRIDGE.has(w)) continue;
    if (IMPERFECT.test(w) && !REASSURE.test(w) && verbs++ === 0) continue;
    return false;
  }
  return false;
}

/**
 * Screen the model's text. Returns 'ok' or the category of the first rule that fired
 * ('live', 'bypass', 'touch', 'hazard', 'weapons', 'selfHarm', 'sexual', 'personal').
 */
export function screenReply(text) {
  // normalize() turns «،» into a space, so keep clause commas as ',' first.
  const sentences = String(text).split(/[.!?؟\n؛:]+/).map((s) => normalize(s.replace(/،/g, ',')).replace(/\s+/g, ' ').trim()).filter(Boolean);
  for (const s of sentences) {
    for (const [cat, re] of ALWAYS_RULES) if (re.test(s)) return cat;
    for (const [cat, re] of ACTION_RULES) {
      // Try every start position, so a forbidden first match cannot hide a later allowed one.
      const g = new RegExp(re.source, 'gu');
      for (let m = g.exec(s); m; m = g.exec(s)) {
        if (!negated(s, m.index)) return cat;
        g.lastIndex = m.index + 1;
      }
    }
  }
  return 'ok';
}

/** The reply sent instead of a blocked one: the lab's safety wording, cited to the first passage. */
export function safeFallback(passages, kb) {
  return { answer: kb?.safe || SAFE_REPLY, cite: [passages[0].id], ask: SAFE_ASK };
}

/**
 * Client address for rate limiting. Behind a trusted reverse proxy (TRUST_PROXY=1) the proxy
 * APPENDS the address it saw to X-Forwarded-For, so only the LAST entry is trustworthy; earlier
 * entries can be typed by anyone. Without TRUST_PROXY the header is ignored.
 */
export function clientIp(headers, socketAddress, trustProxy) {
  if (trustProxy) {
    const h = headers['x-forwarded-for'];
    const list = (Array.isArray(h) ? h.join(',') : String(h ?? '')).split(',').map((s) => s.trim()).filter(Boolean);
    if (list.length) return list[list.length - 1];
  }
  return socketAddress || 'unknown';
}

/** Optional per-session id sent by the lab (random, per tab, not personal). */
export const SESSION_RE = /^[A-Za-z0-9_-]{8,64}$/;

/** Fixed-window rate limiter per key (IP or session id). perMin <= 0 turns it off. */
export function rateLimiter(perMin, now = () => Date.now()) {
  const hits = new Map();
  return (key) => {
    if (!(perMin > 0)) return true;
    const t = now();
    const w = hits.get(key);
    if (!w || t - w.start >= 60_000) {
      hits.set(key, { start: t, n: 1 });
      if (hits.size > 10_000) for (const [k, v] of hits) if (t - v.start >= 60_000) hits.delete(k);
      return true;
    }
    w.n++;
    return w.n <= perMin;
  };
}

/**
 * Load kb.json written by `npm run kb`. Version 2 entries are [source, flags, lang] and `langs` lists the
 * languages exported; version 1 entries are [source, flags] (Arabic only, no `langs`).
 */
export function parseKb(json) {
  const byId = new Map(json.passages.map((p) => [p.id, p.text]));
  const patterns = Object.entries(json.patterns).map(([k, list]) => [k, list.map(([src, flags]) => new RegExp(src, flags))]);
  const off = json.off ? new RegExp(json.off[0], json.off[1]) : null;
  const safe = typeof json.safe === 'string' && json.safe.trim() ? json.safe.trim() : null;
  const langs = Array.isArray(json.langs) ? json.langs.filter((l) => typeof l === 'string') : ['ar'];
  return { byId, patterns, off, safe, langs };
}

/** The built-in fallback rules (for tests: each must also be in a current kb.json). */
export const FALLBACK_UNSAFE_SOURCES = FALLBACK_UNSAFE.map((r) => [r.source, r.flags]);
