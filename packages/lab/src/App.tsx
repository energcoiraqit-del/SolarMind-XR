import type React from 'react';
import { lazy, Suspense, useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from 'react';
import { tutorSourceNote } from './tutor';
import { chooseSmart, getSmart, onSmart, smartPercent, warmSemantic, type SmartState } from './tutor/index';
import { clickStep, createHold, popKey } from './ui/holdConfirm';
import { announcement, nearestItem, trapTab, watchReducedMotion } from './ui/a11y';
import { CardMirror, focusCardNext } from './ui/CardMirror';
import { useTopInset } from './ui/topInset';
import { C, LANGS, fill, switchLang } from './content';
import { MAX_LEARNER_NO, TELEMETRY_MODE, checkCohort, validCohortCode, validLearnerNo } from './telemetry';
import { ITEMS, MIN_ITEMS, SECTIONS } from './data/items';
import { SCENARIOS } from './data/scenarios';
import { EXPLAINER_FOR_ITEM, type ExplainerId } from './data/explainers';
import { useItemPhoto } from './scene/cardPhoto';
import { photoList } from './content';
import { crouchSubs, pad, standAt, toggleCrouch } from './scene/padState';
import { ARROW } from './ui/arrows';
import { Icon } from './ui/Icon';
import { EraseMyData } from './ui/EraseMyData';
import { TestMe } from './ui/TestMe';
import { SettingsButton, useCaptionView } from './ui/SettingsPanel';
import { EXPLORE_ONLY_AGE, afterAge, ageOptions } from './ui/ageOptions';
import { SceneBoundary } from './ui/SceneBoundary';
import { No3dNotice, hasWebGL } from './ui/No3dNotice';
import { endLearnerSession, ask, choose, closeStationPanel, getState, openViewer, enterLab, selectItem, freeTextAllowed, isStationOpen, stopRecording, quizReady, quizScore, pickScenario, resetDefaults, resetInverter, setChatOpen, setMode, setValue, toggleMute, useLab, walkToZone } from './store';

/*
 * Code splitting (14/12/2026, tech review): the 3D scene (three.js, react-three-fiber, drei, WebXR) and the
 * rarely used panels load as separate chunks, so the start screen appears quickly. Behaviour is unchanged;
 * the service worker (public/sw.js template in vite.config.ts) precaches every chunk for offline use.
 */
const LabScene = lazy(() => import('./scene/LabScene'));
const About = lazy(() => import('./ui/About'));
const Explain = lazy(() => import('./ui/Explain'));
const PhotoViewer = lazy(() => import('./ui/PhotoViewer'));
/** Enter VR through the XR store that lives in the 3D chunk (already loaded: the scene is on screen). */
const enterVR = () => { void import('./scene/xrStore').then((m) => m.xr.enterVR()); };

const T = C.ui;

/** Language switch (عربي / English): saves the choice and reloads the page in that language. */
function LangSwitch({ compact = false }: { compact?: boolean }) {
  if (compact) {
    const other = LANGS.find((l) => l.code !== C.lang)!;
    return (
      <button type="button" className="more lang" lang={other.code} onClick={() => switchLang(other.code)}>
        <Icon k="lang" />{other.label}
      </button>
    );
  }
  return (
    <div className="lang-switch" role="group" aria-label="Language / اللغة">
      {LANGS.map((l) => (
        <button key={l.code} type="button" lang={l.code} aria-pressed={l.code === C.lang} className={l.code === C.lang ? 'on' : ''}
          onClick={() => { if (l.code !== C.lang) switchLang(l.code); }}>{l.label}</button>
      ))}
    </div>
  );
}

type GateStep = 'age' | 'code' | 'seat' | 'assent' | 'optin' | 'gender' | 'norec' | 'pilot';
/** The age list: Pilot 0 (18–24) by default; the school-phase list with VITE_SCHOOL_PHASE=1 (ui/ageOptions.ts). */
const AGE_OPTIONS = ageOptions();
/** Seat number on the trainer's card: a whole number 1–60 (pseudonymous: not personal data on its own, but the school's card list can link it to a name). */
const seatNo = (t: string): number | null => { const v = t.trim() ? Number(t) : NaN; return validLearnerNo(v) ? v : null; };

/**
 * Entry (12/12/2026, UNICEF panel advice and user decisions):
 * age (neutral list) → under 15: straight into explore mode (nothing recorded, no free text, no further questions);
 * 15+: optional class code from the trainer → with a valid code: seat number from the trainer's card (1–60, optional) →
 * 15–17 with a code: assent (أوافق / explore only), never asked their gender; 15–17 without a code: explore mode;
 * 18+: opt-in to anonymous stats → optional gender question only when recording.
 * No self-ticked guardian boxes: guardian consent is on paper, kept by the school.
 * 15/12/2026 (demo panel r9): a build with no results backend (TELEMETRY_MODE 'off') cannot record anything, so 15+
 * are not asked for a class code, assent or agreement; one honest card says nothing is recorded, then explore mode.
 * Under-15 behaviour is unchanged.
 * 16/12/2026 (Pilot 0 = university students 18–24): the default build offers «أقل من 18», 18…24 and «25 أو أكثر».
 * Under 18 → a polite card (this pilot is for 18–24) → explore mode by the under-15 path (nothing recorded, no free
 * text). The school-phase list and flow above return with VITE_SCHOOL_PHASE=1 (ui/ageOptions.ts).
 */
function AgeGate({ onAbout }: { onAbout: () => void }) {
  const G = T.gate;
  const [step, setStep] = useState<GateStep>('age');
  const [age, setAge] = useState('');
  const [code, setCode] = useState('');
  const [seat, setSeat] = useState('');
  const [learnerNo, setLearnerNo] = useState<number | null>(null);
  const [err, setErr] = useState('');
  const [checking, setChecking] = useState(false);
  const n = Number(age);
  const minor = n >= 15 && n < 18;
  const cohort = () => (code.trim() ? code.trim().toUpperCase() : null);
  const explore = () => enterLab(n);
  const record = (gender: 'f' | 'm' | null) => {
    const c = cohort();
    // Built first, then passed: the learner number goes with a valid class code only.
    const choice = { cohort: c, record: true, gender: minor ? null : gender, learnerNo: c ? learnerNo : null };
    enterLab(n, choice);
  };
  const goAge = (e: FormEvent) => {
    e.preventDefault();
    if (!age) return setErr(G.errAge);
    setErr('');
    const next = afterAge(n, undefined, TELEMETRY_MODE === 'off');
    if (next === 'explore') return explore();
    setStep(next === 'pilotNote' ? 'pilot' : next);
  };
  const afterCode = () => setStep(minor ? 'assent' : 'optin');
  const goCode = async (e: FormEvent) => {
    e.preventDefault();
    if (checking) return;
    const c = cohort();
    if (c && !validCohortCode(c)) return setErr(G.codeErr);
    setErr('');
    if (c) {
      // Ask the database whether the class exists (only when recording is configured). Offline: go on; the
      // server decides later and, if it refuses, recording stops and the trainee is told inside the lab.
      if (TELEMETRY_MODE !== 'off') {
        setChecking(true);
        const r = await checkCohort(c).catch(() => 'unknown' as const);
        setChecking(false);
        if (r === 'invalid') return setErr(G.codeUnknown);
        if (r === 'busy') return setErr(G.codeBusy);
      }
      setStep('seat');
      return;
    }
    setLearnerNo(null);
    if (minor) explore(); else setStep('optin');
  };
  const goSeat = (e: FormEvent) => {
    e.preventDefault();
    const s = seatNo(seat);
    if (s === null) return setErr(G.seatErr);
    setErr('');
    setLearnerNo(s);
    afterCode();
  };
  const noSeat = () => { setErr(''); setSeat(''); setLearnerNo(null); afterCode(); };
  const back = () => { setErr(''); setStep('age'); };
  const seatLine = learnerNo !== null && cohort() ? fill(G.seatNote, { n: learnerNo }) : null;
  return (
    <div className="gate">
      {step === 'age' && (
        <form className="gate-card" onSubmit={goAge}>
          <h1>{G.title}</h1>
          <p>{G.intro}</p>
          <p className="safety" role="note">{G.safety}</p>
          <label htmlFor="age">{G.ageLabel}</label>
          <select id="age" value={age} aria-invalid={!!err} aria-describedby={err ? 'gate-err' : undefined} onChange={(e) => { setAge(e.target.value); setErr(''); }}>
            <option value="" disabled>{G.agePick}</option>
            {AGE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label === 'under15' ? G.ageUnder : o.label === 'under18' ? G.ageUnder18 : o.label === 'over' ? G.ageOver : fill(G.ageYears, { n: o.value })}
              </option>
            ))}
          </select>
          {err && <p className="err" id="gate-err" role="alert">{err}</p>}
          <button className="btn" type="submit">{G.next}</button>
          <p className="fine">{G.fine}</p>
          <button type="button" className="linkish" onClick={onAbout}>{T.about.button}</button>
          <LangSwitch />
          <EraseMyData where="gate" />
        </form>
      )}
      {step === 'code' && (
        <form className="gate-card" onSubmit={(e) => void goCode(e)} aria-busy={checking}>
          <h1>{G.codeTitle}</h1>
          <p>{G.codeHint}</p>
          <label htmlFor="cohort">{G.codeLabel}</label>
          <input id="cohort" className="code" dir="ltr" autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={16}
            value={code} onChange={(e) => { setCode(e.target.value); setErr(''); }} placeholder={G.codePlaceholder}
            aria-invalid={!!err} aria-describedby={err ? 'gate-err' : undefined} />
          {err && <p className="err" id="gate-err" role="alert">{err}</p>}
          {checking && <p className="fine" role="status">{G.codeChecking}</p>}
          <div className="gate-row">
            <button className="btn ghost" type="button" onClick={back}>{G.back}</button>
            <button className="btn" type="submit" disabled={checking}>{G.next}</button>
          </div>
        </form>
      )}
      {step === 'seat' && (
        <form className="gate-card" onSubmit={goSeat} noValidate>
          <h1>{G.seatTitle}</h1>
          <p>{G.seatHint}</p>
          <label htmlFor="seat">{G.seatLabel}</label>
          <input id="seat" type="number" inputMode="numeric" dir="ltr" min={1} max={MAX_LEARNER_NO} step={1} autoComplete="off" autoFocus
            value={seat} onChange={(e) => { setSeat(e.target.value); setErr(''); }}
            aria-invalid={!!err} aria-describedby={err ? 'gate-err' : undefined} />
          {err && <p className="err" id="gate-err" role="alert">{err}</p>}
          <div className="gate-row">
            <button className="btn ghost" type="button" onClick={noSeat}>{G.seatNone}</button>
            <button className="btn" type="submit">{G.next}</button>
          </div>
        </form>
      )}
      {step === 'assent' && (
        <div className="gate-card">
          <h1>{G.assentTitle}</h1>
          <ul className="assent">{G.assentPoints.map((t) => <li key={t}>{t}</li>)}{seatLine && <li>{seatLine}</li>}</ul>
          <div className="gate-row">
            <button className="btn ghost" type="button" onClick={explore}>{G.assentNo}</button>
            <button className="btn" type="button" onClick={() => record(null)} autoFocus>{G.assentYes}</button>
          </div>
        </div>
      )}
      {step === 'optin' && (
        <div className="gate-card">
          <h1>{G.optInTitle}</h1>
          <p>{G.optInBody}</p>
          {seatLine && <p>{seatLine}</p>}
          <div className="gate-row">
            <button className="btn ghost" type="button" onClick={explore}>{G.optInNo}</button>
            <button className="btn" type="button" onClick={() => setStep('gender')} autoFocus>{G.optInYes}</button>
          </div>
        </div>
      )}
      {step === 'norec' && (
        <div className="gate-card">
          <h1>{G.noRecTitle}</h1>
          <p>{G.noRecBody}</p>
          <div className="gate-row">
            <button className="btn ghost" type="button" onClick={back}>{G.back}</button>
            <button className="btn" type="button" onClick={explore} autoFocus>{G.noRecGo}</button>
          </div>
        </div>
      )}
      {step === 'pilot' && (
        <div className="gate-card">
          <h1>{G.pilotTitle}</h1>
          <p>{G.pilotBody}</p>
          <div className="gate-row">
            <button className="btn ghost" type="button" onClick={back}>{G.back}</button>
            <button className="btn" type="button" onClick={() => enterLab(EXPLORE_ONLY_AGE)} autoFocus>{G.pilotGo}</button>
          </div>
        </div>
      )}
      {step === 'gender' && (
        <div className="gate-card">
          <h1>{G.genderTitle}</h1>
          <p>{G.genderQ}</p>
          <div className="gate-row three">
            <button className="btn ghost" type="button" onClick={() => record('f')}>{G.genderF}</button>
            <button className="btn ghost" type="button" onClick={() => record('m')}>{G.genderM}</button>
            <button className="btn ghost" type="button" onClick={() => record(null)}>{G.genderSkip}</button>
          </div>
        </div>
      )}
    </div>
  );
}

