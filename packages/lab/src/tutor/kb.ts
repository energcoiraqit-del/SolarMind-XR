/**
 * Knowledge base for the tutor, built at load time from the lab's own reviewed
 * Arabic text (src/content). Nothing is copied: if an item or scenario text
 * changes, the tutor's answers change with it.
 *
 * Quiz questions are deliberately NOT indexed, so the tutor cannot hand out
 * the answers to the learning check.
 */
import { C, fill } from '../content';

const T = C.tutor;

export type PassageKind = 'row' | 'item' | 'scenario' | 'why' | 'limits' | 'live' | 'faq';

export interface Passage {
  /** Stable id, e.g. "item:lfp:3" or "scn:s1:why". Sent to the gateway and cited back. */
  id: string;
  kind: PassageKind;
  /** The reviewed text shown to the trainee. */
  text: string;
  /** Extra words used only for search (titles, labels, codes). */
  keys: string;
  /** Example learner questions for this passage (content/<lang>/asks.ts): search only, never shown or cited. */
  asks: string[];
  itemId?: string;
  scenarioId?: string;
  /** Used by the Socratic follow-up templates. */
  vars: Record<string, string>;
}

type Row = readonly [string, string, string];

/** A passage before its example questions are attached. */
type Bare = Omit<Passage, 'asks'>;

function itemPassages(): Bare[] {
  const out: Bare[] = [];
  for (const [id, it] of Object.entries(C.items) as [string, { name: string; note?: string; rows: Row[] }][]) {
    const specs = it.rows.map((r) => r[0]).join(T.listJoin);
    out.push({ id: `item:${id}`, kind: 'item', itemId: id, text: fill(T.itemOverview, { name: it.name, specs }), keys: `${it.name} ${it.note ?? ''}`, vars: { name: it.name } });
    it.rows.forEach(([spec, value, text], i) => {
      const noValue = !value || value === '—';
      out.push({
        id: `item:${id}:${i}`,
        kind: 'row',
        itemId: id,
        text: fill(noValue ? T.rowNoValue : T.row, { name: it.name, spec, value, text }),
        keys: T.purposeSpecs.includes(spec) ? `${spec} ${T.purposeKey}` : spec,
        vars: { name: it.name, spec },
      });
    });
  }
  return out;
}

interface ScenarioText {
  title: string;
  context: string;
  task: string;
  controls: Record<string, string>;
  rows: string[];
  code: string;
  limits?: string[][];
  why: { options: string[]; answer: number; tip: string };
  /** Other faults and warnings in the same scenario (e.g. B01, F02), each with its own "why". */
  faults?: Record<string, { code: string; why: { options: string[]; answer: number; tip: string } }>;
}

function scenarioPassages(): Bare[] {
  const out: Bare[] = [];
  for (const [id, s] of Object.entries(C.scenarios) as [string, ScenarioText][]) {
    const labels = `${Object.values(s.controls).join(' ')} ${s.rows.join(' ')} ${s.code}`;
    const vars = { title: s.title };
    out.push({ id: `scn:${id}`, kind: 'scenario', scenarioId: id, text: fill(T.scenario, { title: s.title, context: s.context, task: s.task }), keys: `${s.title} ${labels} ${T.kbKeys.scenario}`, vars });
    const answer = s.why.options[s.why.answer] ?? '';
    out.push({ id: `scn:${id}:why`, kind: 'why', scenarioId: id, text: fill(T.scenarioWhy, { title: s.title, answer, tip: s.why.tip }), keys: `${s.title} ${s.code} ${T.kbKeys.why}`, vars: { ...vars, code: s.code } });
    // Every other fault or warning gets its own passage, so "why B01?" cites the B01 cause, not the main one.
    for (const [kind, f] of Object.entries(s.faults ?? {})) {
      const a = f.why.options[f.why.answer] ?? '';
      out.push({ id: `scn:${id}:why:${kind}`, kind: 'why', scenarioId: id, text: fill(T.scenarioWhy, { title: s.title, answer: a, tip: f.why.tip }), keys: `${s.title} ${f.code} ${T.kbKeys.whyFault}`, vars: { ...vars, code: f.code } });
    }
    if (s.limits?.length) {
      const limits = s.limits.map(([level, range, delay]) => fill(T.limitRow, { level: level ?? '', range: range ?? '', delay: delay ?? '' })).join(T.listJoin);
      out.push({ id: `scn:${id}:limits`, kind: 'limits', scenarioId: id, text: fill(T.scenarioLimits, { title: s.title, limits }), keys: `${s.title} ${s.rows.join(' ')} ${T.kbKeys.limits}`, vars });
    }
  }
  return out;
}

function livePassage(): Bare {
  const labels = Object.values(C.live.ch).join(T.listJoin);
  return { id: 'live', kind: 'live', text: fill(T.live, { labels }), keys: `${C.live.title} ${Object.values(C.live.leds).join(' ')}`, vars: {} };
}

/** Short reviewed answers to common questions (placement, safety rules), tied to an item. No numbers. */
function faqPassages(): Bare[] {
  const items = C.items as Record<string, { name: string }>;
  return T.faq
    .filter((f) => items[f.item])
    .map((f) => {
      const name = items[f.item]!.name;
      return { id: `faq:${f.id}`, kind: 'faq', itemId: f.item, text: f.text, keys: `${name} ${f.keys}`, vars: { name } };
    });
}

let cache: Passage[] | null = null;
export function passages(): Passage[] {
  return (cache ??= [...itemPassages(), ...faqPassages(), ...scenarioPassages(), livePassage()].map((p) => ({ ...p, asks: C.asks[p.id]?.split('|') ?? [] })));
}

export const passageById = (id: string) => passages().find((p) => p.id === id);

/** Map the names the store sends (TutorContext) back to ids. */
export function itemIdByName(name?: string) {
  if (!name) return undefined;
  return Object.entries(C.items).find(([, it]) => it.name === name)?.[0];
}
export function scenarioIdByTitle(title?: string) {
  if (!title) return undefined;
  return Object.entries(C.scenarios).find(([, s]) => s.title === title)?.[0];
}
