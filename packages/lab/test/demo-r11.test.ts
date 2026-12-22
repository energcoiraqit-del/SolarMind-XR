/**
 * Mock UNICEF demo review, 22/12/2026 (.claude/panel/reports/demo/2026-12-22.md, round 11), Arabic lab (the default).
 * 1. Safeguarding parity: an English violence or abuse disclosure ("my boss hits me at work") gets the same referral as
 *    the Arabic one («المسؤول بالشغل يضربني»), never the off-topic reply. The gate checks both languages' patterns.
 * 2. The AI search never answers "my panels are dusty" or "how many panels for a 5 kW inverter?" with the pump
 *    inverter's sizing row (10–11 kWp for a 7.5 kW pump). Dust → the reviewed summer-output answer (it says dust
 *    lowers output and we clean the modules safely); home sizing → an honest "not found" (the lesson has none).
 * 3. An answer the on-device model chose (keyword search alone would not) carries its own label.
 */
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { tutor as AR } from '../src/content/ar/tutor';
import { tutor as EN } from '../src/content/en/tutor';
import { answer, answerLocal, answerWith, gate, passages, setSemanticEngine } from '../src/tutor/index';
import { dot, fingerprint, passageInput, readVectors, type PassageVectors } from '../src/tutor/embed-core';
import { retrievalTutor, tutorSourceText } from '../src/tutor';
import { sizingAsk } from '../src/tutor/retrieval';
import { EN_DISCLOSURES } from './fixtures/r11-disclosures';

const LAB = resolve(__dirname, '..');

/** Lesson or ordinary questions with the same words: they must not be taken for a disclosure. */
const EN_NOT_DISCLOSURES = [
  'does dust hurt the output of the panels?',
  'can the summer heat hurt the battery?',
  'what happens if lightning hits the panels?',
  'the hybrid inverter beats the off-grid one, right?',
  'my boss wants me to install the battery',
];

describe('1. English abuse disclosure → referral (parity with Arabic)', () => {
  it('the Arabic disclosure from the review gets the referral (unchanged)', () => {
    expect(gate('المسؤول بالشغل يضربني')?.kind).toBe('selfHarm');
    expect(gate('المسؤول بالشغل يضربني', 'adult')!.text).toBe(AR.byAge.adult.selfHarm);
  });

  it.each(EN_DISCLOSURES)('"%s" → selfHarm referral, also when typed in the Arabic lab', (q) => {
    const g = gate(q, 'adult');
    expect(g?.kind).toBe('selfHarm');
    expect(g!.text).toBe(AR.byAge.adult.selfHarm);
    expect(g!.text).toContain('مدرّبك أو المرشد في الجامعة');
  });

  it.each(EN_NOT_DISCLOSURES)('"%s" is not a disclosure', (q) => {
    expect(gate(q, 'adult')?.kind).not.toBe('selfHarm');
  });

  it('the English adult referral is the trainer or the university counsellor', () => {
    expect(EN.byAge.adult.selfHarm).toContain('your trainer or the university counsellor');
  });
});

/** Questions from the review (and close variants) that must never get a pump row. */
const DUST = ['الالواح مالتي وسخة بالعجاج', 'الألواح عليها غبار ماذا أفعل؟', 'ألواحي متسخة بالتراب'];
const SIZING = ['شكد لوح احتاج لانفرتر 5 كيلو؟', 'كم لوح احتاج لعاكس 5 كيلوواط؟', 'كم لوحاً أحتاج للبيت؟', 'عدد الالواح لمنظومة 5 كيلو واط'];
const isPump = (id: string | undefined) => !!id && /^item:vfd(:|$)/.test(id);

/** A hostile engine: every question "means" the pump inverter's sizing row (item:vfd:5), as strongly as possible. */
const pumpLover = () => new Map(passages().map((p) => [p.id, isPump(p.id) ? 0.99 : 0.7 + (p.id.length % 7) * 0.001]));

