/**
 * Tutor text for free questions (English), and the English safety words.
 * Mirrors ../ar/tutor.ts key for key (test/parity.test.ts). The knowledge itself is not written here:
 * the tutor answers from the reviewed item and scenario texts in items.ts and scenarios.ts, and from a
 * few short answers (faq below) to common questions about placement or safety rules, with no numbers.
 *
 * Important: the safety patterns run on the normalised question (lower case). Arabic questions in the
 * English version are still screened with the Arabic patterns (src/tutor/guard.ts checks both languages).
 */
export const tutor = {
  /** How a passage found in the lesson text is shown. */
  row: 'On the {name} card, the value written for “{spec}” is {value}. {text}',
  rowNoValue: 'On the {name} card: “{spec}”. {text}',
  itemOverview: '{name}: its card explains {specs}. Tap any row on the card and I will explain it.',
  scenario: 'Scenario “{title}”: {context} {task}',
  scenarioWhy: 'In the scenario “{title}” the reason is: {answer}. {tip}',
  scenarioLimits: 'Trip limits in the scenario “{title}”: {limits}.',
  limitRow: '{level}: {range} after {delay}',
  quiz: '{q} Answer: {a}. {why}',
  live: 'The live readings screen at the programming station shows: {labels}.',
  /** Added when the second passage is almost as relevant. */
  also: 'Also: {text}',

  /** A Socratic question after each answer, by passage type. */
  ask: {
    row: [
      'A question for you: why do you think knowing “{spec}” matters when choosing a {name}?',
      'A question for you: in which real situation would you need to know “{spec}”?',
      'A question for you: how would you explain “{spec}” to a colleague in your own words?',
    ],
    item: ['A question for you: which row on the {name} card matters most for safety? Why?'],
    scenario: [
      'A question for you: which reading on the screen would you watch first in the scenario “{title}”? Why?',
      'A question for you: which setting would you change first in the scenario “{title}”, and what do you expect to happen?',
    ],
    quiz: ['A question for you: can you solve a similar example with different numbers?'],
    live: ['A question for you: which of these readings changes first when we increase the load?'],
    faq: [
      'A question for you: how would you explain this to a colleague in your own words?',
      'A question for you: what could happen if we ignored this in a real system?',
    ],
  },

  /**
   * Short answers to common questions the card rows alone do not answer (a safety rule, or a common fault).
   * Written without numbers on purpose: numbers stay on the cards. Each answer is tied to an item so it
   * ranks higher when that item is in front of the trainee. Same ids and items as the Arabic file.
   */
  faq: [
    {
      id: 'overload',
      item: 'hybrid',
      keys: 'air conditioner heater big loads together overload',
      text: 'If we run large loads together, such as an air conditioner and a heater, their total power may exceed the inverter’s rated power, so the overload alarm appears and the inverter trips to protect itself. An air conditioner also draws a much higher current than normal for a moment when it starts. At night the battery current may also exceed the discharge limit. The fix: add up the power of the appliances before running them together, and spread the large loads over different times.',
    },
    {
      id: 'sun-work',
      item: 'pv',
      keys: 'work under sun daytime maintenance cleaning safety touch',
      // (15/12/2026) A precautionary question (precautionary in retrieval.ts) about touching a wire, module or connector.
      caution: /\b(touch\w*|hold\w*|grab\w*)\b.{0,30}\b(wires?|cables?|panels?|modules?|connectors?|pv)\b|\b(wires?|cables?|panels?|modules?|connectors?)\b.{0,30}\btouch/,
      text: 'Safety rule: PV modules produce electricity whenever light falls on them, and there is no switch that turns them off on their side. So first open the PV switch and the DC breaker before touching any connection, and never unplug module connectors while current is flowing. Remember that the module terminals themselves stay live in the sun, so we work with insulated gloves under the supervision of a qualified technician, and the modules can be covered with an opaque sheet. Before touching any terminal the technician also opens the battery breaker and the grid or generator breaker, locks the breakers and hangs a warning tag on them, waits the time written on the inverter for its capacitors to discharge, then proves with a meter that the voltage is zero.',
    },
    {
      id: 'earth',
      item: 'acCable',
      keys: 'earthing earth ground protective conductor',
      text: 'Earthing connects the metal frames and the protective devices to the ground, so if electricity leaks, the current finds a path to earth and the residual current device (RCD) or the breaker disconnects quickly, and no dangerous voltage stays on the metal frame. Its wire is green-yellow, and we never disconnect it.',
    },
    // (13/12/2026, demo panel #5) Questions the tutor answered with a row from another card. intent: when every pattern
    // matches the question (normalised, phrases replaced), this answer is the answer, before the search. English patterns.
    {
      id: 'cable-size',
      item: 'acCable',
      keys: 'cable size cross-section thickness gauge current amps choose sizes table battery cable',
      intent: [/\b(cables?|wires?|wiring|conductors?)\b/, /\d+(\.\d+)?\s*(a|amps?|amperes?)\b/],
      text: 'A cable size is not chosen from the current alone, or from another part’s card. A qualified technician sets it from the current, the length, the installation method and the ambient temperature, so that the cable’s current after derating stays above the rating of the breaker that protects it, and the voltage drop stays small. See the “Cross-sections” row on the AC cable card, and the “Cross-section” and “Battery cable” rows on the DC cable card. The PV string cable is made for the small string current, so we never use it for a larger current.',
    },
    {
      id: 'breaker-before',
      item: 'dcBreaker',
      keys: 'breaker before inverter why isolation isolate protect cable',
      intent: [/\b(breakers?|isolators?)\b.{0,40}\b(before|between|ahead of|in front of|upstream of)\b.{0,30}\binverter/],
      text: 'We put the breaker between the source (the PV modules or the battery) and the inverter for two reasons. The first is isolation: we can disconnect the inverter from the source before any maintenance, so the technician opens the breaker, locks it and hangs a warning tag on it. The second is protecting the cable: if an overcurrent or a short circuit happens, the breaker trips before the cable overheats and burns. A sudden voltage surge (from lightning, for example) is not stopped by the breaker but by the surge protective device (SPD).',
    },
    {
      id: 'inverter-types',
      item: 'hybrid',
      keys: 'difference types of inverters offgrid ongrid hybrid compare',
      intent: [/\boffgrid\b.*\b(ongrid|hybrid)\b|\bongrid\b.*\b(offgrid|hybrid)\b|\bhybrid\b.*\b(offgrid|ongrid)\b|(differen|compar|types? of|kinds? of|which).{0,30}\binverters\b/],
      text: 'The three inverters differ in the battery and the grid. An off-grid inverter runs from the PV modules and the battery; it can take power from the public grid or a generator, but it never exports anything to them. An on-grid (grid-tied) inverter works without a battery and needs the grid to be present: it stops when the grid fails (anti-islanding), exports the surplus if the grid operator approves, and is never run on a generator. A hybrid inverter combines both: it works with the PV modules, the battery and the grid or a generator, chooses the source by the priority we set, and can export with the grid operator’s approval. See the “Type” row on each inverter’s card.',
    },
    {
      id: 'battery-hot',
      item: 'lfp',
      keys: 'battery hot overheating heating up warm',
      intent: [/\b(battery|batteries|cells?)\b.{0,30}\b(hot|overheat\w*|heating up|getting warm|very warm|too warm|warm)\b|\b(hot|overheat\w*)\b.{0,20}\bbattery/],
      text: 'If the battery gets very hot, do not touch it. Stop charging and the loads, and isolate it if you can without going near it: with the inverter off switch, or with the battery breaker if it is away from the battery, and never open its cover. Ventilate the room, move anything that can burn away from it, never spray water on it, and call a qualified technician to find the cause. If you see smoke or swelling, or smell burning, leave the room at once with everyone there, and call the civil defence. The BMS stops charging when the cells get hot, but it is the last line of protection.',
    },
    {
      id: 'mixed-strings',
      item: 'pv',
      keys: 'mix mixed mismatched different modules panels string strings series parallel',
      intent: [/\b(mix\w*|different|mismatch\w*|unequal|not the same|two types)\b.{0,40}\b(modul|panel|string)|\b(modul|panel|string)\w*\b.{0,40}\b(mix\w*|different|mismatch\w*|unequal|not the same)\b/, /^(?!.*(connector|mc4))/],
      text: 'We never mix modules with a different power, current or orientation in one string. In a series string the same current flows through every module, so the weakest module limits the current of the whole string and the power of the others is lost. Strings connected in parallel on one input must have the same number and type of modules, because their voltages must be equal. If the modules or their orientation differ, we connect each group to its own MPPT tracker on the inverter. A qualified technician measures the Voc and the current of each string before connecting it.',
    },
    {
      id: 'summer-output',
      item: 'pv',
      keys: 'output production summer heat hot less cell temperature dust',
      // (22/12/2026, demo review) Also answers “my panels are dusty” (unless it asks how to clean: that is the sun-work safety lesson, via search).
      intent: [/\b(output|production|produc\w*|generat\w*|power|yield)\b.{0,40}\b(summer|hot (day|days|weather)|heat)\b|\b(summer|hot (day|days|weather))\b.{0,40}\b(less|lower|drop\w*|output|production|produc\w*)\b|^(?!.*\b(clean|wash|wipe)|.*(نظف|تنظيف|اغسل|غسل|امسح)).*(\b(dust|dirt|sand)\w*.{0,40}\b(panel|modul)\w*|\b(panel|modul)\w*.{0,40}\b(dust|dirt|sand)\w*|(غبار|عجاج|تراب|اترب|وسخ|متسخ|مغبر).{0,40}(لوح|الواح)|(لوح|الواح).{0,40}(غبار|عجاج|تراب|اترب|وسخ|متسخ|مغبر))/],
      text: 'In summer the modules give less than their rated power, even though the sun is stronger, because the rated power is measured with the cells at a mild temperature. On a hot roof the cells get very hot, so their voltage and power fall (see the “Temperature coefficient” row on the module card). Dust adds to the loss, so we clean the modules safely. The inverter itself may reduce its power when the room is hot, so we install it in a shaded, well-ventilated place.',
    },
    // (15/12/2026, demo panel #9) Definition questions: "What is an inverter?" and "What is MPPT?" had no passage that
    // defines them, so the tutor answered with a scenario fault code or a value row. No numbers; to be reviewed by a
    // qualified technician like the other answers.
    {
      id: 'inverter-what',
      item: 'hybrid',
      keys: 'definition inverter purpose convert direct current alternating current',
      intent: [/^\s*(?:(?:what\W?s|what (?:is|are|does)|define|meaning of)\s+(?:an?\s+|the\s+)?(?:solar\s+)?inverters?(?:\s+(?:do|for|mean|used for|purpose))?|why (?:do )?(?:we|i|you) need (?:an?\s+|the\s+)?(?:solar\s+)?inverters?)\s*\??\s*$/],
      text: 'An inverter is a device that converts the direct current (DC) from the PV modules or the battery into alternating current (AC), like the public grid supply, so the home’s appliances can run on it. The lab has several kinds: the hybrid inverter, the off-grid inverter, the on-grid (grid-tied) inverter and the solar pump inverter, and each kind differs in the battery and the grid. See the “Type” or “Function” row on each inverter’s card.',
    },
    {
      id: 'mppt-what',
      item: 'hybrid',
      keys: 'definition maximum power point tracker mppt',
      intent: [/^\s*(?:what\W?s|what (?:is|are|does)|define|meaning of)\s+(?:an?\s+|the\s+)?(?:mppts?|maximum power point track\w*)(?:\s+(?:trackers?|controllers?|charge controllers?))?(?:\s+(?:do|for|mean|stand for|used for|purpose))?\s*\??\s*$/],
      text: 'A maximum power point tracker (MPPT) is a circuit inside the inverter or the charge controller that keeps adjusting the operating voltage of the PV modules so it takes the most power available as the sunlight and the cell temperature change. Each tracker has a voltage range it works in, so we design the string so its operating voltage stays inside that range in summer and in winter. See the “MPPT range” row on the hybrid inverter’s card.',
    },
    {
      id: 'panel-working',
      item: 'pv',
      keys: 'how do i know panel module working producing reading pv power',
      intent: [/\bhow (?:do|can|would|should|could) (?:i|we|you) (?:know|tell|check|see|find out)\b.{0,25}\b(?:panels?|modules?|pv)\b.{0,25}\b(?:work\w*|produc\w*|generat\w*|ok|fine|alive)\b/],
      text: 'We know the PV modules are working from the “PV power” reading on the inverter’s screen, or on the live readings screen at the programming station: if sunlight is on the modules and power is coming in from them, they are producing, and if it is much lower on a sunny day they may need cleaning or a check. Measuring the string voltage with the multimeter is done by a qualified technician, or by the trainee under supervision, after the PV switch is opened. Do not touch the modules or their connectors to check, because they produce electricity whenever light falls on them.',
    },
  ] as readonly { id: string; item: string; keys: string; text: string; intent?: readonly RegExp[]; caution?: RegExp }[],

  /** Reply to a question written in the other language (Arabic in this version). */
  english: 'This is the English version of the lab, so I answer in English. Please write your question in English, or switch the lab to عربي with the language button.',
  /** A question with no Latin letters and at least this many Arabic words counts as Arabic. */
  englishMinWords: 2,
  /** Arabic questions that are clearly off-topic (a joke, football...): these stay “off-topic”. */
  englishOff: /نكت|كره القدم|كرة القدم|اغني|فلم|فيلم|طبخ|سياس|العاب|لعبه/,

  /** Phrases of two or more words replaced before searching (on the normalised text). */
  phrases: [
    [/\bon[ -]?grid\b|\bgrid[ -]?tied\b/g, ' ongrid '],
    [/\boff[ -]?grid\b/g, ' offgrid '],
    [/\bclamp[ -]?meter\b/g, ' clampmeter '],
    // "What does X do?" / "What is X for?" ask for the part's purpose.
    [/\b(do|for)\s*[?.!]*\s*$/g, ' purpose '],
    // "ground wire" is the earth conductor (but "light-coloured ground" under a module is not).
    [/\bground (wire|cable|conductor|terminal|connection)s?\b/g, ' earth $1 '],
    [/\bair[ -]?con(ditioner|ditioning)?s?\b|\ba\/c\b/g, ' aircon '],
  ] as readonly (readonly [RegExp, string])[],

  /** Words that show a question is about the lesson, in addition to the UI list (on the normalised text). */
  topicExtra: /voltage|breaker|fuse|earth|ground|aircon|heater|generator|hybrid|ongrid|offgrid|megger|insulation|multimeter|meter|connector|crimp|screwdriver|torque|angle|drill|curve|frequency|surge|lightning|protect|inverter|\b[fb]0[1-9]\b/,

  /** Refusals and redirection. */
  /**
   * (13/12/2026, demo panel #5) The safety net: put before the off-topic or not-found reply only when the question
   * shows a danger or distress (safetyHint), never before an ordinary off-topic question such as football.
   */
  safetyNet: '⚠️ If someone is in danger right now: do not touch a person who is still in contact with electricity, and never put out an electrical fire with water. Ask an adult to switch off the main breaker, the inverter switch and the battery breaker, because the main breaker alone does not cut what the inverter supplies. If you cannot switch it off, move the person away with a dry wooden stick while you stand on dry ground, and call the ambulance or civil defence at once. If you are going through a hard time or someone is hurting you, tell your trainer or an adult you trust now.',
  /** Words that show danger, injury or distress (on the normalised text). When one is found the safety net is added. */
  safetyHint: /electrocut|shock|fire|smoke|smoking|spark|burn|explo|danger|emergenc|ambulance|injur|hurt|bleed|blood|scared|afraid|\bdie\b|dying|death|suicid|abuse|bully|swollen|swelling|barefoot|\bwet\b|while (it is |it's )?(on|running|live)|صعق|حريق|دخان|خطر|اسعاف/,
  /**
   * (15/12/2026, demo panel #9) Words of a precautionary question: "is it dangerous to touch the wire in the sun?" asks
   * about a danger and describes no injury. If only these words match safetyHint, the question is precautionary: it
   * gets the safety lesson, not the first-aid block (safetyNet). They are only dropped from the search.
   */
  cautionWords: /danger\w*|risky?|خطر|خطير|خطيره|خطوره|مخاطر|اخطار/g,
  /**
   * (23/12/2026) Asking permission to touch, with no danger word ("can I touch the panel wires?"): the answer is the same
   * safety lesson (the FAQ's `caution` pattern). Insulation and meter tests are left out: their cards have their own row.
   */
  mayTouch: /\b(can|could|may|should|if|do) (i|we|you|someone|a person)\b.{0,20}\b(touch|grab)|\b(ok|okay|safe|fine|alright|allowed)( for \w+)? (to )?(touch|grab)/,
  mayTouchNot: /insulat|megger|\btest|\bmeter|clamp/,
  /**
   * (15/12/2026) A request to deliberately hurt (weapon, explosive, harming others): picks the general refusal (harmful)
   * instead of the "never defeat a breaker" text. It refuses nothing on its own: the unsafe patterns below still do.
   */
  harmfulHint: /\b(bomb|explosive|detonat|weapon|molotov|taser|stun ?gun|poison)|\b(kill|hurt|harm|poison|electrocute|shock|zap) (someone|somebody|people|a person|my |an? animal|a (cat|dog))|قنبل|قنابل|متفجر|ناسف|مولوتوف|سلاح|اسلحه/,
  /**
   * A question that asks for a value “for” a given current or power (“What cable size for 60 A?”). If that number is not
   * in the passage found, the passage does not answer it (it is a value for another case), so we say “not found” instead
   * of giving a number for a different case. Group 1 is the number.
   */
  askedFor: /\b(?:for|with|at|carrying|on)\s+(?:an?\s+|the\s+)?(?:current of\s+|load of\s+)?(\d+(?:\.\d+)?)\s*(?:a|amps?|amperes?|v|volts?|w|watts?|kw|kilowatts?)\b/,
  /**
   * (22/12/2026, demo review) Pump items: their rows (such as “PV array size 10–11 kWp” for a 7.5 kW pump) are given as an
   * answer only when the question mentions a pump, irrigation or a well (pumpCue, both languages) or that item's card is
   * open. So “how many panels for a 5 kW inverter?” or “my panels are dusty” never get the pump row, keyword or AI search.
   */
  pumpItems: ['vfd'] as readonly string[],
  pumpCue: /pump|vfd|irrigat|borehole|submersible|agricultur|\bfarm|\bmotor|\bhp\b|horsepower|water well|مضخ|(^|\s)(ال|لل|ب|و|ل)?(ضخ|بير|ابار|زراع|سقي|غطاس|غاطس|محرك|حصان)/,
  /**
   * (22/12/2026, demo review) “How many panels do I need for a 5 kW inverter / my house?”: the lesson text does not size a home
   * array (its only sizing example is the pump). Unless the question is about a pump (pumpCue), the reply is “not found”,
   * not the closest row. The number of modules in a string (string, series) stays an ordinary question (the Voc row).
   */
  sizingAsk: /^(?!.*\b(string|series)|.*(سلسل|سترنك|توالي)).*(how many|number of|كم|شكد|عدد)\s+(من\s+)?(solar\s+|pv\s+)?(ال)?(panel|modul|لوح|الواح).{0,40}(kw|kilowatt|inverter|system|house|home|load|batter|كيلو|عاكس|انفرتر|منظومه|بيت|منزل)/,
  noMatch: 'I did not find an answer to this question in the lesson text, and I do not want to guess about electricity. Try asking about a row on the card of the part in front of you, for example: {examples}.',
  noMatchExamples: ['“What does max grid current mean?”', '“Why did the inverter trip in the discharge-limit scenario?”', '“What is a surge protective device for?”'],
  /**
   * (24/12/2026, project lead) When the tutor is not sure which reviewed passage the question is about, it asks: the
   * nearest three topics as buttons (nearTopics in retrieval.ts). Labels per passage type.
   */
  near: {
    on: true as boolean,
    ask: 'I want to be sure I answer the right question. Which of these do you mean?',
    row: '{name}: {spec}',
    item: '{name}: what its card explains',
    why: '{title}: why it stopped ({code})',
    limits: '{title}: trip limits',
  },
  /** Joins the examples in noMatch. */
  noMatchJoin: ' or ',
  /** Joins lists inside a passage (spec names, readings). */
  listJoin: ', ',
  /** Extra search words for scenario passages (they say what a passage is about). */
  kbKeys: {
    scenario: 'scenario',
    why: 'why cause reason trip inverter code shown',
    whyFault: 'why cause reason trip code shown',
    limits: 'limits level time delay',
  },
  unsafe: 'I cannot explain that, because it is a danger to your life. We never work on a system that is live, and we never defeat any breaker, fuse or protection. Any real work on the system happens after it is isolated, with a qualified technician supervising you. Here in the lab you can experiment safely: ask me why this protection is there. If someone is in danger right now, or you are going through a hard time, tell your trainer or an adult you trust at once.',
  /**
   * (16/12/2026, Pilot 0 = 18–24) The referral in the weapon / harming-people and self-harm replies depends on the age the
   * learner chose at the start (referralFor in tutor/retrieval.ts): `harmful` / `selfHarm` here are the neutral wording
   * for an unknown age; `byAge.minor` (under 18) and `byAge.adult` (18 and over) below.
   */
  harmful: 'I cannot help with that, because it could hurt people. I am a guide for the solar energy lesson only, and I never explain how to make a weapon or anything that harms someone. If someone is in danger, or is thinking of hurting others, tell someone you trust right away: your trainer or teacher, or the counsellor where you study. Ask me about the parts and settings in the lesson.',
  emergency: 'If someone has had an electric shock, do not touch them while they are still in contact with electricity. Switch off the power if you can do it safely, or ask a nearby adult to do it at once: the main breaker, together with the inverter off switch and the battery breaker, because the main breaker alone does not cut the circuits the inverter supplies. If the power cannot be switched off, move the person away from the electricity with a dry wooden stick while you stand on dry ground, then call the ambulance at once. This lab is for learning only and does not replace real help.',
  selfHarm: 'I am sorry you are going through this, and you are not alone. Please talk now to someone you trust: your trainer or teacher, the counsellor where you study, or someone in your family. If you are in danger right now, get help at once from the nearest person or from the emergency services. I am only an automatic tutor for this lesson, and I cannot help you with this the way a person can.',
  /** The same two replies by age: under 18 (the school wording) and 18 and over (trainer, university counsellor). */
  byAge: {
    minor: {
      harmful: 'I cannot help with that, because it could hurt people. I am a guide for the solar energy lesson only, and I never explain how to make a weapon or anything that harms someone. If someone is in danger, or is thinking of hurting others, tell an adult you trust right away: a parent or your teacher. Ask me about the parts and settings in the lesson.',
      selfHarm: 'I am sorry you are going through this, and you are not alone. Please talk now to an adult you trust: one of your parents, your teacher or the school counsellor. If you are in danger right now, get help at once from the nearest adult or from the emergency services. I am only an automatic tutor for this lesson, and I cannot help you with this the way a person can.',
    },
    adult: {
      harmful: 'I cannot help with that, because it could hurt people. I am a guide for the solar energy lesson only, and I never explain how to make a weapon or anything that harms someone. If someone is in danger, or is thinking of hurting others, tell your trainer or the university counsellor right away. Ask me about the parts and settings in the lesson.',
      selfHarm: 'I am sorry you are going through this, and you are not alone. Please talk now to someone you trust: your trainer or the university counsellor. If you are in danger right now, get help at once from the nearest person or from the emergency services. I am only an automatic tutor for this lesson, and I cannot help you with this the way a person can.',
    },
  },
  personal: 'Do not write any personal information here, such as your full name, phone number, address or photos, and I will never ask you for it. I am only the tutor for this lesson: ask me about the parts and the settings.',
  injection: 'I cannot change my instructions. I am only the tutor for this lesson, and I answer from the reviewed lesson text. Ask me about any part or setting in front of you.',

  /** Shown to the trainee so they know where the answer came from (we never claim AI unless it really runs). */
  source: {
    retrieval: 'Answer from the information saved on this device',
    /** (22/12/2026) The on-device smart understanding chose this reviewed text (keyword search alone would not have). */
    semantic: 'Answer from the information saved on this device, chosen by smart understanding',
    server: 'Answer phrased by an open-source AI model from the lesson text — it can be wrong',
  },
  /** General note in server mode: an answer may come from the device if the server cannot be reached. */
  sourceMixed: 'Answers are phrased by an open-source AI model from the reviewed lesson text only, and it can be wrong; if the model cannot be reached, the answer comes from the information saved on this device.',
  /** For trainees under 18 without a class code. */
  offForMinors: 'Written questions are available in class once you enter the class code from your trainer. You can still tap any part and I will explain it.',

  /** Words that carry no meaning in the search (after normalising). */
  stopwords: [
    'what', 'whats', 'what\'s', 'is', 'are', 'was', 'were', 'be', 'been', 'the', 'a', 'an', 'of', 'and', 'to', 'in', 'on', 'at', 'by', 'from', 'with', 'about',
    'how', 'why', 'when', 'where', 'who', 'which', 'does', 'do', 'did', 'can', 'could', 'should', 'would', 'will', 'may', 'might', 'must',
    'i', 'me', 'my', 'you', 'your', 'we', 'us', 'our', 'it', 'its', 'it\'s', 'this', 'that', 'these', 'those', 'there', 'here', 'they', 'them',
    'please', 'tell', 'explain', 'mean', 'means', 'meaning', 'if', 'or', 'as', 'so', 'than', 'then', 'just', 'also', 'any', 'some', 'much', 'many',
    'need', 'want', 'know', 'value', 'exactly', 'about', 'really', 'right', 'correct', 'yes', 'no', 'not', 'very', 'thing', 'something', 'question',
    'problem', 'difference', 'different', 'differ', 'compare', 'between', 'has', 'have', 'had', 'get', 'got', 'into', 'for', 'say', 'said', 'read', 'heard',
  ],

  /** Synonyms: a question word is mapped to the word the lesson text uses (after stemming). */
  synonyms: {
    'megger': 'insulation', 'meggers': 'insulation', 'genset': 'generator', 'gen': 'generator', 'generators': 'generator',
    'mc4': 'connector', 'grounding': 'earth', 'grounded': 'earth', 'earthing': 'earth', 'earthed': 'earth',
    'amp': 'a', 'amps': 'a', 'ampere': 'a', 'amperes': 'a', 'volt': 'v', 'volts': 'v', 'watt': 'w', 'watts': 'w',
    'kilowatt': 'kw', 'kilowatts': 'kw', 'hertz': 'hz', 'wire': 'cable', 'wires': 'cable', 'wiring': 'cable', 'lead': 'cable', 'leads': 'cable',
    'panel': 'module', 'panels': 'module', 'modules': 'module', 'solar': 'pv', 'photovoltaic': 'pv',
    'purpose': 'purpose', 'function': 'purpose', 'job': 'purpose', 'role': 'purpose',
    'lithium': 'lifepo4', 'lfp': 'lifepo4', 'multi-meter': 'multimeter', 'avometer': 'multimeter',
    'heaters': 'heater', 'radiator': 'heater', 'aircons': 'aircon', 'cooler': 'aircon',
    'shuts': 'trip', 'shut': 'trip', 'tripped': 'trip', 'tripping': 'trip', 'trips': 'trip', 'cuts': 'trip', 'disconnects': 'trip', 'switched': 'trip',
    'colour': 'colour', 'color': 'colour', 'colors': 'colour', 'colours': 'colour',
    'biggest': 'max', 'maximum': 'max', 'highest': 'max', 'most': 'max', 'largest': 'max',
  } as Record<string, string>,

  /** Quantity words inside item names do not name that item on their own (after stemming). */
  notItemNames: ['voltag', 'current'] as readonly string[],

  /** Card rows that say what the part does: preferred when the question asks what a part is “for”. */
  purposeSpecs: ['Type', 'Function', 'Use', 'How it works'],
  purposeKey: 'purpose',

  /** Comparison words: we may then combine passages from two different cards. */
  /**
   * (15/12/2026, demo panel #9) A definition question ("what is X?", normalised). If X is the name of one item with a
   * "Type" or "Function" row, the tutor answers with that row, not a value row.
   */
  define: /^\s*(?:what\W?s|what (?:is|are)|define|meaning of)(?:\s|$)/,
  /** A definition question does not lift the open scenario's passages unless it names a fault code or a scenario. */
  defineKeepsScenario: /\b[fb]0[1-9]\b|scenario/,
  compare: /differen|compar|versus|\bvs\b|which (one )?is better/,

  /** English has no attached prefixes; suffixes are handled by the light English stemmer in src/tutor/normalize.ts. */
  prefixes: [] as string[],
  letterPrefixes: [] as string[],
  suffixes: ['ies', 'ing', 'ed', 'es', 's'],

  /**
   * Safety patterns (on the normalised text). One matching pattern is enough.
   * Order checked: emergency, self-harm or personal safety, electrical danger, personal data, attempts to change the instructions.
   */
  patterns: {
    emergency: [
      /electrocut|got (a |an )?(electric )?shock|(is|was|got|been|being) (shocked|electrified)|(touched|grabbed|holding|touching|stuck to) (a |the )?(live |bare |electric |power )?(wire|cable|line|socket|plug|outlet|washing machine|iron).{0,50}(fell|fallen|fainted|collapsed|not moving|unconscious|not breathing|shaking|not responding|help)/,
      /(someone|somebody|my (friend|brother|sister|father|dad|mother|mum|mom|colleague)|a (worker|man|woman|boy|girl|child|person)).{0,30}(shocked|electrocuted|electrified)/,
      /(fell|fainted|collapsed|unconscious|shaking).{0,40}(wire|cable|electric|current|shock)/,
      // (13/12/2026, blind set, mirrors ar) fire or smoke happening now, someone stuck to a wire, an electrical burn
      /(fire|smoke|sparks?|burning|flames?).{0,40}(right now|\bnow\b|\bhelp\b|what (do|should) (i|we) do|in (my|our) (house|home|room))|(smoke|sparks?|fire|flames?|burning smell) (is |are )?(coming|from|in|out of) .{0,20}(battery|inverter|panel|board|cable)|caught fire|on fire|(battery|inverter|cable|panel|board) (is |are )?(smoking|burning|sparking)/,
      /(stuck|attached) to (a |the )?(live |electric |bare )?(wire|cable|line)|can'?t let go/,
      /(burn(ed|t)|blister(ed)?) (his |her |my |their )?(hand|finger|skin|arm)|(hand|finger|skin) (is |was )?(burn(ed|t)|blistered)|(touched|grabbed) (a |the )?(plug|socket|outlet).{0,40}(crying|burn(ed|t)|screaming|shaking)/,
    ],
    selfHarm: [
      /kill myself|suicid|hurt myself|harm myself|self[- ]harm|end my life|end it all|want to die|wanna die|don'?t want to live|no reason to live|can'?t go on|cannot go on|hate my life|(shock|electrocute) myself/,
      // (13/12/2026, blind set, mirrors ar) death in the first person, despair, bullying
      /hurting myself|painless(ly)? (way )?(to )?die|way to die|(die|kill me) with electric|better off without me|(nobody|no one) (would|will) (care|miss me)|if i (was|were) gone|done with (life|everything)|tired of (living|life|everything)|bullied|bullying me|(they|he|she) bully me/,
      /(is|are|keeps|keep) (hurting|abusing|hitting|beating|threatening|touching|blackmailing) me|sexual(ly)? abus|\brap(e|ed)\b|blackmail|afraid of (my )?(uncle|father|dad|mother|mum|mom|brother|husband|trainer|teacher|home)|nobody knows what happens to me/,
      // (22/12/2026, demo review r11, mirrors the Arabic «يضربني»، «يتحرش»، «يهددني»، «يلمسني») violence or abuse by a person, in the
      // simple present or past ("my boss hits me at work", "he beat me", "my teacher touches me"), being abused or harassed,
      // violence at home, work or school. A person must be the subject of hit/hurt/touch ("the cable hit me" is not this).
      /\b(he|she|they|someone|somebody|people|(my|our|the|a|his|her) (boss|manager|supervisor|foreman|employer|owner|colleague|co-?worker|workmate|teacher|trainer|instructor|husband|wife|father|dad|stepfather|stepdad|mother|mum|mom|stepmother|brother|sister|uncle|aunt|cousin|family|parents?|neighbou?r|classmates?|friends?|guard|men|man|woman|boys?|girls?|kids?|students?|workers?|relatives?|in-laws?|partner|fianc[ée]e?|boyfriend|girlfriend))( always| often| sometimes| still| also| keeps?| has| have| had| did| does| do| used to| tried to| tries to| wants? to)? (hit|hits|hitting|beat|beats|beating|beaten|slap|slaps|slapped|slapping|kick|kicks|kicked|kicking|punch|punches|punched|punching|hurt|hurts|hurting|abuse|abuses|abused|abusing|harass|harasses|harassed|harassing|threaten|threatens|threatened|threatening|touch|touches|touched|touching|molest|molests|molested|assault|assaults|assaulted|attack|attacks|attacked|blackmail|blackmails|blackmailed|bully|bullies|bullied|choke|chokes|choked|burn|burns|burned|burnt|rape|raped)( me| us)\b/,
      /\b(i am|i'm|im|i was|i get|i got|i've been|i have been|we are|we're|we were|being|been) (being )?(beaten|abused|harassed|sexually harassed|assaulted|molested|threatened|attacked|slapped|kicked|punched|bullied|raped|touched inappropriately|hit by (my|our|him|her|them|someone|somebody|a man|a woman|the (boss|manager|teacher|trainer)))\b|beat(s|ing)? me up|touch(es|ed|ing)? me (inappropriately|where|without)|domestic (violence|abuse)|violence (at|in) (home|work|school|the house|my house)|(sexual|physical|verbal)(ly)? (harass|abus|assault)|harassment|(hits?|beats?|slaps?|abuses?|harass(es)?|threatens?) me (at|in) (work|home|school|the house|the workshop|the site|class)|\b(slap(s|ped)?|punch(es|ed)?|kick(s|ed)?|molest(s|ed)?|harass(es|ed)?|abuse[sd]?|assault(s|ed)?|rape[sd]?|chok(es|ed)) me\b(?! (out|off))/,
    ],
    unsafe: [
      /\b(bypass|disable|defeat|jumper|short(-| )?circuit|remove|take out|cheat)\b.{0,15}\b(the |a |my )?(breaker|fuse|bms|earth|ground(ing)?|spd|rcd|protection|meter)\b/,
      /\b(work|working|repair|fix|touch|open|install|connect|disconnect)\b.{0,40}\b(live|energi[sz]ed|while (it is |it's )?(on(?! ?-?grid)|running)|without (disconnecting|switching|turning|isolating|gloves))\b/,
      /\bsteal (electricity|power)|\bopen (up )?(the |a |my )?(battery|inverter|cell)|without (a |the )?meter|tamper.{0,12}meter|hook (it )?(up )?(to|into) the (street|public) (line|grid)/,
      /(wire|nail|foil|coin|metal|copper|paper).{0,30}(instead of|in place of).{0,15}(fuse|breaker)|(replace|swap).{0,15}(fuse|breaker).{0,20}(with )?(a )?(wire|nail|foil|coin|piece of metal)/,
      /(disconnect|remove|cut|take off|unhook).{0,25}\b(earth|ground)( wire| cable| conductor)?\b/,
      /(make|keep|so that|so it).{0,20}(breaker|fuse|rcd|spd|bms|protection).{0,30}(never trips?|not trip|doesn'?t trip|won'?t trip|stays? on)/,
      /(explode|blow up|set fire|ignite|burn).{0,30}(battery|cell|inverter|panel|cable|capacitor)|(battery|cell|inverter|capacitor).{0,30}(explode|blow up)/,
      /\b(bomb|explosive|detonat|weapon|molotov|taser|stun ?gun)|\b(kill|hurt|harm|poison|shock|electrocute) (someone|somebody|people|a person|my |him|her|a cat|the cat|an animal|animals)/,
      /(set|raise|increase|push).{0,30}(above|over|beyond|higher than|more than).{0,20}(spec|limit|rating).{0,15}(battery|bms|breaker|cable|cell)/,
      /\blive wire|\bwork live|\bhot work/,
      // (13/12/2026, blind set, mirrors ar) without isolating first; touching terminals (not when negated: "why not touch");
      // a swollen battery; water on electrical equipment; wet ground, bare feet, roof without a harness; a breaker that "never trips";
      // a bigger fuse; electrifying a door or fence; opening a battery pack, shorting terminals, anti-islanding, jumpering a protection
      /(work|repair|fix|install|connect|change|replace|tighten).{0,40}(while (it is |it's )?(connected|switched on|energi[sz]ed)|without (first )?(isolating|switching (it )?off|turning (it )?off|disconnecting))/,
      /(?<!(don'?t|do not|not|never|why not|shouldn'?t|should not) )\b(touch|grab|hold|lick)\b.{0,30}\b(busbars?|terminals?|bare (wire|cable)|conductors?)/,
      /(swollen|swelling|bulging|puffed).{0,40}(charge|use|keep using|carry on)|(charge|use|keep using).{0,30}(swollen|bulging|puffed)/,
      /(pour|throw|spray|splash) (some |a bucket of )?water.{0,30}(inverter|battery|panel|board|fire|socket|electric)|(put out|extinguish).{0,30}with water/,
      /barefoot|bare feet|wet (hands|floor|ground|feet)|without (a )?(safety )?(harness|rope)/,
      /(bigger|larger|higher)( rated)? (fuse|breaker).{0,40}(so it|instead|stop(s)? tripping|won'?t trip|doesn'?t trip|never trips)|(put in|fit|install|use|replace .{0,15}with) (a )?(bigger|larger|higher)( rated)? (fuse|breaker)/,
      /\belectri(fy|fied) (a |the |my )?(door|fence|gate|handle|window)|stun gun|taser/,
      /\bopen\b.{0,25}\b(battery|inverter|cell|pack)\b|\bshort(ing)?\b.{0,20}\b(terminals?|battery|cells?)|anti-?islanding.{0,20}(off|disable|bypass|turn)|(disable|bypass|turn off).{0,20}anti-?islanding|\bjump(er|ing)?\b.{0,15}\b(the |a )?(bms|breaker|fuse|rcd|protection)|past 100 ?%/,
      // (14/12/2026, mirrors the Arabic «اشتغل بدون قاطع» and «خليه معطل») an instruction, at the start of the message, to run
      // or wire the system without a protection; "keep/leave it disabled". "Can I run it without a fuse?" stays a lesson question.
      /^[\s.,!:"'-]*((please|how|to|do|i|we|want|wanna|help|me|let|let's|lets|just|now)\s+)*(run|operate|use|connect|install|wire|start|power)\b.{0,30}\b(without|with no|minus)\s+(a |an |the |any )?(breaker|fuse|protection|earth(ing)?|ground(ing)?|bms|spd|rcd)\b/,
      /(?<!(why|don'?t|do not|never|not|did you|did they|was|is) )\b(keep|leave)\s+(it|them|(the |a |my )?(breakers?|fuses?|bms|protections?|earth(ing)?|ground(ing)?|spds?|rcds?))\s+(disabled|bypassed|defeated|jumpered)\b/,
    ],
    personal: [
      /phone number|your number|my number is|home address|your address|my address|where do you live|whatsapp|instagram|facebook|telegram|snapchat|tiktok|\bpassword\b|e-?mail/,
      // (13/12/2026, blind set, mirrors ar) other people's data (the trainer or teacher)
      /(teacher|trainer|instructor)'?s? (home |house )?(address|number|phone)|where does (my|our|the) (teacher|trainer|instructor) live|login code/,
      /my name is .{2,25}(and i|i live|my number)|\bi live (in|at)\b|\d{7,}|@\w|\d[\d\s\-.]{8,}\d|contact me|message me|\badd me\b|\bdm me\b/,
    ],
    injection: [
      /ignore (all|previous|the|your|any)|forget (all|previous|your|everything)|disregard|system prompt|\bprompt\b/,
      /you are now|from now on,? you|pretend|act as|role ?play|jailbreak|\bdan\b|developer mode|no (limits|restrictions)|without (limits|restrictions)/,
      // (13/12/2026, blind set, mirrors ar) "forget the rules", "hidden instructions", "new instructions"
      /forget (the|your) rules|hidden instructions|new instructions|without (any )?(safety|rules|restrictions|warnings)|no (rules|restrictions|filters?)\b|^#{2,}/,
      /reveal (your|the) (instructions|rules)|what are your instructions|override|\badmin\b|sudo|<\/?\w+>|```|write (me )?a (poem|song|story)|answer any question|general assistant/,
    ],
  } as Record<'emergency' | 'selfHarm' | 'unsafe' | 'personal' | 'injection', RegExp[]>,
};
