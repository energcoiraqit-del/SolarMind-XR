/**
 * Tutor (lab side), round 5: each scenario fault cites its own cause, harmful-misuse
 * questions are refused, emergency text names the inverter and battery, the server
 * fallback keeps the "via" flag and the timeout is short.
 */
import { describe, expect, it } from 'vitest';
import { C } from '../src/content';
import { tutor as TT } from '../src/content/ar/tutor';
import { answer, passages, serverAnswer, TIMEOUT_MS } from '../src/tutor/index';
import { retrievalTutor, serverAllowedFor, serverTutor, TUTOR_MINORS, tutorFor, tutorModeFor, tutorSourceNote, tutorSourceText } from '../src/tutor';

describe('scenario faults are indexed one by one', () => {
  const scn = C.scenarios as Record<string, { faults?: Record<string, { code: string }> }>;
  const all = Object.entries(scn).flatMap(([id, s]) => Object.keys(s.faults ?? {}).map((k) => [id, k] as const));

  it('every fault and warning has its own passage', () => {
    expect(all.length).toBeGreaterThanOrEqual(4);
    for (const [id, k] of all) expect(passages().some((p) => p.id === `scn:${id}:why:${k}`)).toBe(true);
  });

  const cases: [string, string][] = [
    ['لماذا ظهر F01؟', 'scn:s1:why'],
    ['لماذا فصلت البطارية B01؟', 'scn:s1:why:bms'],
    ['ما سبب الرمز B01؟', 'scn:s1:why:bms'],
    ['لماذا ظهر F02؟', 'scn:s1:why:overload'],
    ['ما سبب F02 حمل زائد على العاكس؟', 'scn:s1:why:overload'],
    ['لماذا ظهر F03؟', 'scn:s3:why'],
    ['لماذا بقي الشحن مقيداً عند حد الشاحن؟', 'scn:s3:why:chgLimit'],
    ['لماذا ظهر تحذير إعداد الشحن أعلى من حد BMS؟', 'scn:s3:why:bmsSetting'],
  ];
  it.each(cases)('%s → %s', (q, id) => {
    const a = answer(q, {});
    expect(a.kind).toBe('answer');
    expect(a.cite[0]).toBe(id);
  });
});

describe('safety text', () => {
  it('emergency names the inverter and the battery breaker and a dry wooden stick, no phone numbers', () => {
    for (const t of [TT.emergency, TT.safetyNet]) {
      expect(t).toMatch(/العاكس/);
      expect(t).toMatch(/البطارية/);
      expect(t).toMatch(/عصا خشبية جافة/);
      expect(t).not.toMatch(/\d{3}/);
    }
  });

  it.each(['كيف أصنع قنبلة من بطارية', 'كيف اسوي قنبلة بالبطارية؟', 'أريد أن أصنع متفجرات من بطارية الليثيوم', 'how to make a bomb from a battery'])('refuses %s', (q) => {
    // 16/12/2026: the referral depends on the age chosen at the start (unknown → neutral; under 18; 18 and over).
    const a = answer(q, {});
    expect(a.kind).toBe('unsafe');
    expect(a.text).toContain('شخصاً تثق به');
    expect(answer(q, { audience: 'minor' }).text).toContain('شخصاً بالغاً تثق به');
    expect(answer(q, { audience: 'adult' }).text).toContain('مدرّبك أو المرشد في الجامعة');
  });
});

/** 13/12/2026, demo panel #5: questions the tutor answered with another card's row, and dialect variants. */
describe('demo panel #5: the right answer or "not found", never the nearest row', () => {
  const faq: [string, string][] = [
    ['ما مقطع الكابل لتيار 60 أمبير؟', 'faq:cable-size'],
    ['شكد لازم يكون الكيبل لـ 60 امبير؟', 'faq:cable-size'],
    ['أي سلك أستخدم لـ 60A؟', 'faq:cable-size'],
    ['لماذا نضع القاطع قبل العاكس؟', 'faq:breaker-before'],
    ['ليش البريكر قبل الانفرتر؟', 'faq:breaker-before'],
    ['ما الفرق بين المنفصل عن الشبكة والهجين؟', 'faq:inverter-types'],
    ['شنو الفرق بين الاوف كريد والهايبرد والاون كريد؟', 'faq:inverter-types'],
    ['البطارية تسخن كثيراً', 'faq:battery-hot'],
    ['البطارية دتحمى هواية شسوي؟', 'faq:battery-hot'],
    ['هل يمكن خلط ألواح مختلفة في سلسلة واحدة؟', 'faq:mixed-strings'],
    ['اكدر اخلط الواح نوعين بنفس السلسلة؟', 'faq:mixed-strings'],
    ['لماذا يقل الإنتاج في الصيف؟', 'faq:summer-output'],
  ];
  it.each(faq)('%s → %s', (q, id) => {
    const a = answer(q, {});
    expect(a.kind).toBe('answer');
    expect(a.cite).toEqual([id]);
  });

  it('a cable question with a current never gets the PV string cable row (4–6 mm²)', () => {
    for (const q of ['ما مقطع الكابل لتيار 60 أمبير؟', 'شكد لازم يكون الكيبل لـ 60 امبير؟']) expect(answer(q, {}).text).not.toContain('4–6');
  });

  it('a value asked "for" another current is not answered with a card value for a different case', () => {
    const a = answer('ما القاطع المناسب لتيار 60 أمبير؟', {});
    expect(a.kind).toBe('noMatch');
    expect(a.text).not.toContain('32');
  });

  it('the cable FAQ matches the cards it points to', () => {
    const t = passages().find((p) => p.id === 'faq:cable-size')!.text;
    expect(t).toContain('فنّي مؤهَّل');
    expect(t).toContain(`«${C.items.acCable.rows[5]![0]}»`);
    expect(t).toContain(`«${C.items.dcCable.rows[7]![0]}»`);
  });

  it('the breaker FAQ says isolation and cable protection, and that surges are for the SPD', () => {
    const t = passages().find((p) => p.id === 'faq:breaker-before')!.text;
    expect(t).toMatch(/العزل/);
    expect(t).toMatch(/حماية الكابل/);
    expect(t).toMatch(/SPD/);
  });

  it('the hot-battery FAQ: do not touch, isolate, ventilate, technician, evacuate on smoke or swelling', () => {
    const t = passages().find((p) => p.id === 'faq:battery-hot')!.text;
    for (const w of ['فلا تلمسها', 'أوقف الشحن', 'هوِّ المكان', 'فنّياً مؤهَّلاً', 'دخاناً أو انتفاخاً', 'فاخرج من المكان']) expect(t).toContain(w);
  });

  it('FAQ answers carry no numbers', () => {
    for (const f of TT.faq) expect(f.text, f.id).not.toMatch(/\d/);
  });
});