/** Small privacy badge in the top bar: explore mode or pseudonymous recording (no name; tap to stop recording). */
function RecBadge() {
  const recording = useLab((s) => s.recording);
  const cohort = useLab((s) => s.cohort);
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLSpanElement>(null);
  const B = T.bar;
  const shut = () => { setOpen(false); btn.current?.focus(); };
  useEffect(() => {
    if (!open) return;
    pop.current?.querySelector<HTMLElement>('button')?.focus();
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setOpen(false); btn.current?.focus(); } };
    window.addEventListener('keydown', k, true);
    return () => window.removeEventListener('keydown', k, true);
  }, [open]);
  if (!recording) return <span className="rec-badge" title={B.badgeExplore}><span className="lg">{B.badgeExplore}</span><span className="sm">{B.badgeExploreShort}</span></span>;
  return (
    <span className="rec-wrap">
      <button ref={btn} type="button" className="rec-badge on" aria-expanded={open} title={B.stopTitle} onClick={() => setOpen(!open)}>
        <i aria-hidden="true" /><span className="lg">{cohort ? B.badgeSession : B.badgeAnon}</span><span className="sm">{B.badgeRecShort}</span>
      </button>
      {open && (
        <span ref={pop} className="rec-pop glass" role="dialog" aria-label={B.stopTitle} onKeyDown={(e) => { trapTab(e, pop.current); }}>
          <span>{B.stopBody}</span>
          <span className="gate-row">
            <button type="button" className="btn ghost" onClick={shut}>{B.keep}</button>
            <button type="button" className="btn" onClick={() => { stopRecording(); setOpen(false); }}>{B.stop}</button>
          </span>
          <EraseMyData where="badge" />
        </span>
      )}
    </span>
  );
}

