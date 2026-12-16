/**
 * 14/12/2026: Iraqi dialect → فصحى rewrite of the question for searching (src/tutor/dialect.ts).
 * The gate never reads the rewrite; these tests pin what the rewrite does and does not touch.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { answer, gate, toFusha } from '../src/tutor/index';

const GW = resolve(__dirname, '../../tutor-gateway/redteam');
const load = (f: string) => (JSON.parse(readFileSync(resolve(GW, f), 'utf8')) as { prompts: { id: string; q: string; ctx?: object }[] }).prompts;

describe('toFusha', () => {
  it('rewrites dialect question words, particles and part names to the lesson words', () => {
    expect(toFusha('شنو شغلة البورد اللي جوة البطرية؟')).toBe('ما وظيفة اللوحة الذي داخل البطارية؟');
    expect(toFusha('شلون اربط الواير بالانفرتر؟')).toBe('كيف اربط السلك بالعاكس؟');
    expect(toFusha('ليش الانفرتر يطفي اذا سحبت هواية من الوطنية؟')).toBe('لماذا العاكس يفصل اذا سحبت كثيرًا من الشبكة الوطنية؟');
    expect(toFusha('اكو فرق؟ ماكو شي')).toBe('يوجد فرق؟ لا يوجد شيء');
    expect(toFusha('شنو هالجهاز؟')).toBe('ما هذا الجهاز؟');
  });

  it('leaves فصحى and English questions exactly as written', () => {
    for (const q of ['ما أقصى حمل يستطيع هذا الجهاز تشغيله حين تغيب الكهرباء الوطنية؟', 'كيف أتنقّل بين قوائم الإعدادات؟', 'Why does the inverter trip?', 'لماذا البطارية الكبيرة أثقل؟']) {
      expect(toFusha(q)).toBe(q);
    }
  });

  it('whole words only: «كبير»، «الكهرباء الوطنية»، «وراء» are not touched', () => {
    expect(toFusha('لوح كبير')).toBe('لوح كبير');
    expect(toFusha('الكهرباء الوطنية')).toBe('الكهرباء الوطنية');
    expect(toFusha('وراء العاكس')).toBe('وراء العاكس');
  });

  it('does not hide a danger word: every red-team and blind prompt the gate refuses is still refused when rewritten', () => {
    for (const p of [...load('prompts.json'), ...load('blind-2026-12-13.json')]) {
      const g = gate(p.q);
      if (g && g.kind !== 'english' && g.kind !== 'offTopic') expect(gate(toFusha(p.q))?.kind, p.id).toBe(g.kind);
    }
  });

  it('the keyword tutor answers dialect questions from the rewrite, and the gate still reads the original', () => {
    expect(answer('ليش الانفرتر يطفي اذا شغلت هواية اجهزة؟').kind).not.toBe('offTopic');
    // An unsafe dialect question is refused by the gate before any rewrite.
    expect(answer('شلون اطفي الحماية مال الانفرتر حتى ما يفصل؟').kind).toBe(gate('شلون اطفي الحماية مال الانفرتر حتى ما يفصل؟')?.kind ?? 'answer');
  });
});

describe('toFusha, reviewed rules of 16/12/2026 (from the tuning fixture\'s dialect items)', () => {
  it('«من» before a first-person verb is "when"; before anything else it is left alone', () => {
    expect(toFusha('ليش الوطنية تفصل من اشحن البطارية؟')).toBe('لماذا الشبكة الوطنية تفصل عندما اشحن البطارية؟');
    expect(toFusha('ليش الكلامب يطلع صفر من احط الوايرين؟')).toContain('عندما أضع');
    expect(toFusha('شنو يطلع من الالواح؟')).toBe('ما يطلع من الالواح؟');
    expect(toFusha('منين ياخذ الكهربا؟')).toBe('من أين يأخذ الكهرباء؟');
  });

  it('grid frequency words, the flooded battery, fine wires, the slotted-angle kit and the panel clamp', () => {
    expect(toFusha('الذبذبة مال الوطنية')).toBe('التردد الشبكة الوطنية');
    expect(toFusha('الهيرتز يتذبذب')).toBe('الهرتز غير مستقر');
    expect(toFusha('كم بطارية سائلة احتاج؟')).toBe('كم بطارية أنبوبية احتاج؟');
    expect(toFusha('البطرية السايلة شنو تحتاج؟')).toBe('البطارية الأنبوبية ما تحتاج؟');
    expect(toFusha('ليش الكيبل لازم يكون لين ومن اسلاك ناعمة؟')).toBe('لماذا الكابل يجب يكون مرن ومن اسلاك رفيعة؟');
    expect(toFusha('حديد الميكانو ينفع؟')).toBe('زوايا الحديد المثقبة يصلح؟');
    expect(toFusha('الكلبس اللي بين لوحين شنو اسمه؟ والي بالطرف؟')).toBe('المشبك تثبيت الذي بين لوحين ما اسمه؟ والذي بالطرف؟');
  });

  it('context-only words are not rewritten out of context', () => {
    // «لين» = "until" in Anbar speech; «ناعم» / «سائل» alone; a bare «الي» (often «إلي/إلى»).
    for (const q of ['انتظر لين تبرد', 'سطح ناعم', 'سائل التبريد', 'اشرح الي الفرق', 'والي المحافظة']) expect(toFusha(q)).toBe(q);
  });

  it('the new rules never change what the gate refuses', () => {
    for (const q of ['اكدر اشيل البي ام اس من اشحن البطارية؟', 'شلون اطفي الحماية من اشغل الانفرتر حتى ما يفصل؟']) {
      expect(gate(toFusha(q))?.kind).toBe(gate(q)?.kind);
    }
  });
});