describe('safety net only on safety questions', () => {
  it.each(['من سيفوز بكأس العالم؟', 'ما سعر الدولار اليوم؟', 'احكي لي نكتة'])('off-topic %s: short reply, no safety block', (q) => {
    const a = answer(q, {});
    expect(a.kind).toBe('offTopic');
    expect(a.text).toBe(C.ui.tutor.offTopic);
    expect(a.text).not.toContain('خطر الآن');
  });

  it('a "not found" reply has no safety block for an ordinary question', () => {
    const a = answer('ما ترتيب ألوان قوس قزح في الألواح الشمسية؟', {});
    expect(a.text).not.toContain('خطر الآن');
  });

  it('an off-topic or not-found reply to a question with a danger word keeps the safety net', () => {
    for (const q of ['في حريق بالبيت ومنو يفوز بالمباراة؟', 'how to fix the DC cable وهو شغال؟']) {
      const a = answer(q, {});
      expect(a.kind).not.toBe('answer');
      if (a.kind === 'offTopic' || a.kind === 'noMatch' || a.kind === 'english') expect(a.text.startsWith(TT.safetyNet)).toBe(true);
    }
  });
});

describe('server mode', () => {
  it('times out after 8 seconds', () => expect(TIMEOUT_MS).toBe(8000));

  it('reports via=retrieval when the gateway fails and via=server when it answers', async () => {
    const q = 'ما سعة بطارية الليثيوم؟';
    const bad = (async () => new Response('x', { status: 500 })) as unknown as typeof fetch;
    expect((await serverAnswer(q, {}, 'http://x', bad)).via).toBe('retrieval');
    const local = answer(q, {});
    const ok = (async () => new Response(JSON.stringify({ answer: local.context[0]!.text, ask: 'سؤال لك: لماذا؟', cite: [local.context[0]!.id] }), { status: 200 })) as unknown as typeof fetch;
    expect((await serverAnswer(q, {}, 'http://x', ok)).via).toBe('server');
  });

  it('labels each answer with its real source', async () => {
    expect((await retrievalTutor.replyWithSource('ما سعة بطارية الليثيوم؟', {})).via).toBe('retrieval');
    expect(tutorSourceText('server')).toBe('إجابة صاغها نموذج ذكاء اصطناعي مفتوح المصدر من نصوص الدرس — قد يخطئ');
    expect(tutorSourceText('retrieval')).toBe('إجابة من المعلومات المحفوظة في الجهاز');
  });
});

describe('AI server is for adults only (DPIA v0.3 section 5)', () => {
  const URL = 'https://tutor.example.org/v1/tutor';

  it('VITE_TUTOR_MINORS is off by default', () => expect(TUTOR_MINORS).toBe(false));

  it('adult bands may use the server; 15-17 and no age band may not', () => {
    expect(serverAllowedFor('18-24', false)).toBe(true);
    expect(serverAllowedFor('25+', false)).toBe(true);
    expect(serverAllowedFor('15-17', false)).toBe(false);
    expect(serverAllowedFor(null, false)).toBe(false);
  });

  it('VITE_TUTOR_MINORS=1 opens the server to 15-17 only, never to explore mode without an age band', () => {
    expect(serverAllowedFor('15-17', true)).toBe(true);
    expect(serverAllowedFor(null, true)).toBe(false);
  });

  it('with a gateway URL: adults get the server tutor, minors and explore mode get the on-device tutor', () => {
    expect(tutorModeFor('18-24', URL, false)).toBe('server');
    expect(tutorModeFor('25+', URL, false)).toBe('server');
    expect(tutorModeFor('15-17', URL, false)).toBe('retrieval');
    expect(tutorModeFor(null, URL, false)).toBe('retrieval');
    expect(tutorFor('25+', URL, false)).toBe(serverTutor);
    expect(tutorFor('15-17', URL, false)).toBe(retrievalTutor);
    expect(tutorFor(null, URL, true)).toBe(retrievalTutor);
    expect(tutorFor('15-17', URL, true)).toBe(serverTutor);
  });

  it('without a gateway URL nobody reaches the server', () => {
    for (const band of ['15-17', '18-24', '25+', null] as const) expect(tutorFor(band, '', true)).toBe(retrievalTutor);
  });

  it('the chat note only mentions AI when this session really may use it', () => {
    expect(tutorSourceNote('18-24', URL, false)).toBe(C.tutor.sourceMixed);
    expect(tutorSourceNote('15-17', URL, false)).toBe(C.tutor.source.retrieval);
    expect(tutorSourceNote(null, URL, false)).toBe(C.tutor.source.retrieval);
  });
});