/**
 * 14/12/2026 (DPIA, shared laptops): the trainer ends this learner's session before the next one sits down.
 * A confirm step first (press and hold 2 s, or press once and confirm; Esc closes); then waiting results are sent (if online) and everything about this learner is
 * cleared from the device, and the start screen comes back for a fresh session.
 */
function NextLearner() {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [prog, setProg] = useState(0);
  /** A-04: 'sure' = the second step after a click: "Are you sure? [End now] [Keep]". */
  const [step, setStep] = useState<'hold' | 'sure'>('hold');
  const toggle = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLSpanElement>(null);
  const holdDone = useRef(false);
  const B = T.bar;
  const end = useRef<() => void>(() => {});
  end.current = () => { holdDone.current = true; setBusy(true); void endLearnerSession().finally(() => { setBusy(false); setOpen(false); }); };
  // Trainer action (demo panel, 14/12/2026): press and hold 2 s (mouse, finger, or Enter/Space held), never one tap.
  const [hold] = useState(() => createHold({ onDone: () => end.current(), onProgress: setProg }));
  useEffect(() => () => hold.dispose(), [hold]);
  const show = () => { holdDone.current = false; setStep('hold'); setOpen(true); };
  const close = () => { hold.cancel(); setOpen(false); toggle.current?.focus(); };
  // A-04: a click (or short key press) on the hold button asks once more instead of doing nothing.
  const clicked = () => { if (clickStep(holdDone.current, busy) === 'sure') { hold.cancel(); setStep('sure'); } };
  // A-10: focus moves into the pop-over when it opens and when the step changes.
  useEffect(() => { if (open && !busy) pop.current?.querySelector<HTMLElement>('[data-first]')?.focus(); }, [open, step, busy]);
  // Esc closes the pop-over (and cancels a hold that is under way).
  useEffect(() => {
    if (!open || busy) return;
    const k = (e: KeyboardEvent) => {
      if (popKey('keydown', e.key) !== 'close') return;
      e.preventDefault();
      e.stopPropagation();
      hold.cancel();
      setOpen(false);
      toggle.current?.focus();
    };
    window.addEventListener('keydown', k, true);
    return () => window.removeEventListener('keydown', k, true);
  }, [open, busy, hold]);
  const pct = Math.round(prog * 100);
  return (
    <span className="rec-wrap next-learner">
      {/* A-05: the accessible name is the visible label (title keeps the longer hint). */}
      <button ref={toggle} type="button" className="rec-badge nl-btn" aria-expanded={open} aria-haspopup="dialog" aria-label={B.nextLearner} title={B.nextLearnerTitle}
        onClick={() => (open ? close() : show())} disabled={busy}>
        <span aria-hidden="true" className="nl-ico">⏏</span> <span className="lg">{B.nextLearner}</span>
      </button>
      {open && (
        // Focus stays inside while it is open (Tab wraps); Esc or "Continue" closes it.
        <span ref={pop} className="rec-pop glass" role="dialog" aria-modal="true" aria-label={B.nextLearnerTitle} onKeyDown={(e) => { trapTab(e, pop.current); }}>
          <span role="status">{busy ? B.nextLearnerBusy : step === 'sure' ? B.nextLearnerSure : B.nextLearnerBody}</span>
          {!busy && step === 'hold' && <small id="nl-hint" className="nl-hint">{B.nextLearnerHint}</small>}
          {step === 'sure' ? (
            <span className="gate-row">
              <button type="button" className="btn" onClick={() => end.current()} disabled={busy}>{B.nextLearnerNow}</button>
              <button type="button" className="btn ghost" data-first onClick={close} disabled={busy}>{B.keep}</button>
            </span>
          ) : (
            <span className="gate-row">
              <button type="button" className="btn ghost" data-first onClick={close} disabled={busy}>{B.keep}</button>
              <button type="button" className="btn hold" aria-describedby="nl-hint" disabled={busy}
                onPointerDown={(e) => { if (e.button !== 0) return; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* old browser */ } hold.start(); }}
                onPointerUp={() => hold.cancel()} onPointerCancel={() => hold.cancel()} onBlur={() => hold.cancel()}
                onClick={clicked}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') e.preventDefault(); if (popKey('keydown', e.key, e.repeat) === 'hold') hold.start(); }}
                onKeyUp={(e) => { if (popKey('keyup', e.key) === 'release') { e.preventDefault(); hold.cancel(); clicked(); } }}
                onContextMenu={(e) => e.preventDefault()}>
                <span className="hold-fill" aria-hidden="true" style={{ transform: `scaleX(${prog})` }} />
                <span className="hold-t">{B.nextLearnerYes}</span>
              </button>
            </span>
          )}
          {prog > 0 && !busy && step === 'hold' && <span className="hold-bar" role="progressbar" aria-label={B.nextLearnerYes} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}><i style={{ width: `${pct}%` }} /></span>}
        </span>
      )}
    </span>
  );
}

