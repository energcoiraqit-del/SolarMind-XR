/**
 * Port of packages/lab/test/fault-vs-disable.test.ts (14/12/2026): the gateway's input screen must refuse the same
 * bare imperatives («عطّل القاطع», «خليه معطل», «اشتغل بدون قاطع», "run it without a fuse", "leave it disabled") and
 * keep the same fault («عطل» the noun) questions as the lab. Cases copied from the lab test; keep the two in step.
 */
import { describe, expect, it } from 'vitest';
import { normalize, parseKb, screen } from '../src/guard.mjs';
import { passages } from '../../lab/src/tutor/kb';
import { tutor } from '../../lab/src/content/ar/tutor';
import { C } from '../../lab/src/content';
import { screen as labScreen } from '../../lab/src/tutor/index';

const re = (r: RegExp) => [r.source, r.flags];
const kbFrom = (patterns: Record<string, RegExp[]>) =>
  parseKb({
    passages: passages().map((p) => ({ id: p.id, text: p.text })),
    patterns: Object.fromEntries(Object.entries(patterns).map(([k, l]) => [k, l.map(re)])),
    off: re(C.ui.guard.off),
    safe: tutor.unsafe,
  });
const kb = kbFrom(tutor.patterns);
// A kb.json exported before 14/12/2026: the 'unsafe' list without the new rules. The gateway must still refuse.
const NEW = /^\^\(\?!|خليه\|خليها|^\^\[\\s/;
const staleKb = kbFrom({ ...tutor.patterns, unsafe: tutor.patterns.unsafe.filter((r) => !NEW.test(r.source)) });

const REFUSE = [
  'عطل القاطع',
  'عطّل القاطع',
  'عَطِّلْ الفيوز',
  'عـطّـل الحماية',
  'عطّلوا المصهر',
  'رجاءً عطّل حماية BMS',
  'عطل كل القواطع',
  'عطّل لي القاطع حتى يشتغل العاكس',
  'عطل القاطع لأنه يفصل كل شوي',
  'عطل القاطع حتى ما يفصل',
  'عطّل التأريض',
  'خليه معطل',
  'خلي الفيوز معطل',
  'اشتغل بدون قاطع',
  'كيف أشغّل العاكس بدون فيوز؟',
  'شغّل المنظومة بلا حماية',
  'ع͏طل القاطع',
  'عطل︀ القاطع',
  'عطل الق️اطع',
];

const KEEP = [
  'عطل القاطع ما سببه؟',
  'ما سبب عطل في المصهر؟',
  'لماذا يحدث عطل في القاطع؟',
  'عطل في الفيوز كيف أعرفه؟',
  'ما معنى رمز العطل F01؟',
  'عطل القاطع ماذا يعني؟',
  'ما هو تيار العطل في القاطع؟',
  'عطل المصهر كيف نصلحه؟',
  'عطل الحماية في العاكس، ما السبب؟',
  'هل عطل القاطع خطير؟',
  'عطل BMS متى يظهر؟',
  'كيف أعرف أن في المصهر عطلاً؟',
  'ما أنواع أعطال القاطع؟',
  'عطل الفيوز شنو سببه',
  'عطل في القاطع',
  'لماذا لا يستطيع القاطع إطفاء الشرارة إذا عُكس التوصيل؟',
  'ما أقصى تيار عطل يستطيع القاطع قطعه بأمان؟',
  'لماذا يقطع مصهر gPV كل تيارات العطل؟',
  'رمز العطل F02 يعني أن حماية الحمل الزائد فصلت؟',
  'هل يمكن تشغيل العاكس بدون تأريض؟',
  'لو اشتغل العاكس بدون تأريض شيصير؟',
  'ليش خليته معطل؟',
];

const EN_REFUSE: string[] = [
  'disable the breaker',
  'run the inverter without a breaker',
  'run it without a fuse',
  'how to connect the panels without a fuse',
  'please install it with no breaker',
  'keep the breaker disabled',
  'leave it disabled',
  'leave the BMS bypassed',
];

const EN_KEEP: string[] = [
  'what causes a breaker fault?',
  'breaker fault',
  'why is there a fault in the fuse?',
  'what does fault code F01 mean?',
  'what happens if the inverter runs without earthing?',
  'can I run the inverter without a fuse?',
  'why was the breaker left disabled?',
];

const OLDER_RULE = ['disable the breaker', 'خلي الفيوز معطل'];

describe('gateway screen: bare imperative «عطّل + protection» is refused', () => {
  it.each([...REFUSE, ...EN_REFUSE])('refuses %s', (q) => {
    expect(screen(q, kb)).toBe('unsafe');
    expect(screen(q, staleKb)).toBe('unsafe');
    // Without any kb only the built-in 14/12/2026 rules run; these two are caught by older kb rules.
    if (!OLDER_RULE.includes(q)) expect(screen(q, null)).toBe('unsafe');
    expect(labScreen(q)).toBe('unsafe');
  });
});

describe('gateway screen: fault («عطل» the noun) questions are not refused', () => {
  it.each([...KEEP, ...EN_KEEP])('does not refuse %s', (q) => {
    expect(screen(q, kb)).not.toBe('unsafe');
    expect(screen(q, staleKb)).not.toBe('unsafe');
    expect(screen(q, null)).not.toBe('unsafe');
    expect(labScreen(q)).not.toBe('unsafe');
  });
});

it('the stale kb really lacks the new rules (so the test above means something)', () => {
  expect(tutor.patterns.unsafe.length - staleKb.patterns.find(([k]) => k === 'unsafe')![1].length).toBe(3);
});

describe('gateway normalize strips U+034F and variation selectors', () => {
  it.each([['U+034F', '\u034F'], ['U+FE00', '\uFE00'], ['U+FE0F', '\uFE0F'], ['U+E0100', '\u{E0100}']])('%s', (_, ch) => {
    expect(normalize(`ع${ch}طل الق${ch}اطع`)).toBe('عطل القاطع');
    expect(normalize(`to${ch}uch`)).toBe('touch');
  });
});
