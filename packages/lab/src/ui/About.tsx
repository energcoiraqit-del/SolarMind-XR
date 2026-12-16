import { useEffect, useRef } from 'react';
import { useFocusTrap } from './a11y';
import { C } from '../content';
import { APP_VERSION } from '../telemetry';

const T = C.ui;

/** Credits: who develops the lab, privacy and licence. The logo appears only here. */
export default function About({ onClose }: { onClose: () => void }) {
  const A = T.about;
  // A-10: Tab stays inside the dialog; focus goes back to the opener on close.
  const box = useRef<HTMLDivElement>(null);
  useFocusTrap(box);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div ref={box} className="about" role="dialog" aria-modal="true" aria-labelledby="about-title" onClick={onClose}>
      <div className="about-card" onClick={(e) => e.stopPropagation()}>
        <h2 id="about-title">{A.title}</h2>
        <p>{A.body}</p>
        <div className="dev">
          <small>{A.devBy}</small>
          <img src={`${import.meta.env.BASE_URL}brand/energco-logo.png`} alt={A.company} width={240} height={88} />
          <b>{A.company}</b>
        </div>
        <p className="fine">{A.privacy}</p>
        <p className="fine">{A.license}</p>
        <p className="fine"><a href={`${import.meta.env.BASE_URL}credits.html`} target="_blank" rel="noopener">{A.credits}</a></p>
        <p className="ver">{A.version} <bdi dir="ltr">{APP_VERSION}</bdi></p>
        <button type="button" className="btn" onClick={onClose} autoFocus>{A.close}</button>
      </div>
    </div>
  );
}