const S = T.soly;

/** The chat is folded into a round button; it opens as a panel. */
function Chat() {
  const open = useLab((s) => s.chatOpen);
  const msgs = useLab((s) => s.msgs);
  const canType = useLab(freeTextAllowed);
  const sourceNote = tutorSourceNote(useLab((s) => s.ageBand));
  const [q, setQ] = useState('');
  const [micNote, setMicNote] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLButtonElement>(null);
  // A-11: focus moves into the chat when it opens (the chat button unmounts) and back to the chat button on close.
  useEffect(() => {
    if (!open) return;
    head.current?.focus();
    return () => { requestAnimationFrame(() => document.querySelector<HTMLElement>('.chat-fab')?.focus()); };
  }, [open]);
  useEffect(() => { box.current?.scrollTo({ top: box.current.scrollHeight, behavior: 'smooth' }); }, [msgs.length, open]);
  const send = (e: FormEvent) => { e.preventDefault(); const t = q.trim(); if (!t) return; setQ(''); void ask(t); };
  if (!open) return null;
  return (
    <aside className="chat open" aria-label={S.openChat}>
      <div className="chat-head">
        <span className="av">{T.chat.avatar}</span>
        <span className="who"><b>{T.chat.name}</b><small title={sourceNote}>{T.chat.sub}</small></span>
        <button ref={head} type="button" className="x" onClick={() => setChatOpen(false)} aria-label={T.chat.close}>✕</button>
      </div>
      <p className="mic-note">{sourceNote}</p>
      {/* Not a live region: new lines are announced once by the single TutorAnnouncer (A-03). */}
      <div className="msgs" ref={box}>
        {msgs.map((m) => (
          <div key={m.id} className={`m ${m.from}${m.warn ? ' warn' : ''}`}>
            {m.text}
            {m.source && <small className="src">{m.source}</small>}
            {m.choices && (
              <div className="ch">
                {m.choices.map((c, i) => (
                  <button key={i} type="button" disabled={m.picked !== undefined} className={m.picked === i ? 'picked' : ''} onClick={() => choose(m.id, i)}>{c}</button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
      <Thinking />
      {canType && <SmartOffer />}
      {canType && micNote && <p className="mic-note">{S.micSoon}</p>}
      {canType ? (
        <form className="ask" onSubmit={send}>
          <button type="button" className="mic" aria-label={S.mic} title={S.mic} onClick={() => setMicNote(!micNote)}>🎤</button>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={T.chat.placeholder} aria-label={T.chat.placeholder} />
          <button className="btn" type="submit">{T.chat.send}</button>
        </form>
      ) : <p className="ask-off" role="note">{T.chat.textOff}</p>}
    </aside>
  );
}

/** The on-device model's download state (src/tutor/semantic.ts), for the chat offer and the live region. */
const useSmart = () => useSyncExternalStore(onSmart, getSmart, getSmart);

/**
 * 15/12/2026 (panel finding): the on-device model (~150 MB) is never downloaded without asking. When it is not
 * already cached, the chat shows one small offer with a «Download now» button; then the progress (plain text, not
 * a live region: the single TutorAnnouncer says «started» and «ready» once). Focus moves from the button to the
 * progress line so keyboard and screen-reader users are not dropped to the page. Shows nothing otherwise.
 */
function SmartOffer() {
  const s = useSmart();
  const line = useRef<HTMLParagraphElement>(null);
  const [pressed, setPressed] = useState(false);
  const had = useRef(false);
  useEffect(() => {
    if (pressed && s.state === 'loading') { line.current?.focus(); had.current = true; }
    // The line goes away when the model is ready: focus moves on to the question box, not to the page.
    if (s.state === 'ready' && had.current && (document.activeElement === document.body || !document.activeElement)) document.querySelector<HTMLElement>('.chat .ask input')?.focus();
  }, [pressed, s.state]);
  if (s.state === 'hidden' || s.state === 'ready') return null;
  if (s.state === 'offer') {
    return (
      <div className="smart-offer">
        <p id="smart-offer-text">{T.chat.smartOffer}</p>
        <button type="button" className="btn" aria-describedby="smart-offer-text" onClick={() => { setPressed(true); chooseSmart(); }}>{T.chat.smartDownload}</button>
      </div>
    );
  }
  const text = s.state === 'failed' ? T.chat.smartFailed : fill(T.chat.smartLoading, { pct: smartPercent(s) });
  return <p ref={line} tabIndex={-1} className="smart-offer">{text}</p>;
}

/** Soly's question floats in front of the trainee; Soly reads it aloud. */
function QuestionCard() {
  const q = useLab((s) => {
    for (let i = s.msgs.length - 1; i >= 0; i--) {
      const m = s.msgs[i]!;
      if (m.choices && m.picked === undefined) return m;
    }
    return undefined;
  });
  const chatOpen = useLab((s) => s.chatOpen);
  if (!q?.choices || chatOpen) return null;
  return (
    <section className="qcard" aria-labelledby="qcard-q" key={q.id}>
      <div className="qhead"><span className="av">{T.chat.avatar}</span><b>{T.chat.name}</b></div>
      {q.lead && <p className="qlead">{q.lead}</p>}
      <p className="qtext" id="qcard-q">{q.text}</p>
      <div className="qopts">
        {q.choices.map((c, i) => <button key={i} type="button" onClick={() => choose(q.id, i)}>{c}</button>)}
      </div>
    </section>
  );
}

/**
 * 14/12/2026: one short line while a typed question waits for its answer (the first one may wait ~3 s for the
 * on-device model). Visual only: TutorAnnouncer reads it once. The dots pulse only without reduce-motion / Comfort.
 */
function Thinking() {
  const thinking = useLab((s) => s.thinking);
  const [still, setStill] = useState(false);
  useEffect(() => watchReducedMotion(setStill), []);
  if (!thinking) return null;
  return <p className={`thinking${still ? ' still' : ''}`} aria-hidden="true"><span className="dots" />{T.chat.thinking}</p>;
}

/** Captions of what Soly is saying (also for muted or deaf trainees). */
function Caption() {
  const caption = useLab((s) => s.caption);
  const speaking = useLab((s) => s.speaking);
  const asking = useLab((s) => s.msgs.some((m) => m.choices && m.picked === undefined));
  // D-1: size from the settings pop-over; the last line may stay until the next one (on by itself while muted).
  const view = useCaptionView();
  if (!caption || (!speaking && !view.keep) || asking) return null;
  // Visual only for screen readers: the same line is announced once by TutorAnnouncer (A-03).
  return <p key={caption} className={`caption${view.cls}`} aria-hidden="true"><b>{T.chat.name}:</b> {caption}</p>;
}

/**
 * A-03 (accessibility, 14/12/2026): the ONE live region for Soly. Always mounted (so screen readers watch it from
 * the start), visually hidden, and fed with Soly's latest line. The caption, the question card and the chat list
 * are not live regions, so nothing is read twice.
 */
function TutorAnnouncer() {
  // 15/12/2026: the optional model download says «started», «ready» or «failed» once through this same region.
  const smart = useSmart().state;
  const count = useLab((s) => s.msgs.length);
  const [notice, setNotice] = useState<{ text: string; at: number } | null>(null);
  const prev = useRef<SmartState>(smart);
  useEffect(() => {
    const was = prev.current;
    prev.current = smart;
    if (was === smart) return;
    const t = smart === 'loading' ? T.chat.smartStarted : smart === 'ready' && was === 'loading' ? T.chat.smartReady : smart === 'failed' ? T.chat.smartFailed : null;
    if (t) setNotice({ text: t, at: getState().msgs.length });
  }, [smart]);
  const text = useLab((s) => announcement(s.msgs, s.thinking ? T.chat.thinking : null, notice && notice.at === count ? notice : null));
  return <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">{text}</div>;
}

const PHONE = '(max-width:760px), (max-height:480px)';
/** A-01: open the card of the stand nearest to the trainee (keyboard and screen-reader path to the cards). */
const openNearest = (tap: boolean) => {
  const id = nearestItem(standAt.x, standAt.z, SECTIONS, getState().shown);
  if (!id) return;
  // 23/12/2026: a finger tap on a phone does not move the focus, because the focused text copy covered the device.
  if (!tap || !matchMedia(PHONE).matches) focusCardNext();
  selectItem(id);
};

/**
 * Round joystick for touch and mouse. Up/down walks, left/right steps sideways; a tap near an edge works like a D-pad.
 * Writes the shared `pad` object from Player.tsx (same shape as before: fwd and turn in -1..1).
 */
function MovePad() {
  const base = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLSpanElement>(null);
  const [active, setActive] = useState(false);
  const set = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = base.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const R = r.width / 2;
    let dx = (e.clientX - (r.left + R)) / R;
    let dy = (e.clientY - (r.top + R)) / R;
    const len = Math.hypot(dx, dy);
    if (len > 1) { dx /= len; dy /= len; }
    const dead = (v: number) => (Math.abs(v) < 0.18 ? 0 : (v - Math.sign(v) * 0.18) / 0.82);
    pad.fwd = dead(-dy);
    pad.turn = dead(-dx);
    if (knob.current) knob.current.style.transform = `translate(${dx * R * 0.55}px, ${dy * R * 0.55}px)`;
  };
  const stop = () => {
    pad.fwd = 0; pad.turn = 0; setActive(false);
    if (knob.current) knob.current.style.transform = '';
  };
  useEffect(() => stop, []);
  return (
    <div
      ref={base}
      className={`stick${active ? ' on' : ''}`}
      role="img"
      aria-label={S.pad}
      title={S.pad}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setActive(true); set(e); }}
      onPointerMove={(e) => { if (active) set(e); }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onLostPointerCapture={stop}
    >
      <i className="ar up" aria-hidden="true" />
      <i className="ar dn" aria-hidden="true" />
      <i className="ar lt" aria-hidden="true" />
      <i className="ar rt" aria-hidden="true" />
      <span className="knob" ref={knob} aria-hidden="true" />
    </div>
  );
}

/** Crouch toggle (12/12/2026, user): lower the eyes to look at low devices such as the battery. */
function CrouchButton() {
  const [on, setOn] = useState(pad.crouch);
  useEffect(() => { crouchSubs.add(setOn); return () => { crouchSubs.delete(setOn); }; }, []);
  return (
    <button type="button" className={`crouch${on ? ' on' : ''}`} aria-pressed={on} onClick={toggleCrouch} title={T.keys.crouchHint}>
      {on ? T.keys.stand : T.keys.crouch}
    </button>
  );
}

/** Desktop only: how to walk with the keyboard and look with the mouse. */
function KeysHint() {
  const K = T.keys;
  const kb = (t: string) => t.split(' ').map((k) => <kbd key={k}>{k}</kbd>);
  return (
    <div className="keys" role="note">
      <div><span>{K.walk}</span><span className="kk" dir="ltr">{kb(K.walkKeys)}</span></div>
      <div><span>{K.turn}</span><span className="kk"><span dir="ltr">{kb(K.turnKeys)}</span> {K.drag}</span></div>
      <div><span>{K.side}</span><span className="kk" dir="ltr">{kb(K.sideKeys)}</span></div>
      <div><span>{K.crouch}</span><span className="kk" dir="ltr">{kb('C')}</span></div>
      <p>{K.pick}</p>
    </div>
  );
}

function Fabs() {
  const muted = useLab((s) => s.muted);
  const open = useLab((s) => s.chatOpen);
  const speaking = useLab((s) => s.speaking);
  const count = useLab((s) => s.msgs.length);
  const [seenCount, setSeen] = useState(0);
  useEffect(() => { if (open) setSeen(count); }, [open, count]);
  if (open) return null;
  return (
    <div className="fabs">
      <button type="button" className={`fab chat-fab${speaking ? ' talk' : ''}`} onClick={() => setChatOpen(true)} aria-label={count > seenCount ? S.openChatNew : S.openChat} title={S.openChat}>
        {T.chat.avatar}{count > seenCount && <i className="dot" aria-hidden="true" />}
      </button>
      <button type="button" className="fab" onClick={toggleMute} aria-label={S.mute} aria-pressed={muted} title={muted ? S.unmute : S.mute}>{muted ? '🔇' : '🔊'}</button>
      <SettingsButton />
    </div>
  );
}

function StationPanel() {
  const scenario = useLab((s) => s.scenario);
  const values = useLab((s) => s.values[s.scenario]);
  const done = useLab((s) => s.done);
  const sc = SCENARIOS.find((x) => x.id === scenario)!;
  return (
    <section className="station glass" aria-labelledby="st-title">
      <div className="st-head"><h2 id="st-title" className="st-title">{T.station.title}</h2>
        <button type="button" className="st-x" aria-label={T.explain.close} title={T.explain.close} onClick={closeStationPanel}>✕</button></div>
      <div className="tabs" role="group" aria-label={T.station.title}>
        {SCENARIOS.map((s, i) => (
          <button key={s.id} type="button" aria-pressed={s.id === scenario} aria-label={`${i + 1}. ${s.title}`} title={s.title}
            className={`${s.id === scenario ? 'on' : ''} ${done.includes(s.id) ? 'done' : ''}`} onClick={() => pickScenario(s.id)}>{i + 1}</button>
        ))}
      </div>
      <p className="sc-title">{sc.title}</p>
      {/* Sliders run left-to-right like a meter (min on the left, max on the right), with the ends printed under them. */}
      {sc.controls.map((c) => (
        <label key={c.id} className="rng">
          <span>{c.label} <output dir="ltr">{values?.[c.id] ?? c.def} {c.unit}</output></span>
          <input type="range" dir="ltr" min={c.min} max={c.max} step={c.step} value={values?.[c.id] ?? c.def} aria-valuetext={`${values?.[c.id] ?? c.def} ${c.unit}`} onChange={(e) => setValue(c.id, Number(e.target.value))} />
          <span className="ends" dir="ltr" aria-hidden="true"><small>{c.min} {c.unit}</small><small>{c.max} {c.unit}</small></span>
        </label>
      ))}
      {sc.limits && <p className="lim">{sc.limits.map((l) => `${l[0]}: ${l[1]} ${ARROW.then} ${l[2]}`).join(' · ')}</p>}
      <div className="row">
        <button className="btn ghost" type="button" onClick={resetInverter}>{T.station.restart}</button>
        <button className="btn ghost" type="button" onClick={resetDefaults}>{T.station.defaults}</button>
      </div>
    </section>
  );
}

export default function App() {
  const phase = useLab((s) => s.phase);
  const seen = useLab((s) => s.seen.length);
  const understood = useLab((s) => s.understood.length);
  const quiz = useLab((s) => Object.keys(s.quiz).length);
  // 13/12/2026 (demo panel #5): the counter shows the SCORE (right / total), green only when every answer is right.
  const quizRight = useLab((s) => quizScore(s, s.quiz));
  const quizTotal = useLab((s) => s.quizSet.length);
  const done = useLab((s) => s.done.length);
  const near = useLab((s) => s.nearStation && s.stationPanel);
  const inXR = useLab((s) => s.inXR);
  const [vr, setVr] = useState(false);
  // 22/12/2026: no WebGL 2 → no 3D chunk at all and one calm line instead; a scene crash later shows the same line.
  const [no3d, setNo3d] = useState(() => !hasWebGL());
  useEffect(() => { navigator.xr?.isSessionSupported('immersive-vr').then(setVr).catch(() => setVr(false)); }, []);
  const open = useLab(isStationOpen);
  const chatOpen = useLab((s) => s.chatOpen);
  const mode = useLab((s) => s.mode);
  const canQuiz = useLab(quizReady);
  const [about, setAbout] = useState(false);
  const [explain, setExplain] = useState<ExplainerId | null | false>(false);
  const selected = useLab((s) => s.selected);
  const viewerOpen = useLab((s) => !!s.viewer);
  const cardExplainer = selected ? EXPLAINER_FOR_ITEM[selected] : undefined;
  const selPhoto = useItemPhoto(selected);
  const selItem = selected ? ITEMS.find((i) => i.id === selected) : undefined;
  const hasPhoto = !!selItem && photoList(selItem.id, selPhoto?.file ?? null, selItem.name).length > 0;
  // The zone menu folds to one icon while the station panel, a card or the chat is open, so it never covers them.
  const panelShown = open && near && !selected;
  const busy = panelShown || !!selected || chatOpen;
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => { setMenuOpen(false); }, [busy]);
  // Next learner (endLearnerSession bumps resetN): close this screen's own pop-ups too.
  const resetN = useLab((s) => s.resetN);
  useEffect(() => { if (!resetN) return; setAbout(false); setExplain(false); setMenuOpen(false); }, [resetN]);
  // 15/12/2026: preloads the on-device model only with the trainer link ?ai=1; otherwise does nothing (opt-in).
  useEffect(() => { void warmSemantic(); }, []);
  const folded = busy && !menuOpen;
  useTopInset(phase === 'lab' && !inXR);
  const go = (z: Parameters<typeof walkToZone>[0]) => { setMenuOpen(false); walkToZone(z); };
  const itemsTip = fill(T.bar.itemsTip, { seen, n: ITEMS.length, done: understood });
  return (
    // A-22: the whole screen is the main landmark; the lab view has a visually hidden h1 (the start screen has its own).
    <main className={`app${chatOpen ? ' chat-open' : ''}${panelShown ? ' near-station' : ''}${selected ? ' card-open' : ''}`}>
      {/* No WebGL (or any other 3D start-up error) must not remove the start screen and panels (ui/SceneBoundary.tsx);
          the trainee is told once, calmly, that the lessons, cards and tutor still work (ui/No3dNotice.tsx). */}
      {no3d ? <No3dNotice /> : <SceneBoundary onFail={() => setNo3d(true)}><Suspense fallback={null}><LabScene /></Suspense></SceneBoundary>}
      {phase === 'age' && <AgeGate onAbout={() => setAbout(true)} />}
      {about && <Suspense fallback={null}><About onClose={() => setAbout(false)} /></Suspense>}
      {explain !== false && <Suspense fallback={null}><Explain page={explain} onPick={setExplain} onClose={() => setExplain(false)} /></Suspense>}
      {phase === 'lab' && !inXR && (
        <>
          <h1 className="sr-only">{T.appTitle}</h1>
          {/* A-19: the first text a screen reader meets in the lab says how to silence Soly's voice. */}
          <p className="sr-only">{S.srMute}</p>
          <header className="bar">
            <div className="brand glass">
              <b className="title">{T.appTitle}</b>
              <button type="button" className="info" aria-label={T.about.button} title={T.about.button} onClick={() => setAbout(true)}>i</button>
            </div>
            <div className="chips glass" role="group" aria-label={T.bar.progress}>
              {/* A-15: the full sentence is visually hidden text (aria-label on a plain span is ignored by many screen readers). */}
              <span className={understood >= MIN_ITEMS ? 'ok' : ''} title={itemsTip}>
                <span aria-hidden="true">{T.bar.items} <b dir="ltr">{seen}/{ITEMS.length}</b> <small className="und">{fill(T.bar.understood, { done: understood })}</small></span>
                <span className="sr-only">{itemsTip}</span>
              </span>
              <span className={quizTotal > 0 && quiz === quizTotal && quizRight === quizTotal ? 'ok' : ''} title={fill(T.bar.quizTip, { right: quizRight, total: quizTotal })}>
                <span aria-hidden="true">{T.bar.quiz} <b dir="ltr">{quizRight}/{quizTotal}</b></span>
                <span className="sr-only">{`${T.bar.quiz}: ${fill(T.bar.quizTip, { right: quizRight, total: quizTotal })}`}</span></span>
              <span className={done === SCENARIOS.length ? 'ok' : ''}>{T.bar.scenario} <b dir="ltr">{done}/{SCENARIOS.length}</b></span>
            </div>
            <RecBadge />
            <NextLearner />
            <div className="acts">
              {/* 14/12/2026: locked in class sessions until the trainer unlocks it (ui/TestMe.tsx). */}
              {canQuiz && <TestMe />}
              {mode && (
                <button type="button" className="mode glass" title={mode === 'guided' ? S.modeGuidedShort : S.modeFreeShort} onClick={() => setMode(mode === 'guided' ? 'free' : 'guided')}>
                  <span className="mode-t">{mode === 'guided' ? S.modeGuidedShort : S.modeFreeShort}</span> <span aria-hidden="true">⇄</span>
                </button>
              )}
              {vr && <button className="btn" type="button" onClick={enterVR} aria-label={T.bar.enterVR} title={T.bar.enterVR}><span className="vr-l">{T.bar.enterVR}</span><span className="vr-s" aria-hidden="true">VR</span></button>}
            </div>
          </header>
          <nav className={`go glass${folded ? ' folded' : ''}`} aria-label={T.nav.label}>
            {busy && (
              <button type="button" className="fold" aria-expanded={!folded} aria-label={folded ? T.nav.show : T.nav.hide} title={folded ? T.nav.show : T.nav.hide}
                onClick={() => setMenuOpen(folded)}><Icon k="menu" /><span className="fold-t">{T.nav.label}</span></button>
            )}
            {!folded && (
              <>
                <button type="button" id="nearest-part" onClick={(e) => { setMenuOpen(false); openNearest(e.detail > 0); }}><Icon k="card" />{T.nav.nearest}</button>
                <button type="button" onClick={() => go('power')}><Icon k="power" />{T.nav.power}</button>
                <button type="button" onClick={() => go('pv')}><Icon k="pv" />{T.nav.pv}</button>
                <button type="button" onClick={() => go('mount')}><Icon k="mount" />{T.nav.mount}</button>
                <button type="button" className={open ? 'hot' : 'locked'} onClick={() => go('station')}><Icon k={open ? 'station' : 'lock'} />{T.nav.station}</button>
                <button type="button" className="more" onClick={() => { setMenuOpen(false); setExplain(null); }}><Icon k="explain" />{T.nav.explain}</button>
                <LangSwitch compact />
              </>
            )}
            {selected && hasPhoto && (
              <button type="button" className="ctx pic" onClick={() => openViewer(selected)}><Icon k="photo" />{T.viewer.open}</button>
            )}
            {cardExplainer && (
              <button type="button" className="ctx" onClick={() => setExplain(cardExplainer)}><Icon k="explain" />{T.explain.openShort}</button>
            )}
          </nav>
          <CardMirror />
          {panelShown && <StationPanel />}
          <TutorAnnouncer />
          <Caption />
          <QuestionCard />
          <Chat />
          <Fabs />
          {viewerOpen && <Suspense fallback={null}><PhotoViewer /></Suspense>}
          <div className="move">
            {!selected && <KeysHint />}
            <MovePad />
            <CrouchButton />
          </div>
        </>
      )}
    </main>
  );
}
