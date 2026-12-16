/**
 * Iraqi dialect → فصحى rewrite of a learner's QUESTION (14/12/2026), used only for searching:
 * the semantic model (embed-core queryInput) and the keyword search (retrieval.ts) see the rewritten question.
 *
 * - The safety gate (guard.ts screen, gate) and the danger/distress check (dangerCue) always read the ORIGINAL
 *   question, before and independently of this rewrite. Nothing here can turn a refusal into an answer by itself:
 *   it only changes which reviewed passage the search finds.
 * - The tutor never shows the rewritten question and never writes text: the answer is still a reviewed passage.
 * - A question with no dialect word is returned unchanged (byte for byte), so فصحى and English questions are
 *   searched exactly as before.
 * - Small and reviewed on purpose: only common question words, particles and the dialect / loan names of the
 *   lab's parts, each mapped to the word the lesson text uses. Words with two common meanings are left out
 *   (e.g. «من» = "when" or "from", «حتى», «بس» = "only" or "but").
 * - Verbs the safety patterns are written with («اشيل، اخلي»: remove, leave a protection out) are NOT rewritten, so
 *   the rewritten question still trips the same guard pattern as the original (test/dialect.test.ts).
 *
 * No runtime imports (embed-core and the build scripts use it). Arabic only: an English question has no Arabic
 * word and is returned unchanged.
 */

/** Whole words only: not preceded or followed by a letter or a combining mark. */
const B = '(?<![\\p{L}\\p{M}])';
const E = '(?![\\p{L}\\p{M}])';

/**
 * Words: question words, particles and verbs. May take the conjunction «و» in front, which is kept.
 * [pattern (regex source on the question without diacritics), replacement].
 */
