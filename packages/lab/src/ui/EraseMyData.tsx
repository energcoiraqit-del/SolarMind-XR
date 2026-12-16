/**
 * 14/12/2026 (DPG indicator 7, docs/PRIVACY.md section 7): «احذف بياناتي» / "Delete my data".
 * Shown in the recording badge's pop-over (where="badge") and on the start screen right after a session ended on
 * this page (where="gate"), for 2 minutes after that session ended (ERASE_WINDOW_MS, decision of 14/12/2026), until a new
 * session starts, or until the page closes (the erase token lives in memory only). When the 2 minutes pass, the token is
 * forgotten and the start-screen button disappears (if it is still at the button or the confirm step).
 *
 * Steps: button → confirm (focus moves to "Cancel", Tab stays inside, Esc closes and focus goes back to the
 * button) → busy → result message (focus moves to it). Nothing is deleted without the confirm step.
 */
import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { trapTab } from './a11y';
import { C, fill } from '../content';
import { canErase, eraseMyData, eraseWindowLeft, type EraseResult } from '../telemetry';
import { stopRecording } from '../store';

const E = C.ui.erase;

export type EraseStep = 'idle' | 'confirm' | 'busy' | 'result';

/** The message for an answer of eraseMyData(). */
export function eraseMessage(r: EraseResult): string {
  switch (r.status) {
    case 'local': return E.local;
    case 'erased': return fill(E.erased, { rows: r.rows });
    case 'none': return E.none;
    case 'retry': return E.retry;
    case 'unavailable': return E.unavailable;
  }
}

/** After this answer nothing is left to delete from this page (only 'retry' keeps the button useful). */
export const eraseFinal = (r: EraseResult) => r.status !== 'retry';

export function EraseMyData({ where, initial = 'idle', initialResult = null }: {
  where: 'badge' | 'gate';
  /** For tests (static rendering): start at this step. */
  initial?: EraseStep;
  initialResult?: EraseResult | null;
}) {
  const [available] = useState(() => canErase() || initial !== 'idle');
  const [step, setStep] = useState<EraseStep>(initial);
  const [result, setResult] = useState<EraseResult | null>(initialResult);
  const [gone, setGone] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLSpanElement>(null);
  /** A session was deleted (or removed locally): recording in the app must stop when this closes. */
  const finished = useRef(false);
  const id = `erase-${where}`;

  // Focus moves into each new step: "Cancel" in the confirm, the message in the result.
  useEffect(() => {
    if (step === 'confirm') box.current?.querySelector<HTMLElement>('[data-first]')?.focus();
    if (step === 'result') box.current?.querySelector<HTMLElement>('[data-msg]')?.focus();
  }, [step]);

  // Start screen: the button goes away when the 2-minute window after the session ended closes (not mid-erase or on a result).
  const stepNow = useRef(step);
  stepNow.current = step;
  useEffect(() => {
    if (where !== 'gate' || !available) return;
    const left = eraseWindowLeft();
    if (left === null) return;
    const id = setTimeout(() => {
      if (!canErase() && (stepNow.current === 'idle' || stepNow.current === 'confirm')) setGone(true);
    }, left + 50);
    return () => clearTimeout(id);
  }, [where, available]);

  // The badge pop-over may close (Esc, "Continue") while a result is shown: stop recording then too.
  useEffect(() => () => { if (finished.current) stopRecording(); }, []);

  if (!available || gone) return null;

  const backToButton = () => {
    setStep('idle');
    setTimeout(() => { if (trigger.current && document.contains(trigger.current)) trigger.current.focus(); }, 0);
  };
  const run = async () => {
    setStep('busy');
    let r: EraseResult;
    try {
      r = await eraseMyData();
    } catch {
      r = { status: 'retry' };
    }
    if (eraseFinal(r)) finished.current = true;
    setResult(r);
    setStep('result');
  };
  const close = () => {
    if (result && eraseFinal(result)) {
      finished.current = false;
      if (where === 'gate') setGone(true);
      stopRecording(); // in the badge, the pop-over turns into the "explore mode" badge
      return;
    }
    backToButton();
  };
  const onKey = (e: ReactKeyboardEvent<HTMLSpanElement>) => {
    if (e.key === 'Escape' && step !== 'busy') {
      e.preventDefault();
      e.stopPropagation();
      if (step === 'result') close(); else backToButton();
      return;
    }
    // Tab stays inside this step (and does not reach the surrounding pop-over's own trap).
    if (trapTab(e, box.current)) e.stopPropagation();
  };

  return (
    <span className={`erase erase-${where}`}>
      {step === 'idle' && (
        <>
          {where === 'gate' && <small className="fine" id={`${id}-note`}>{E.prevNote}</small>}
          <button ref={trigger} type="button" className={where === 'gate' ? 'linkish' : 'btn ghost'} aria-haspopup="dialog"
            aria-describedby={where === 'gate' ? `${id}-note` : undefined} onClick={() => setStep('confirm')}>
            {where === 'gate' ? E.buttonPrev : E.button}
          </button>
        </>
      )}
      {step !== 'idle' && (
        <span ref={box} className="erase-box" role={step === 'confirm' ? 'alertdialog' : 'group'} aria-modal={step === 'confirm' ? true : undefined}
          aria-labelledby={`${id}-title`} aria-describedby={step === 'confirm' ? `${id}-body` : undefined} onKeyDown={onKey}>
          <b id={`${id}-title`}>{step === 'confirm' ? E.confirmTitle : E.button}</b>
          {step === 'confirm' && (
            <>
              <span id={`${id}-body`}>{E.confirmBody}</span>
              <small className="fine">{E.escHint}</small>
              <span className="gate-row">
                <button type="button" className="btn ghost" data-first onClick={backToButton}>{E.cancel}</button>
                <button type="button" className="btn" onClick={() => void run()}>{E.yes}</button>
              </span>
            </>
          )}
          {step === 'busy' && <span role="status">{E.busy}</span>}
          {step === 'result' && result && (
            <>
              <span role="status" data-msg tabIndex={-1}>{eraseMessage(result)}</span>
              <span className="gate-row">
                {result.status === 'retry' && <button type="button" className="btn" onClick={() => void run()}>{E.again}</button>}
                <button type="button" className="btn ghost" onClick={close}>{E.close}</button>
              </span>
            </>
          )}
        </span>
      )}
    </span>
  );
}

export default EraseMyData;
