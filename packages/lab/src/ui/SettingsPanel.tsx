/**
 * 14/12/2026 (docs/ACCESSIBILITY.md D-1, D-3): the gear button next to Mute and its small settings pop-over:
 * caption size, «keep the caption until the next line», Soly's voice speed and «Comfort» (calmer camera movement).
 * Keyboard: native radio groups and check boxes; focus moves in on open, Tab stays inside, Esc or «Close» shuts it and
 * focus returns to the gear. No live region of its own (the controls announce their own state; Soly's lines keep the
 * one TutorAnnouncer). Values are for this tab only (ui/settings.ts), nothing is stored on the device.
 */
import { useEffect, useRef, useState } from 'react';
import { C } from '../content';
import { useLab } from '../store';
import { useFocusTrap } from './a11y';
import { CAPTION_SIZES, VOICE_RATES, holdCaption, setSetting, useSettings } from './settings';

const T = C.ui.settings;

/** For the caption in App.tsx: is the last line kept on screen, and the extra size class (`''` at normal size). */
export function useCaptionView(): { keep: boolean; cls: string } {
  const muted = useLab((s) => s.muted);
  const hold = useSettings((s) => s.hold);
  const size = useSettings((s) => s.size);
  return { keep: holdCaption({ hold }, muted), cls: size === 'normal' ? '' : ` cap-${size}` };
}

export function SettingsPop({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const s = useSettings((x) => x);
  const muted = useLab((x) => x.muted);
  // Focus moves in (to the first control) and returns to the gear on close; Tab wraps inside.
  useFocusTrap(ref);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
      onClose();
    };
    window.addEventListener('keydown', k, true);
    return () => window.removeEventListener('keydown', k, true);
  }, [onClose]);
  return (
    <div ref={ref} id="set-pop" className="set-pop glass" role="dialog" aria-modal="true" aria-labelledby="set-title" aria-describedby="set-note">
      <h2 id="set-title" className="set-title">{T.title}</h2>
      <fieldset>
        <legend>{T.size}</legend>
        <div className="seg">
          {CAPTION_SIZES.map((v, i) => (
            <label key={v}><input type="radio" name="set-size" value={v} checked={s.size === v} onChange={() => setSetting('size', v)} /><span>{T.sizes[i]}</span></label>
          ))}
        </div>
      </fieldset>
      <label className="chk">
        <input type="checkbox" checked={holdCaption(s, muted)} aria-describedby="set-hold-hint" onChange={(e) => setSetting('hold', e.target.checked)} />
        <span>{T.hold}</span>
      </label>
      <small id="set-hold-hint" className="set-hint">{T.holdHint}</small>
      <fieldset>
        <legend>{T.rate}</legend>
        <div className="seg">
          {VOICE_RATES.map((v, i) => (
            <label key={v}><input type="radio" name="set-rate" value={v} checked={s.rate === v} onChange={() => setSetting('rate', v)} /><span>{T.rates[i]}</span></label>
          ))}
        </div>
      </fieldset>
      <label className="chk">
        <input type="checkbox" checked={s.comfort} aria-describedby="set-comfort-hint" onChange={(e) => setSetting('comfort', e.target.checked)} />
        <span>{T.comfort}</span>
      </label>
      <small id="set-comfort-hint" className="set-hint">{T.comfortHint}</small>
      <p id="set-note" className="set-hint">{T.note}</p>
      <button type="button" className="btn ghost" onClick={onClose}>{T.close}</button>
    </div>
  );
}

/** The gear (round button above Mute) and, while open, the settings pop-over. */
export function SettingsButton() {
  const [open, setOpen] = useState(false);
  // «End session» closes it like the other pop-ups.
  const resetN = useLab((s) => s.resetN);
  useEffect(() => { setOpen(false); }, [resetN]);
  return (
    <div className="set-wrap">
      <button type="button" className="fab set-fab" aria-label={T.button} title={T.button} aria-haspopup="dialog" aria-expanded={open}
        aria-controls={open ? 'set-pop' : undefined} onClick={() => setOpen(!open)}>
        <span aria-hidden="true">⚙</span>
      </button>
      {open && <SettingsPop onClose={() => setOpen(false)} />}
    </div>
  );
}