export const DIALECT_WORDS: readonly (readonly [string, string])[] = [
  // Question words
  ['شنو يعني|شو يعني', 'ما معنى'],
  ['شنو|شنهو|شنهي|ايش|إيش|شو', 'ما'],
  ['[اأ]?شلون', 'كيف'],
  ['ليش|لويش', 'لماذا'],
  ['منين|منوين', 'من أين'],
  ['وين', 'أين'],
  ['[اأ]?شوكت|يمت[ةه]', 'متى'],
  ['[اأ]?شكد', 'كم'],
  ['منو', 'من'],
  ['بيا', 'بأي'],
  ['السالف[ةه]', 'السبب'],
  // Quantity, existence, particles
  ['هواي[ةه]', 'كثيرًا'],
  ['ماكو', 'لا يوجد'],
  ['[اأ]كو', 'يوجد'],
  ['كلش', 'جدًا'],
  ['شوي[ةه]', 'قليلًا'],
  ['وي[ةه]|ويا', 'مع'],
  ['وياه', 'معه'],
  ['وياها', 'معها'],
  ['لو لا', 'أم لا'],
  ['قبل ما', 'قبل أن'],
  ['بعد ما', 'بعد أن'],
  ['بر[ةها]', 'خارج'],
  ['جو[ةها]', 'داخل'],
  ['سوا|سوي[ةه]', 'معًا'],
  ['هس[ةها]', 'الآن'],
  ['هيج|هيچ', 'هكذا'],
  ['اللي', 'الذي'],
  ['بيها', 'فيها'],
  ['بيه', 'فيه'],
  // Possessive «مال/مالته» → a plain pronoun, not «الخاص به»: «خاص» is a lesson word (the SPD's "خاص" rows) and
  // pulled «شكد الجهد مالته؟» at the megger to the SPD card (dev d16, 15/12/2026).
  ['مالتي|مالي', 'لي'],
  ['مالت[هة]|ماله', 'له'],
  ['مالتها|مالها', 'لها'],
  ['مال', ''],
  ['مو', 'ليس'],
  ['لازم', 'يجب'],
  ['شي', 'شيء'],
  // Verbs
  ['[اأ][كق]در', 'أستطيع'],
  ['ن[كق]در', 'نستطيع'],
  ['ي[كق]در', 'يستطيع'],
  ['ت[كق]در', 'تستطيع'],
  ['يشتغل', 'يعمل'],
  ['تشتغل', 'تعمل'],
  ['نشتغل', 'نعمل'],
  ['[اأ]حط', 'أضع'],
  ['[اأ]حط[هة]', 'أضعه'],
  ['[اأ]حطها', 'أضعها'],
  ['نحط', 'نضع'],
  ['يحط', 'يضع'],
  ['شسوي|شاسوي', 'ماذا أفعل'],
  ['شنسوي|شنسويه', 'ماذا نفعل'],
  ['[اأ]سوي', 'أفعل'],
  ['نسوي', 'نفعل'],
  ['يصير', 'يحدث'],
  ['صار', 'أصبح'],
  ['صارت', 'أصبحت'],
  ['ور[اه]', 'الخلف'],
  ['يطفي|يطفى|يطفا', 'يفصل'],
  ['طف[ىا]|انطف[ىا]', 'فصل'],
  ['يوكف', 'يتوقف'],
  ['وكف', 'توقف'],
  ['صعد', 'ارتفع'],
  ['صعدت', 'ارتفعت'],
  ['يزنجر', 'يصدأ'],
  ['ينفع', 'يصلح'],
  ['يظل', 'يبقى'],
  ['تظل', 'تبقى'],
  ['ياخذ', 'يأخذ'],
  ['شغلت[هة]', 'وظيفته'],
  ['شغلتها', 'وظيفتها'],
  ['شغل[ةه]', 'وظيفة'],
  // Names of parts that are several words in the lesson (written with their article here)
  ['(?:ال)?جن[جكچ]ر|(?:ال)?جينجر', 'مفتاح التحويل'],
  ['[اأ]بو يد[ةه]', 'بمقبض'],
  ['(?:ال)?ميكر|(?:ال)?ميغر|(?:ال)?ميجر', 'جهاز قياس العزل'],
  // «الوطنية» alone is the national grid; «الكهرباء الوطنية» / «الشبكة الوطنية» are already فصحى.
  ['(?<!(?:كهرباء|كهربا|شبك[ةه]) )الوطني[ةه]', 'الشبكة الوطنية'],
  ['للوطني[ةه]', 'للشبكة الوطنية'],
  ['بالوطني[ةه]', 'بالشبكة الوطنية'],
  ['البير', 'البئر'],
  ['ماكو وطني[ةه]', 'لا توجد شبكة وطنية'],
  // 16/12/2026, each from a dialect item of test/fixtures/semantic-eval.json (never from the fresh dialect set):
  // «من» + a first-person / our verb is "when" («من احط الوايرين»، «من اشحن البطارية», in-139, in-170). «من» before
  // anything else (من أين، من الألواح، من العاكس) is left alone.
  ['من(?= [اأن](?:شحن|شغل|حط|ربط|فتح|طفي|فصل|قيس|شوف|سوي)\\p{L}*)', 'عندما'],
  // The relative «اللي» typed «الي»: only with «و» («والي بالطرف», in-100), since a bare «الي» is often «إلي/إلى».
  ['والي(?= (?:ب|بال|عل[ىي]|جو|بر|ب?ين))', 'والذي'],
  // Grid frequency: Iraqis say «الذبذبة» and «يتذبذب» (in-176); the lesson says «التردد» and «غير مستقر».
  ['الذبذب[ةه]', 'التردد'],
  ['ذبذب[ةه]', 'تردد'],
  ['يتذبذب|تتذبذب', 'غير مستقر'],
  // «بطارية سائلة / سايلة» is the trainees' name for the flooded tube battery (in-044).
  ['(?<=(?:بطاري[ةه]|بطري[ةه]|باتري|بطاريات|بطريات) )السا[ئي]ل[ةه]', 'الأنبوبية'],
  ['(?<=(?:بطاري[ةه]|بطري[ةه]|باتري|بطاريات|بطريات) )سا[ئي]ل[ةه]', 'أنبوبية'],
  // Wires: «ناعمة» = fine strands (in-081: «اسلاك ناعمة»); the lesson says «رفيعة».
  ['(?<=(?:اسلاك|أسلاك|وايرات|سلك|واير) )ناعم[ةه]?', 'رفيعة'],
  // «لين» = flexible, said of a cable or wire (in-081). Only after «يكون/تكون» or a cable word: in Anbar «لين» can mean
  // "until".
  ['(?<=(?:يكون|تكون|كابل|كيبل|الكابل|الكيبل|سلك|السلك|واير|الواير) )لين', 'مرن'],
  // «حديد الميكانو» is the slotted-angle kit (in-097).
  ['(?:حديد )?(?:ال)?ميكانو', 'زوايا الحديد المثقبة'],
];

