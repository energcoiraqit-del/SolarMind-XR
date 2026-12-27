/**
 * "Delete my data" UI (14/12/2026): the button appears only when this page holds a session it can delete, every
 * step has a confirm first, the confirm is an accessible dialog step (focus target, Esc hint), and every answer
 * of eraseMyData() has a message in both languages. Node only (static rendering).
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

const flags = vi.hoisted(() => ({ erasable: true }));
vi.mock('../src/voice', () => ({ speak: () => Promise.resolve(), hush: () => {}, onVoice: () => () => {}, setMuted: () => {}, isMuted: () => false }));
vi.mock('../src/telemetry', async (orig) => {
  const real = await orig<typeof import('../src/telemetry')>();
  return { ...real, canErase: () => flags.erasable };
});

import { C, CONTENT } from '../src/content';
import { EraseMyData, eraseFinal, eraseMessage } from '../src/ui/EraseMyData';

const E = C.ui.erase;
const html = (el: React.ReactElement) => renderToStaticMarkup(el);
const APP = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'App.tsx'), 'utf8');

describe('Delete my data: button', () => {
  it('nothing is shown when this page has no session to delete', () => {
    flags.erasable = false;
    expect(html(<EraseMyData where="badge" />)).toBe('');
    expect(html(<EraseMyData where="gate" />)).toBe('');
    flags.erasable = true;
  });

  it('badge: one button that opens the confirm', () => {
    const h = html(<EraseMyData where="badge" />);
    expect(h).toContain(`>${E.button}</button>`);
    expect(h).toContain('aria-haspopup="dialog"');
    expect(h).not.toContain(E.confirmBody); // never deletes without the confirm step
  });

  it('start screen: names the session that just ended and explains why it is offered', () => {
    const h = html(<EraseMyData where="gate" />);
    expect(h).toContain(E.buttonPrev);
    expect(h).toContain(`id="erase-gate-note"`);
    expect(h).toContain(`aria-describedby="erase-gate-note"`);
  });

  it('start screen: says it is available for 2 minutes after the session ends (no countdown), and goes away then', () => {
    expect(CONTENT.ar.ui.erase.prevNote).toBe('متاح لمدة دقيقتين بعد انتهاء الجلسة');
    expect(CONTENT.en.ui.erase.prevNote).toBe('Available for 2 minutes after the session ends');
    const h = html(<EraseMyData where="gate" />);
    expect(h).toContain(E.prevNote);
    expect(h).not.toMatch(/\d+:\d\d/); // no countdown
    const SRC = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'ui', 'EraseMyData.tsx'), 'utf8');
    expect(SRC).toContain('eraseWindowLeft()'); // a timer hides the button when the window closes
  });

  it('is placed in the recording badge pop-over and on the start screen (App.tsx)', () => {
    expect(APP).toContain('<EraseMyData where="badge" />');
    expect(APP).toContain('<EraseMyData where="gate" />');
  });
});

describe('Delete my data: confirm step', () => {
  const h = html(<EraseMyData where="badge" initial="confirm" />);
  it('is an alert dialog with a title and the description of what is deleted', () => {
    expect(h).toContain('role="alertdialog"');
    expect(h).toContain('aria-modal="true"');
    expect(h).toContain('aria-labelledby="erase-badge-title"');
    expect(h).toContain('id="erase-badge-title"');
    expect(h).toContain('aria-describedby="erase-badge-body"');
    expect(h).toContain(E.confirmBody);
    expect(h).toContain(E.escHint);
  });
  it('focus lands on Cancel (the safe choice), which comes before the delete button', () => {
    const cancel = h.indexOf(`data-first="true">${E.cancel}`);
    expect(cancel).toBeGreaterThan(-1);
    expect(h.indexOf(E.yes)).toBeGreaterThan(cancel);
  });
});

describe('Delete my data: result', () => {
  it('every answer has its own message; the count is shown', () => {
    expect(eraseMessage({ status: 'local' })).toBe(E.local);
    expect(eraseMessage({ status: 'erased', rows: 7 })).toContain('7');
    expect(eraseMessage({ status: 'none' })).toBe(E.none);
    expect(eraseMessage({ status: 'retry' })).toBe(E.retry);
    expect(eraseMessage({ status: 'unavailable' })).toBe(E.unavailable);
  });

  it('the message is a status the screen reader reads, and focus can be moved to it', () => {
    const h = html(<EraseMyData where="badge" initial="result" initialResult={{ status: 'erased', rows: 3 }} />);
    expect(h).toMatch(/role="status" data-msg="true" tabindex="-1">[^<]*3/);
    expect(h).toContain(`>${E.close}</button>`);
    expect(h).not.toContain(E.again);
  });

  it('"try again later" offers a retry; only that answer keeps the token useful', () => {
    const h = html(<EraseMyData where="gate" initial="result" initialResult={{ status: 'retry' }} />);
    expect(h).toContain(E.retry);
    expect(h).toContain(`>${E.again}</button>`);
    expect(eraseFinal({ status: 'retry' })).toBe(false);
    for (const s of ['local', 'none', 'unavailable'] as const) expect(eraseFinal({ status: s })).toBe(true);
  });

  it('both languages have every text; Arabic button reads «احذف بياناتي»', () => {
    expect(CONTENT.ar.ui.erase.button).toBe('احذف بياناتي');
    expect(CONTENT.en.ui.erase.button).toBe('Delete my data');
    expect(Object.keys(CONTENT.en.ui.erase)).toEqual(Object.keys(CONTENT.ar.ui.erase));
    expect(CONTENT.ar.ui.erase.erased).toContain('{rows}');
    expect(CONTENT.en.ui.erase.erased).toContain('{rows}');
  });
});
