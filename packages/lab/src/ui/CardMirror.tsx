import { useEffect, useRef } from 'react';
import { C, fill } from '../content';
import { ITEMS, sectionOf } from '../data/items';
import { closeItem, explainRow, flipItem, getState, useLab } from '../store';
import { walkKeysAllowed } from './a11y';

const L = C.ui.label;

/** Set by the "nearest part" button just before it opens a card: the next card that opens takes keyboard focus. */
let focusNext = false;
export const focusCardNext = () => { focusNext = true; };

/**
 * 14/12/2026 (accessibility audit A-01, A-02): an HTML copy of the open spec card, drawn in 3D on the stand.
 * Screen readers read it (name, note, every row with its value and explanation), and keyboard users operate the
 * card with real buttons: each row (Soly explains it), Previous / Next part of the stand, Close. Esc closes.
 * It is visually hidden until something inside it has focus; then it shows as a panel, so sighted keyboard
 * users see where they are, and mouse users keep the 3D card only.
 */
export function CardMirror() {
  const selected = useLab((s) => s.selected);
  const activeRow = useLab((s) => s.activeRow);
  const box = useRef<HTMLElement>(null);
  const head = useRef<HTMLHeadingElement>(null);
  const item = selected ? ITEMS.find((i) => i.id === selected) : undefined;
  const sec = selected ? sectionOf(selected) : undefined;
  const n = sec?.items.length ?? 0;
  const at = sec && selected ? (sec.items as string[]).indexOf(selected) : -1;

  useEffect(() => {
    if (!selected || !focusNext) return;
    focusNext = false;
    head.current?.focus();
  }, [selected]);

  // Esc closes the card while focus is in this panel or on the 3D view (not inside other dialogs).
  useEffect(() => {
    if (!selected) return;
    const k = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented || getState().viewer) return;
      const inside = !!box.current && box.current.contains(e.target as Node);
      if (!inside && !walkKeysAllowed(e.target)) return;
      e.preventDefault();
      close(inside);
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [selected]);

  if (!item) return null;
  return (
    <section ref={box} className="card-mirror glass" aria-labelledby="cm-title" lang={C.lang}>
      <h2 id="cm-title" ref={head} tabIndex={-1}>{item.name}</h2>
      <p className="cm-note">{item.note ? `${L.note} · ${item.note}` : L.note}</p>
      {n > 1 && (
        <div className="cm-pager" role="group" aria-label={sec!.name}>
          <button type="button" onClick={() => flipItem(-1)}>{L.prev}</button>
          <span dir="ltr">{fill(L.count, { i: at + 1, n })}</span>
          <button type="button" onClick={() => flipItem(1)}>{L.next}</button>
        </div>
      )}
      <p className="cm-rows-t" id="cm-rows-t">{L.rows}</p>
      <ul className="cm-rows" aria-labelledby="cm-rows-t">
        {item.rows.map((r, i) => (
          <li key={i}>
            <button type="button" aria-pressed={activeRow === i} aria-describedby={`cm-why-${i}`} onClick={() => explainRow(i)}>
              <b>{r[0]}</b>: <bdi>{r[1]}</bdi>
            </button>
            <span id={`cm-why-${i}`} className="cm-why">{r[2]}</span>
          </li>
        ))}
      </ul>
      <button type="button" className="btn" onClick={() => close(true)}>{L.close}</button>
    </section>
  );
}

/** Close the card; when focus was in the panel, hand it to the "nearest part" button so it is not lost. */
function close(refocus: boolean) {
  closeItem();
  if (refocus) requestAnimationFrame(() => document.getElementById('nearest-part')?.focus());
}