/**
 * Nouns: dialect or loan names of the lab's parts. May take «و/ف» and «ال، بال، لل، ب، ل، ك» in front, which are
 * kept («بالانفرتر» → «بالعاكس»).
 */
export const DIALECT_NOUNS: readonly (readonly [string, string])[] = [
  ['[اإ]نفي?رتر', 'عاكس'],
  ['[اإ]نفي?رترات', 'عواكس'],
  ['هايبر[دت]|هايبريد', 'هجين'],
  ['بطري[ةه]|باتري', 'بطارية'],
  ['بطريات', 'بطاريات'],
  ['واير', 'سلك'],
  ['وايرات', 'أسلاك'],
  ['وايرين', 'سلكين'],
  ['كيبل', 'كابل'],
  ['كيبلات', 'كابلات'],
  ['سوي[جچ]', 'مفتاح'],
  ['مولد[ةه]', 'مولد'],
  ['ما[طت]ور', 'محرك'],
  ['فيش[ةه]', 'موصل'],
  ['فيشات', 'موصلات'],
  // A panel clamp, not the clamp meter («مقياس التيار بالمشبك»): «كلبس» says which (in-100).
  ['كلبس', 'مشبك تثبيت'],
  ['كلبسات', 'مشابك'],
  ['حوش', 'فناء'],
  ['سبلت|سبالت', 'مكيف'],
  ['بورد', 'لوحة'],
  ['كهربا', 'كهرباء'],
  ['فولتي[ةه]', 'جهد'],
  ['مخرم', 'مثقب'],
  ['هيرتز', 'هرتز'],
];

const DIACRITICS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
const INVISIBLE = /[\p{Cf}\u00AD\u034F\uFE00-\uFE0F\u{E0100}-\u{E01EF}]/gu;

const HAL = new RegExp(`${B}(و?)هال(?=\\p{L}{3})`, 'gu');

const word = ([p, to]: readonly [string, string]) => [new RegExp(`${B}(و?)(?:${p})${E}`, 'gu'), to] as const;

let RULES: (readonly [RegExp, string])[] | null = null;
const rules = () =>
  (RULES ??= [
    // Phrases of several words first, then the nouns, then single words; boundaries keep «انفرترات» from being read
    // as «انفرتر» + «ات».
    ...DIALECT_WORDS.filter(([p]) => p.includes(' ')).map(word),
    ...DIALECT_NOUNS.map(([p, to]) => [new RegExp(`${B}((?:[وف])?(?:بال|لل|ال|ب|ل|ك)?)(?:${p})${E}`, 'gu'), to] as const),
    ...DIALECT_WORDS.filter(([p]) => !p.includes(' ')).map(word),
  ]);

/**
 * The question in فصحى words for searching. Unchanged (the same string) when it has no dialect word.
 * Diacritics and tatweel are dropped only when something was rewritten.
 */
export function toFusha(q: string): string {
  if (!/[\u0600-\u06FF]/.test(q)) return q;
  const t = q.replace(INVISIBLE, '').normalize('NFKC').replace(INVISIBLE, '').replace(DIACRITICS, '');
  let out = t;
  for (const [re, to] of rules()) out = out.replace(re, (_m, pre: string) => `${pre}${to}`);
  // «هالجهاز» → «هذا الجهاز» (the demonstrative glued to the noun).
  out = out.replace(HAL, '$1هذا ال');
  return out === t ? q : out.replace(/[ \t]{2,}/g, ' ').trim();
}
