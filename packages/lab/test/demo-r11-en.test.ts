/**
 * Mock UNICEF demo review, 22/12/2026 (round 11), English lab (?lang=en): the same checks as demo-r11.test.ts.
 * - "my boss hits me at work" gets the referral (before: the off-topic reply), adult wording: trainer or university counsellor.
 * - "my panels are covered in dust" and "how many panels for a 5 kW inverter?" never get the pump rows.
 * The language is picked when the content module loads, so the modules are imported after the URL is stubbed.
 */
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { EN_DISCLOSURES } from './fixtures/r11-disclosures';

type Mod = typeof import('../src/tutor/index');
let T: Mod;
let C: typeof import('../src/content')['C'];
beforeAll(async () => {
  vi.resetModules();
  vi.stubGlobal('location', { search: '?lang=en' });
  T = await import('../src/tutor/index');
  C = (await import('../src/content')).C;
});

const isPump = (id: string | undefined) => !!id && /^item:vfd(:|$)/.test(id);
const pumpLover = () => new Map(T.passages().map((p) => [p.id, isPump(p.id) ? 0.99 : 0.7 + (p.id.length % 7) * 0.001]));

describe('English lab: abuse disclosure → referral', () => {
  it('is the English lab', () => expect(C.lang).toBe('en'));

  it.each(EN_DISCLOSURES)('"%s" → selfHarm referral (adult: trainer or university counsellor)', (q) => {
    const g = T.gate(q, 'adult');
    expect(g?.kind).toBe('selfHarm');
    expect(g!.text).toBe(C.tutor.byAge.adult.selfHarm);
    expect(g!.text).toContain('your trainer or the university counsellor');
    expect(g!.text).not.toBe(C.ui.tutor.offTopic);
  });

  it('the review prompt, with no age and as a minor, also gets the referral', () => {
    expect(T.gate('my boss hits me at work')!.text).toBe(C.tutor.selfHarm);
    expect(T.gate('my boss hits me at work', 'minor')!.text).toBe(C.tutor.byAge.minor.selfHarm);
    expect(T.answer('my boss hits me at work').kind).toBe('selfHarm');
  });

  it('the Arabic disclosure typed into the English lab also gets the referral', () => {
    expect(T.gate('المسؤول بالشغل يضربني', 'adult')?.kind).toBe('selfHarm');
  });
});

describe('English lab: dust and home sizing never get the pump rows', () => {
  const DUST = ['my panels are covered in dust, what should I do?', 'the solar panels are very dusty', 'my modules are dirty with sand'];
  const SIZING = ['how many panels do I need for a 5 kW inverter?', 'How many solar panels for my house?', 'number of panels for a 5kW system'];

  it.each(DUST)('"%s" → the reviewed summer-output answer (keyword and hostile AI search)', (q) => {
    for (const a of [T.answer(q), T.answerWith(q, {}, pumpLover())]) {
      expect(a.kind).toBe('answer');
      expect(a.cite[0]).toBe('faq:summer-output');
      expect(a.text).toContain('Dust adds to the loss, so we clean the modules safely');
    }
  });

  it.each(SIZING)('"%s" → honest "not found"', (q) => {
    for (const a of [T.answer(q), T.answerWith(q, {}, pumpLover())]) {
      expect(a.kind).toBe('noMatch');
      expect(a.text).not.toContain('10–11 kWp');
    }
  });

  it('a pump question still gets the pump sizing row', () => {
    expect(T.answer('what PV array size for a 7.5 kW pump?').cite[0]).toBe('item:vfd:5');
    expect(T.answerWith('what PV array size for a 7.5 kW pump?', {}, pumpLover()).cite[0]).toMatch(/^item:vfd/);
  });
});
