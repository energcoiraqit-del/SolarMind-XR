/**
 * 14/12/2026 (project lead): the «اختبرني» / "Test me" button in the top bar.
 *
 * Supervised class session (valid class code, recorded; store.isClass): the counted post-test is LOCKED until the
 * trainer unlocks it. The locked button keeps its place and opens a small trainer pop-over with the same
 * press-and-hold (2 s) or click-then-confirm pattern as "End session" (holdConfirm.ts). The locked state is told
 * to screen readers by the button's name («اختبرني (مقفل)») and one short line linked with aria-describedby.
 *
 * Explore mode, under-15s and adult self-study (no class code): unchanged, the button starts the review quiz at once
 * (that quiz is practice only and is never sent).
 */
import { useEffect, useRef, useState } from 'react';
import { C } from '../content';
import { quizReady, startQuiz, testMeLocked, unlockTestMe, useLab } from '../store';
import { trapTab } from './a11y';
import { Icon } from './Icon';
import { clickStep, createHold, popKey } from './holdConfirm';

const L = C.ui.testLock;

export function TestMe({ initialOpen = false }: {
  /** For tests (static rendering): start with the trainer pop-over open. */
  initialOpen?: boolean;
}) {
  const canQuiz = useLab(quizReady);
  const locked = useLab(testMeLocked);
  const [open, setOpen] = useState(initialOpen);
  const [prog, setProg] = useState(0);
  const [step, setStep] = useState<'hold' | 'sure'>('hold');
  /** Set after the trainer unlocked it: a polite status line says so, and focus moves to the open button. */
  const [justUnlocked, setJustUnlocked] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const openBtn = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLSpanElement>(null);
  const holdDone = useRef(false);
  const done = useRef<() => void>(() => {});
  done.current = () => { holdDone.current = true; setOpen(false); setJustUnlocked(true); unlockTestMe(); };
  const [hold] = useState(() => createHold({ onDone: () => done.current(), onProgress: setProg }));
  useEffect(() => () => hold.dispose(), [hold]);
  useEffect(() => { if (justUnlocked && !locked) openBtn.current?.focus(); }, [justUnlocked, locked]);
  useEffect(() => { if (open) pop.current?.querySelector<HTMLElement>('[data-first]')?.focus(); }, [open, step]);
  useEffect(() => {
    if (!open) return;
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
  }, [open, hold]);

  if (!canQuiz) return null;
  if (!locked) {
    return (
      <>
        <button ref={openBtn} type="button" className="btn testme" onClick={startQuiz}>{C.ui.soly.testMe}</button>
        {justUnlocked && <span className="sr-only" role="status">{L.done}</span>}
      </>
    );
  }

  const show = () => { holdDone.current = false; setStep('hold'); setOpen(true); };
  const close = () => { hold.cancel(); setOpen(false); toggle.current?.focus(); };
  const clicked = () => { if (clickStep(holdDone.current, false) === 'sure') { hold.cancel(); setStep('sure'); } };
  const pct = Math.round(prog * 100);
  return (
    <span className="rec-wrap testme-lock">
      <button ref={toggle} type="button" className="btn ghost testme-locked" aria-label={L.button} aria-describedby="testme-lock-note"
        aria-expanded={open} aria-haspopup="dialog" onClick={() => (open ? close() : show())}>
        <Icon k="lock" />{C.ui.soly.testMe}
      </button>
      <small id="testme-lock-note" className="testme-note">{L.locked}</small>
      {open && (
        <span ref={pop} className="rec-pop glass" role="dialog" aria-modal="true" aria-label={L.title} onKeyDown={(e) => { trapTab(e, pop.current); }}>
          <span role="status">{step === 'sure' ? L.sure : L.body}</span>
          {step === 'hold' && <small id="tl-hint" className="nl-hint">{L.hint}</small>}
          {step === 'sure' ? (
            <span className="gate-row">
              <button type="button" className="btn" onClick={() => done.current()}>{L.now}</button>
              <button type="button" className="btn ghost" data-first onClick={close}>{L.keep}</button>
            </span>
          ) : (
            <span className="gate-row">
              <button type="button" className="btn ghost" data-first onClick={close}>{L.keep}</button>
              <button type="button" className="btn hold" aria-describedby="tl-hint"
                onPointerDown={(e) => { if (e.button !== 0) return; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* old browser */ } hold.start(); }}
                onPointerUp={() => hold.cancel()} onPointerCancel={() => hold.cancel()} onBlur={() => hold.cancel()}
                onClick={clicked}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') e.preventDefault(); if (popKey('keydown', e.key, e.repeat) === 'hold') hold.start(); }}
                onKeyUp={(e) => { if (popKey('keyup', e.key) === 'release') { e.preventDefault(); hold.cancel(); clicked(); } }}
                onContextMenu={(e) => e.preventDefault()}>
                <span className="hold-fill" aria-hidden="true" style={{ transform: `scaleX(${prog})` }} />
                <span className="hold-t">{L.hold}</span>
              </button>
            </span>
          )}
          {prog > 0 && step === 'hold' && <span className="hold-bar" role="progressbar" aria-label={L.hold} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}><i style={{ width: `${pct}%` }} /></span>}
        </span>
      )}
    </span>
  );
}

export default TestMe;
