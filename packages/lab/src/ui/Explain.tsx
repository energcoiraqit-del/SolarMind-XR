import { useEffect, useRef } from 'react';
import { bindFrameEsc, useFocusTrap } from './a11y';
import { C } from '../content';
import { EXPLAINERS, explainerUrl, type ExplainerId } from '../data/explainers';
import { ARROW } from './arrows';
import { Icon } from './Icon';

const T = C.ui;

/** Full-screen viewer for an explainer page, or a list to pick one. Stays inside the lab site. */
export default function Explain({ page, onPick, onClose }: { page: ExplainerId | null; onPick: (id: ExplainerId) => void; onClose: () => void }) {
  const E = T.explain;
  // A-10: Tab stays inside the dialog (list or page); focus goes back to the opener on close.
  const box = useRef<HTMLDivElement>(null);
  useFocusTrap(box);
  // A-23: Esc inside the explainer page (same-origin iframe) closes it too.
  const frame = useRef<HTMLIFrameElement>(null);
  const unbind = useRef<() => void>(() => {});
  useEffect(() => () => unbind.current(), []);
  const onFrameLoad = () => { unbind.current(); unbind.current = bindFrameEsc(frame.current, onClose); };
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  if (!page) {
    return (
      <div ref={box} className="about" role="dialog" aria-modal="true" aria-labelledby="explain-title" onClick={onClose}>
        <div className="about-card" onClick={(e) => e.stopPropagation()}>
          <h2 id="explain-title">{E.title}</h2>
          <p>{E.intro}</p>
          <div className="explain-list">
            {EXPLAINERS.map((id) => <button key={id} type="button" className="xitem" onClick={() => onPick(id)}><Icon k="explain" /><span>{E.pages[id]}</span></button>)}
          </div>
          <button type="button" className="btn" onClick={onClose} autoFocus>{E.close}</button>
        </div>
      </div>
    );
  }
  return (
    <div ref={box} className="explain" role="dialog" aria-modal="true" aria-label={E.pages[page]}>
      <div className="explain-bar">
        <button type="button" className="btn ghost back" onClick={onClose} autoFocus><span aria-hidden="true">{ARROW.back}</span> {E.back}</button>
        <b>{E.pages[page]}</b>
      </div>
      <iframe ref={frame} title={E.pages[page]} src={explainerUrl(page)} sandbox="allow-scripts allow-same-origin" onLoad={onFrameLoad} />
    </div>
  );
}
