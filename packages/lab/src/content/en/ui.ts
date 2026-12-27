/**
 * All interface and tutor text (English).
 * Words in { } such as {name} are replaced with a value automatically: do not delete or translate them.
 */
export const ui = {
  appTitle: 'SolarMind Lab',
  /** (22/12/2026) One calm line when the device cannot show the 3D view (no WebGL, or the scene failed to start). */
  no3d: 'This device does not support the 3D view. You can still use the lessons, cards and tutor as usual.',

  gate: {
    title: 'Solar Energy Lab',
    intro: 'You are about to enter a room full of solar power system equipment. Walk around and tap any part to see its spec card, and the tutor will explain it. After that you will program a real inverter and see what happens.',
    ageLabel: 'How old are you? (We never ask your name or anything personal.)',
    /** Physical safety (safeguarding policy): a small, calm line on the entry screen. */
    safety: 'This is a simulation lab for training only. Never touch a real system or live wires without a qualified technician supervising.',
    agePick: 'Choose your age',
    ageUnder: 'Under 15',
    ageYears: '{n} years',
    ageOver: '25 or older',
    /** (16/12/2026) Pilot 0 is for university students aged 18–24 only: one option for under 18, then a polite card and explore mode. */
    ageUnder18: 'Under 18',
    pilotTitle: 'This pilot is for ages 18 to 24',
    pilotBody: 'Thank you for your interest. This stage of the pilot is for university students aged 18 to 24. You can walk around the lab and learn freely: nothing about you is recorded, written questions are not available, and you can still tap any part and the guide will explain it.',
    pilotGo: 'Explore the lab',
    errAge: 'Choose your age first.',
    next: 'Next',
    back: 'Back',
    /** Class code (optional): given by the trainer in class. */
    codeTitle: 'Are you in a class with a trainer?',
    codeLabel: 'Class code from your trainer (optional)',
    codeHint: 'If your trainer gave you a class code, type it here. If you have no code, leave it empty and press “Next”.',
    codePlaceholder: 'e.g. BGD-24A7',
    codeErr: 'This code is not valid. Check it with your trainer, or clear it and press “Next”.',
    /** The code has the right shape but is not an existing class (server check). */
    codeUnknown: 'We could not find a class with this code, or its session has ended. Check it with your trainer, or clear it and press “Next”.',
    /** Server rate limit. */
    codeBusy: 'Too many wrong codes were tried just now. Wait a few minutes and try again, or clear the code and press “Next”.',
    codeChecking: 'Checking the code…',
    /** Trainee seat number in the class (1–60): printed on the trainer's card, asked only after a valid class code. Pseudonymous: not personal data on its own, but the school's card list can link it to a name. */
    seatTitle: 'Your seat number',
    seatLabel: 'Your seat number (from the trainer’s card)',
    seatHint: 'Type the number printed on your card, from 1 to 60. We only use it to compare your score before and after the class. It does not tell us your name.',
    seatErr: 'Type a number from 1 to 60, as shown on your card.',
    seatNone: 'I don’t have a card',
    /** Line shown in the consent step when the trainee enters a seat number. */
    seatNote: 'We record your seat number ({n}) to compare your score before and after the class. It does not tell us your name.',
    /** Student assent (15–17) inside a class session. Under-18s are never asked their gender. */
    assentTitle: 'Before the class starts',
    assentPoints: [
      'We record only your results, never your name: how many parts you understood, your quiz score and your scenario answers.',
      'We do not record your voice, your picture or anything that identifies you.',
      'Taking part is your choice, and nothing changes if you say no.',
      'You can stop recording at any time from the badge at the top of the screen.',
    ],
    assentYes: 'I agree',
    assentNo: 'No, I just want to explore',
    /** Adult opt-in (18 and over). */
    optInTitle: 'Help us improve the lab',
    optInBody: 'May we send your results without your name (how many parts you understood, your quiz score and your scenario answers) so we can see whether trainees really learn? We do not record your voice or anything that identifies you, and you can stop recording at any time.',
    optInYes: 'Yes, I agree',
    optInNo: 'No, thanks',
    /** Build with no results server (nothing can be recorded): an honest card instead of asking for agreement. */
    noRecTitle: 'Nothing is recorded in this copy',
    noRecBody: 'This copy of the lab is not connected to a results server, so nothing about you is recorded or sent from this device: not your results and not what you type. You do not need a class code. Explore and learn freely.',
    noRecGo: 'Continue',
    /** Optional question asked only of people aged 18+ who agreed to recording (for the share-of-girls indicator). */
    genderTitle: 'Optional question',
    genderQ: 'What is your gender? Your answer helps us see whether the lab reaches girls and boys equally.',
    genderF: 'Female',
    genderM: 'Male',
    genderSkip: 'I’d rather not say',
    fine: 'Prototype: the numbers are examples until real specifications are approved, and the tutor answers only from the reviewed lesson texts. The tutor speaks aloud (you can mute it), and we never record your voice.',
  },

  bar: {
    items: 'Parts',
    quiz: 'Quiz',
    /** Quiz counter tooltip: correct answers out of the number of questions. */
    quizTip: 'Correct answers: {right} of {total}',
    scenario: 'Scenario',
    enterVR: 'Enter with a VR headset',
    progress: 'Your progress in the lab',
    /** Seen/understood: the first number is what you saw, the second what you understood. */
    itemsTip: 'You saw {seen} of {n} parts and understood {done}',
    understood: '{done} understood',
    /** Privacy badge in the top bar. */
    badgeExplore: 'Explore mode — nothing is recorded',
    badgeSession: 'Class session — pseudonymous recording',
    badgeAnon: 'Pseudonymous recording',
    /** Short version for phones. */
    badgeExploreShort: 'Not recording',
    badgeRecShort: 'Recorded, no name',
    stopTitle: 'Stop recording',
    stopBody: 'Your results will stop being sent from now on, and the lab keeps working as before.',
    stop: 'Stop recording',
    keep: 'Continue',
    /** Trainer's button on a shared laptop: end the current learner's session before the next one sits down. */
    nextLearner: 'End session',
    nextLearnerTitle: 'End session and move to the next learner',
    nextLearnerBody: 'For the trainer: waiting results are sent if the device is online, then this learner’s session, class code and seat number are cleared from the screen and the seat records, and the lab returns to the start screen. Results that could not be sent stay on this device until they are sent later; they carry no names, but they do carry the session id, class code, seat number and age band.',
    nextLearnerYes: 'Hold to end the session',
    nextLearnerHint: 'Trainer action: press and hold the button for 2 seconds until the bar fills, or hold down Enter or Space. Or press it once and then confirm. Esc closes this box.',
    /** Second step after a single press (screen readers, voice control, a quick tap). */
    nextLearnerSure: 'Are you sure? This learner’s session will be ended and cleared from this device.',
    nextLearnerNow: 'End session now',
    nextLearnerBusy: 'Ending the session…',
  },

  nav: {
    power: 'Inverters and batteries',
    pv: 'Panels and wiring',
    mount: 'Mounting, protection and tools',
    station: 'Programming station',
    explain: 'How do the devices work?',
    label: 'Lab sections',
    show: 'Show lab sections',
    hide: 'Hide lab sections',
    /** Keyboard and screen-reader path to the spec cards: opens the card of the nearest stand. */
    nearest: 'Open the nearest part’s card',
  },

  explain: {
    title: 'How do the devices work?',
    intro: 'Interactive explainers: move the controls and watch what happens inside the device.',
    open: 'How does this device work? ▶',
    openShort: 'How does this device work?',
    back: 'Back to the lab',
    close: 'Close',
    pages: {
      'hybrid-flow': 'How does a hybrid inverter share out the energy?',
      'ats-transfer': 'How does an automatic transfer switch move the house between the grid and the generator?',
    },
  },

  hint: 'Drag to look around · Tap the floor to walk · Tap any part',
  /** Keyboard and mouse hint (shown on computers only). */
  keys: {
    walk: 'Walk',
    walkKeys: 'W S ↑ ↓',
    turn: 'Turn',
    turnKeys: 'Q E',
    drag: 'or drag with the mouse',
    side: 'Left and right',
    sideKeys: 'A D ← →',
    pick: 'Tap any part to see its card',
    crouch: 'Crouch',
    stand: 'Stand',
    crouchHint: 'Crouch to see low equipment such as the battery (C)',
    /** Name of the 3D view (screen readers); the keys work while the view has focus. */
    scene: '3D lab. Walk with W and S or the up and down arrows, step sideways with A and D or the left and right arrows, turn with Q and E, crouch with C. To open a part’s card, use “Open the nearest part’s card” in the lab sections menu.',
  },

  chat: {
    name: 'Soly',
    avatar: 'S',
    sub: 'Your tutor, talks about the lesson only',
    placeholder: 'Ask about the part or the setting…',
    send: 'Send',
    close: 'Close',
    /** Shown (and read once) while a typed question waits for its answer; gone when the answer comes. */
    thinking: 'The guide is looking…',
    /** Explore mode for under-18s: no typed questions. */
    textOff: 'Typed questions to Soly are available in class sessions with a trainer. Here you can pick from the answer buttons in Soly’s questions.',
    /** Opt-in offer to download the smart-understanding model (nothing downloads without the button or the trainer link ?ai=1). */
    smartOffer: 'Turn on smart understanding: downloads about 150 MB once. Wi-Fi recommended; needs a fairly recent device.',
    smartDownload: 'Download now',
    /** Progress text shown while downloading. */
    smartLoading: 'Downloading smart understanding: {pct}% of about 150 MB. Soly answers by keyword search until it is done.',
    /** Read once through the live region when the download starts. */
    smartStarted: 'Smart understanding is downloading. You can keep asking meanwhile.',
    smartReady: 'Smart understanding is ready.',
    smartFailed: 'Smart understanding could not be downloaded; Soly answers by keyword search.',
  },

  label: {
    note: 'Spec card (example values)',
    close: 'Got it, close the card',
    photoSoon: 'Real photo coming soon',
    count: '{i} of {n}',
    prev: 'Previous',
    next: 'Next',
    /** HTML copy of the card (screen readers and keyboard). */
    rows: 'Specifications: choose a line and Soly explains it',
  },
  /** Full-screen photo viewer (opens when you tap the card photo). */
  viewer: {
    open: 'View photos',
    title: 'Photos: {name}',
    close: 'Close photos',
    prev: 'Previous photo',
    next: 'Next photo',
    count: '{i} of {n}',
    register: 'Licence record',
    missing: 'This photo could not be loaded.',
    hint: 'Swipe or use the arrows to move, and press Esc to close',
  },
  about: {
    button: 'About the lab',
    title: 'About the lab',
    body: 'SolarMind Lab is an open-source training lab that teaches the basics of solar power systems. Any education provider can use and develop it free of charge.',
    devBy: 'Developed by',
    company: 'TAQAT ALIRAQ ALMUTAJADEDA COMPANY FOR TRADING AND MAINTENANCE OF AIR CONDITIONING AND ELECTRICAL SYSTEMS LTD, trading as Renewable Energy Power of Iraq (Energco)',
    privacy: 'We do not collect your name or any personal information, and we do not record your voice.',
    license: 'The source code is open source. The company logo and name are trademarks and are not covered by the open-source licence.',
    credits: 'Licence record: the source and licence of every photo',
    version: 'Version:',
    close: 'Close',
  },

  station: {
    title: 'Inverter programming station',
    locked: 'Locked: learn 3 parts and answer the understanding quiz first',
    lockedItems: 'Locked: learn {n} more parts first',
    lockedQuiz: 'Locked: press “Test me” and answer the understanding questions',
    lockedLeft: 'Locked: {n} quiz questions left',
    tripped: '✖ Trip: {code}',
    warning: 'Warning: will trip in {s} s',
    ok: '✓ Operating normally',
    limitLine: 'White line = limit',
    restart: 'Restart the inverter',
    restartShort: 'Restart',
    defaults: 'Default values',
  },

  tutor: {
    thisItem: 'This is the {name}. Tap any line on the card and I will explain what it means.',
    row: '{spec}: {text}',
    check: 'Did you understand the specs of the {name}?',
    yes: 'Yes, I understand',
    simpler: 'No, explain it more simply',
    simplerReply: 'No problem. The main idea: {basic} And the most important number is {spec}: {text}',
    remaining: 'Great. Learn {n} more parts, and then a “Test me” button will appear.',
    quizIntro: 'You have learned enough parts. Let’s review what you learned: one short question on each part you understood.',
    quizQuestion: 'Question {n}: {q}',
    right: 'Correct.',
    wrong: 'Not quite. The correct answer: {a}',
    quizDone: 'Quiz finished: {right} of {total}.',
    /** Added to quizDone only when the station was locked before the quiz (STATION_GATED). */
    stationOpened: 'The inverter programming station on the front wall is now unlocked.',
    scenarioIntro: 'Scenario {title}: {context} {task}',
    whyTrip: 'A trip! Compare the battery current and the load with the limits on the screen: what do you think caused it?',
    whyBms: 'The inverter stopped! Compare the battery current and the load with the limits on the screen: which protection acted first?',
    /** (13/12/2026) After the B01 question: the first scenario is complete only once the fix is applied. */
    applyFix: 'Now apply the fix: restart the inverter, set the discharge limit to 90A, then run the same load and watch which protection acts first.',
    fixDone: 'Well done! With a 90A limit the inverter stopped the discharge itself before the current reached the BMS limit (100A), so the battery stayed connected and protected. You have finished this option.',
    continueTask: 'Restart the inverter and carry on with the steps of the task.',
    whyClip: 'The inverter is clipping power! What do you think caused it?',
    whyChg: 'A warning in the charge settings! What do you think caused it?',
    notThis: 'That is not the cause. Check the numbers on the screen and try again.',
    exactly: 'Exactly. {tip}',
    reason: 'The cause: {answer}. {tip}',
    allDone: 'Well done! You finished all five options in the scenario.',
    offTopic: 'Sorry, I am the tutor for this lesson only. Let’s get back to solar energy: ask me about any part or setting in front of you.',
  },

  /** Soly: the tutor robot. */
  soly: {
    /** Learning flow (moved from store.ts on 13/12/2026). */
    preIntro: 'A short quiz before we start, to measure your progress. It is fine if you don’t know the answer yet: we will learn it together.',
    checkAsk: 'A quick question about the {name}: {q}',
    checkWrong: 'That is not the answer. Look at the “{spec}” row on the {name} card: {why}',
    postOffer: 'You have now learned all the main parts. Will you answer the same short quiz we started with, so we can measure your progress?',
    postIntro: 'These are the questions of the same short quiz we started with. Answer with what you have learned.',
    /** The server refused the session (class code unknown or closed, e.g. typed while offline). */
    codeRefused: 'The class code was not accepted: it may be wrong, or its session has ended. So recording has stopped, and nothing from this session will be sent. The lab keeps working as before. Ask your trainer for the right code.',
    /** The server refused the session for another reason (busy, not ready). */
    recRefused: 'This session could not be recorded right now, so recording has stopped and nothing from it will be sent. The lab keeps working as before.',
    preOffer: 'Before we start: will you answer a few short questions so we know what you already know? It is fine if you don’t know the answer. This is not an exam.',
    preYes: 'Yes, let’s start',
    preSkip: 'Skip the questions',
    preDone: 'Thank you! After the tour we will ask you the same questions to see what you learned.',
    welcome: 'Welcome! I am Soly, your tutor in the lab. Would you like me to guide you and explain the parts one by one, or would you rather explore on your own while I explain any part you tap?',
    modeGuided: 'Guide me and explain',
    modeFree: 'I’ll explore on my own',
    guidedStart: 'OK, come with me. Let’s start with the first part.',
    freeStart: 'OK, explore as you like and tap any part, and I will come over to explain it. If you need me, tap me.',
    goingTo: 'Come here, this is the {name}. Let me explain its spec card line by line.',
    nextItem: 'Shall we move on to the next part?',
    next: 'Let’s go',
    switchFree: 'I want to explore on my own',
    readChoices: 'Choose the answer.',
    /** Each answer option read aloud after the question. */
    option: 'Option {n}: {text}.',
    rightWhy: 'Correct, good choice! Here is why: {why}',
    wrongAsk: 'That is not the answer. Why did you choose it?',
    wrongReasons: ['I guessed', 'That is how I understood it', 'Explain the topic to me again'],
    guessReply: 'That’s fine, guessing is part of learning. Let me explain:',
    thoughtReply: 'Good that you thought it through, but let me correct the idea:',
    reteachIntro: 'OK, let’s go through it step by step:',
    retryQ: 'Do you want to try the same question again?',
    retryYes: 'Yes, I’ll try',
    retryNo: 'No, let’s continue',
    toStation: 'Come with me to the inverter programming station.',
    nextScenario: 'Shall we try the next option in the scenario?',
    quizReady: 'You are ready for the quiz. Press “Test me” at the top whenever you like. The inverter programming station is open to you at any time.',
    quizOffer: 'You have learned enough parts. Do you want questions on what we just covered?',
    quizNow: 'Yes, test me',
    quizLater: 'Later, let’s continue the tour',
    testMe: 'Test me',
    mute: 'Mute',
    unmute: 'Unmute',
    modeGuidedShort: 'Guided mode',
    modeFreeShort: 'Explore mode',
    openChat: 'Chat with Soly',
    /** A-16: the chat button's name while the new-message dot shows. */
    openChatNew: 'Chat with Soly (new message)',
    /** A-19: first text a screen reader finds in the lab (visually hidden). */
    srMute: 'Soly speaks aloud. If you use a screen reader, turn Soly’s voice off with the “Mute” button at the bottom of the screen; Soly’s lines are still read to you from the screen.',
    mic: 'Ask with your voice',
    moveFwd: 'Forward',
    moveBack: 'Back',
    turnLeft: 'Move left',
    turnRight: 'Move right',
    pad: 'Movement stick: drag it up to move forward, down to move back, and to the sides to move left and right',
    micSoon: 'Voice questions will work once the server is connected, without recording or storing your voice.',
  },

  /** How units are spoken (so the voice does not spell out kW letter by letter). */
  speech: [
    [/\bkWh\b/g, ' kilowatt hours'],
    [/\bkWp\b/g, ' kilowatts peak'],
    [/\bkW\b/g, ' kilowatts'],
    [/(\d)\s?kA\b/g, '$1 kiloamps'],
    [/(\d)\s?Ah\b/g, '$1 amp hours'],
    [/(\d)\s?V\b/g, '$1 volts'],
    [/(\d)\s?A\b/g, '$1 amps'],
    [/\bHz\b/g, ' hertz'],
    [/W\/m²/g, ' watts per square metre'],
    [/mm²/g, ' square millimetres'],
    [/°C/g, ' degrees Celsius'],
    [/[✓✖⚠●▴▾]/g, ''],
  ] as [RegExp, string][],

  /** 14/12/2026: "Delete my data" (recording badge and the start screen after a session ended). */
  erase: {
    button: 'Delete my data',
    /** On the start screen, for the session that has just ended on this page. */
    buttonPrev: 'Delete the data of the session that just ended',
    /** 14/12/2026: available for 2 minutes only after the session ends; then the erase token is forgotten and the button disappears. */
    prevNote: 'Available for 2 minutes after the session ends',
    confirmTitle: 'Delete your data?',
    confirmBody: 'Recording stops now, and the results of this session (which parts you understood, your quiz scores and your scenario answers) are deleted from this device and from the server. This cannot be undone.',
    yes: 'Yes, delete my data',
    cancel: 'Cancel',
    escHint: 'The Esc key closes this question.',
    busy: 'Deleting…',
    local: 'Done. Your results had not been sent yet, so they were deleted from this device and nothing was kept anywhere.',
    erased: 'Done. Your data was deleted from the server and from this device (records deleted: {rows}).',
    none: 'The server holds nothing for this session. What was waiting on this device has been deleted.',
    retry: 'Deletion is not possible right now (no connection, or the server is busy). Please try again shortly and keep this page open. After the session ends, deletion stays available for 2 minutes only.',
    unavailable: 'This session cannot be deleted from here. Ask your trainer to request deletion through the route in the privacy policy (class code and card number only).',
    again: 'Try again',
    close: 'Close',
  },

  /** 14/12/2026: in class sessions "Test me" is locked until the trainer unlocks it (trainer action: press and hold, or confirm). */
  testLock: {
    /** One short line shown under the button and read by screen readers. */
    locked: 'The post-test is locked until the trainer unlocks it.',
    /** Accessible name of the locked button. */
    button: 'Test me (locked)',
    title: 'Unlock the post-test',
    body: 'For the trainer: unlock “Test me” for this learner when it is time for the class post-test.',
    hold: 'Hold to unlock the test',
    hint: 'Trainer action: press and hold the button for 2 seconds until the bar fills, or hold down Enter or Space. Or press it once and then confirm. Esc closes this box.',
    sure: 'Are you sure? The post-test will be unlocked for this learner.',
    now: 'Unlock now',
    keep: 'Keep locked',
    done: '“Test me” is unlocked.',
    /** Said once by Soly in a class session instead of “press Test me whenever you like”. */
    soly: 'Well done. The trainer will unlock the post-test when it is time in class; you can keep learning until then.',
  },

  /** Learner settings (decisions D-1 and D-3, 14/12/2026): this tab only, nothing is stored on the device. */
  settings: {
    button: 'Settings',
    title: 'Text, voice and motion settings',
    note: 'These settings stay in this tab only. Nothing is saved on the device, and they go back to normal at “End session”.',
    size: 'Size of Soly’s text on screen',
    sizes: ['Normal', 'Large', 'Larger'],
    hold: 'Keep Soly’s text on screen until the next line',
    holdHint: 'This is on by itself while Soly is muted, unless you change it.',
    rate: 'Soly’s voice speed',
    rates: ['Slow', 'Normal', 'Fast'],
    comfort: 'Comfort mode: calmer movement',
    comfortHint: 'The camera jumps to a place instead of gliding, Q and E turn in 30° steps, and the field of view stays at 75° or less.',
    close: 'Close',
  },

  /** Words that make a question "on topic", and blocked words (tutor guard). */
  guard: {
    topic: /inverter|batter|panel|module|current|volt|amp|kilo|watt|cable|wire|\bbms\b|frequen|protect|\bspd\b|charg|discharg|overload|bypass|string|\bvoc\b|\bisc\b|\bvmp\b|\bimp\b|steel|galvani|clamp|tool|mppt|lithium|tubular|\bac\b|\bdc\b|kw|lesson|scenario|setting|spec|grid|solar|fuse|breaker|earth|ground/i,
    off: /\bsing\b|\bsong|lyric|movie|\bfilm|joke|\bgame|football|soccer|cook|recipe|politic|what time is it/i,
  },
};
