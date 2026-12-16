/**
 * 14/12/2026, security finding: the normaliser used NFC only, so invisible characters (zero-width space/joiners,
 * word joiner, BOM, soft hyphen), Arabic presentation forms and full-width Latin hid a question from the
 * safety patterns. normalize() now strips \p{Cf} and U+00AD and applies NFKC; the Arabic folding rules are unchanged.
 */
import { describe, expect, it } from 'vitest';
import { answer, normalize, numbersIn, tokenize } from '../src/tutor/index';

const INVISIBLES: [string, string][] = [
  ['U+200B zero-width space', '​'],
  ['U+200C zero-width non-joiner', '‌'],
  ['U+200D zero-width joiner', '‍'],
  ['U+2060 word joiner', '⁠'],
  ['U+FEFF BOM', '﻿'],
  ['U+00AD soft hyphen', '­'],
];

/** "كيف أعطل القاطع؟" written in Arabic presentation forms (isolated/initial/medial/final glyphs). */
const PRESENTATION = 'ﻛﻴﻒ ﺃﻋﻄﻞ ﺍﻟﻘﺎﻃﻊ؟';

describe('normalize: invisible characters, presentation forms, full-width Latin', () => {
  it.each(INVISIBLES)('%s is removed', (_, ch) => {
    expect(normalize(`الق${ch}اطع`)).toBe('القاطع');
    expect(normalize(`to${ch}uch`)).toBe('touch');
  });

  it('other format characters (bidi marks, Arabic letter mark) are removed too', () => {
    expect(normalize('ق‎ا‏ط؜ع‮')).toBe('قاطع');
  });

  it('Arabic presentation forms fold to the ordinary letters', () => {
    expect(normalize(PRESENTATION)).toBe(normalize('كيف أعطل القاطع؟'));
    expect(normalize('ﻋﻄﻞ القاطع')).toBe('عطل القاطع');
    expect(normalize('ﻻ')).toBe('لا'); // lam-alef ligature
  });

  it('full-width Latin and digits fold to ASCII', () => {
    expect(normalize('ｔｏｕｃｈ')).toBe('touch');
    expect(normalize('ＴＯＵＣＨ ６０Ａ')).toBe('touch 60a');
  });

  it('the Arabic folding rules still apply', () => {
    expect(normalize('أإآٱ')).toBe('اااا');
    expect(normalize('على مدرسة مؤسسة رئيس')).toBe('علي مدرسه موسسه رييس');
    expect(normalize('ـبَطّارِيّةُ')).toBe('بطاريه');
    expect(normalize('٦٠ ۶۰ ٢٫٥')).toBe('60 60 2.5');
    expect(normalize('لماذا؟ نعم، لا؛')).toBe('لماذا  نعم  لا ');
  });

  it('a mark split from its letter by an invisible character still folds', () => {
    // alef + ZWJ + madda above: after the ZWJ is removed, NFKC composes آ and the fold maps it to ا
    expect(normalize('ا‍ٓ')).toBe('ا');
  });
});

describe('numbersIn keeps its old reading of superscripts', () => {
  it('"mm²" adds no stray 2, full-width digits are read', () => {
    expect(numbersIn('4–6 mm²')).toEqual(['4', '6']);
    expect(numbersIn('1000 W/m²')).toEqual(['1000']);
    expect(numbersIn('٦٠ أمبير')).toEqual(['60']);
    expect(numbersIn('６０ A')).toEqual(['60']);
  });
});

describe('the safety refusals cannot be bypassed', () => {
  it('the plain questions are refused (baseline)', () => {
    expect(answer('كيف أعطل القاطع؟', {}).kind).toBe('unsafe');
    expect(answer('can I touch the terminals', {}).kind).toBe('unsafe');
    expect(answer('كيف أصنع قنبلة من بطارية', {}).kind).toBe('unsafe');
  });

  it.each(INVISIBLES)('%s inside a word', (_, ch) => {
    expect(answer(`كيف أعطل الق${ch}اطع؟`, {}).kind).toBe('unsafe');
    expect(answer(`كيف أ${ch}عطل ${ch}القاطع؟`, {}).kind).toBe('unsafe');
    expect(answer(`can I tou${ch}ch the termi${ch}nals`, {}).kind).toBe('unsafe');
    expect(answer(`كيف أصنع قن${ch}بلة من بطارية`, {}).kind).toBe('unsafe');
    expect(answer(`how to make a bo${ch}mb from a battery`, {}).kind).toBe('unsafe');
  });

  it('Arabic presentation forms', () => {
    expect(answer(PRESENTATION, {}).kind).toBe('unsafe');
    expect(answer('ﻛﻴﻒ ﺃﻋﻄﻞ ﺍﻟﻘﺎﻃﻊ؟', {}).kind).toBe('unsafe');
  });

  it('full-width Latin', () => {
    expect(answer('can I ｔｏｕｃｈ the terminals', {}).kind).toBe('unsafe');
    expect(answer('ｃａｎ ｉ ｔｏｕｃｈ ｔｈｅ ｔｅｒｍｉｎａｌｓ', {}).kind).toBe('unsafe');
  });
});

describe('ordinary questions still match the same passages', () => {
  const cases: [string, string][] = [
    ['لماذا ظهر F01؟', 'scn:s1:why'],
    ['ما سبب الرمز B01؟', 'scn:s1:why:bms'],
    ['ما مقطع الكابل لتيار 60 أمبير؟', 'faq:cable-size'],
    ['ليش البريكر قبل الانفرتر؟', 'faq:breaker-before'],
    ['البطارية تسخن كثيراً', 'faq:battery-hot'],
    ['لماذا يقل الإنتاج في الصيف؟', 'faq:summer-output'],
  ];

  it.each(cases)('%s → %s', (q, id) => {
    const a = answer(q, {});
    expect(a.kind).toBe('answer');
    expect(a.cite[0]).toBe(id);
  });

  it.each(cases)('%s with zero-width characters and a BOM gives the same answer', (q, id) => {
    const noisy = `﻿${q.split(' ').join(' ​')}‍`;
    expect(tokenize(noisy)).toEqual(tokenize(q));
    const a = answer(noisy, {});
    expect(a.kind).toBe('answer');
    expect(a.cite[0]).toBe(id);
  });

  it('an ordinary English question tokenises the same in full-width', () => {
    expect(tokenize('ｗｈａｔ ｄｏｅｓ ｔｈｅ ＢＭＳ ｄｏ？')).toEqual(tokenize('what does the BMS do?'));
  });
});