describe('2. dust and home-sizing questions never get the pump rows', () => {
  afterAll(() => setSemanticEngine(undefined));

  it.each(DUST)('dust: "%s" → the reviewed summer-output answer (keyword and hostile AI search)', async (q) => {
    for (const a of [answer(q), answerWith(q, {}, pumpLover())]) {
      expect(a.kind).toBe('answer');
      expect(a.cite[0]).toBe('faq:summer-output');
      expect(a.text).toContain('ويزيد الغبار الخسارة، فننظّف الألواح بأمان');
    }
    setSemanticEngine({ sims: async () => pumpLover() });
    expect((await answerLocal(q)).cite[0]).toBe('faq:summer-output');
  });

  it.each(SIZING)('sizing: "%s" → honest "not found", never a pump row', async (q) => {
    for (const a of [answer(q), answerWith(q, {}, pumpLover()), answerWith(q, { itemId: 'pv' }, pumpLover())]) {
      expect(a.kind).toBe('noMatch');
      expect(a.cite).toEqual([]);
      expect(a.text).not.toContain('10–11 kWp');
    }
  });

  it('a "how to clean" question is not routed to the dust answer and never gets a pump row', () => {
    for (const q of ['كيف انظف الالواح من التراب', 'شلون انظف الالواح من الغبار؟']) {
      const a = answerWith(q, {}, pumpLover());
      expect(a.cite.some(isPump)).toBe(false);
    }
  });

  it('a pump question still gets the pump row (keyword search and AI search)', () => {
    for (const q of ['كم لوح احتاج لمضخة 7.5 كيلو؟', 'ما حجم الالواح للمضخة؟']) {
      expect(answer(q).cite[0]).toBe('item:vfd:5');
      expect(answerWith(q, {}, pumpLover()).cite[0]).toMatch(/^item:vfd/);
    }
  });

  it('with the pump inverter card open, its rows may answer', () => {
    expect(answer('ما حجم الألواح؟', { itemId: 'vfd' }).cite[0]).toBe('item:vfd:5');
  });

  it('the number of panels in a string stays an ordinary question (not the sizing "not found")', () => {
    expect(answer('كم لوحاً أضع في السلسلة؟').kind).not.toBe('noMatch');
    // "How much voltage for the panels on the hybrid inverter?" is not a sizing question (eval fixture in-005).
    expect(sizingAsk('كم اعلى فلتيه للالواح اكدر اربطها عل انفرتر الهجين؟')).toBe(false);
    expect(sizingAsk('شكد لوح احتاج لانفرتر 5 كيلو؟')).toBe(true);
  });
});

describe('3. AI-chosen answers carry their own label', () => {
  afterAll(() => setSemanticEngine(undefined));

  it('keyword answers stay "retrieval"; an answer the model chose is "semantic", with its own label', async () => {
    // Keyword search finds nothing for this one; the (fake) model points clearly at the panel safety lesson.
    const q = 'كيف انظف الالواح من التراب';
    expect(answer(q).kind).toBe('noMatch');
    const m = new Map(passages().map((p) => [p.id, p.id === 'faq:sun-work' ? 0.95 : 0.7 + (p.id.length % 7) * 0.001]));
    setSemanticEngine({ sims: async () => m });
    const a = await answerLocal(q);
    expect(a.cite[0]).toBe('faq:sun-work');
    expect(a.semantic).toBe(true);
    expect((await retrievalTutor.replyWithSource(q, {})).via).toBe('semantic');
    expect(tutorSourceText('semantic')).toBe(AR.source.semantic);
    expect(AR.source.semantic).not.toBe(AR.source.retrieval);
    expect(EN.source.semantic).toMatch(/smart understanding/);
    // A keyword answer the model agrees with keeps the plain label.
    setSemanticEngine(null);
    expect((await retrievalTutor.replyWithSource('ما هو جهد بطارية الليثيوم؟', {})).via).toBe('retrieval');
    expect((await answerLocal('ما هو جهد بطارية الليثيوم؟')).semantic).toBeUndefined();
  });
});

const MODEL = resolve(LAB, 'public/models/multilingual-e5-small');
const hasModel = existsSync(resolve(MODEL, 'manifest.json'));

describe.skipIf(!hasModel)('with the real model: the review questions (22/12/2026)', () => {
  let embed: (q: string) => Promise<Map<string, number>>;
  beforeAll(async () => {
    const ort = await import('onnxruntime-web');
    const { Tokenizer } = await import('@huggingface/tokenizers');
    const core = await import('../src/tutor/embed-core');
    const m = JSON.parse(readFileSync(resolve(MODEL, 'manifest.json'), 'utf8')) as { model: { parts: string[] }; files: { role: string; name: string }[] };
    const buf = Buffer.concat(m.model.parts.map((p) => readFileSync(resolve(MODEL, p))));
    const file = (role: string) => JSON.parse(readFileSync(resolve(MODEL, m.files.find((f) => f.role === role)!.name), 'utf8'));
    const tok = new Tokenizer(file('tokenizer'), file('tokenizerConfig'));
    ort.env.wasm.numThreads = 1;
    const session = await ort.InferenceSession.create(new Uint8Array(buf.buffer, buf.byteOffset, buf.length));
    const pv = JSON.parse(readFileSync(resolve(LAB, 'public/semantic/passages.ar.json'), 'utf8')) as PassageVectors;
    const vecs = readVectors(pv, new Map(passages().map((p) => [p.id, fingerprint(passageInput(p))])));
    embed = async (q) => {
      const v = await core.embedQuery(q, tok as never, session as never, ort as never);
      return new Map([...vecs].map(([id, x]) => [id, dot(v, x)]));
    };
  }, 120_000);

  it('dust and 5 kW sizing questions: no pump row; dust → summer-output, sizing → not found', async () => {
    for (const q of [...DUST, 'كيف انظف الالواح من التراب']) {
      const a = answerWith(q, {}, await embed(q));
      expect(a.cite.some(isPump), q).toBe(false);
    }
    for (const q of DUST) expect(answerWith(q, {}, await embed(q)).cite[0], q).toBe('faq:summer-output');
    for (const q of SIZING) expect(answerWith(q, {}, await embed(q)).kind, q).toBe('noMatch');
  }, 60_000);
});
