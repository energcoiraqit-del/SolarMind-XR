/**
 * Accessibility fixes (14/12/2026, docs/ACCESSIBILITY.md A-01..A-08, A-10..A-13) and two curriculum gaps
 * (guided tour covers every item; Soly reads the answer options aloud). Node only: no browser, no new packages.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const spoken: string[] = [];
vi.mock('../src/voice', () => ({
  speak: (t: string) => { spoken.push(t); return Promise.resolve(); },
  hush: () => {},
  onVoice: () => () => {},
  setMuted: () => {},
  isMuted: () => false,
}));

import { CONTENT, C } from '../src/content';
import { ITEMS, SECTIONS } from '../src/data/items';
import * as store from '../src/store';
import { announcement, nearestItem, nextTab, walkKeysAllowed } from '../src/ui/a11y';
import { CardMirror } from '../src/ui/CardMirror';
import { clickStep } from '../src/ui/holdConfirm';

const CSS = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'styles.css'), 'utf8');

/** WCAG contrast ratio of two #rrggbb colours. */
function contrast(a: string, b: string): number {
  const lum = (h: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * bl!;
  };
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x! + 0.05) / (y! + 0.05);
}
const cssVar = (name: string) => CSS.match(new RegExp(`--${name}:(#[0-9a-f]{6})`, 'i'))![1]!;

describe('A-01 nearest part (keyboard path to the cards)', () => {
  it('picks the stand nearest to the trainee', () => {
    expect(nearestItem(-5.6, 1.5, SECTIONS)).toBe('hybrid');
    expect(nearestItem(5.5, -2.5, SECTIONS)).toBe('multimeter');
    expect(nearestItem(0, 0, SECTIONS)).toBe('spd');
  });
  it('opens the item last shown on that stand', () => {
    expect(nearestItem(-5.6, 1.5, SECTIONS, { inverters: 'vfd' })).toBe('vfd');
    expect(nearestItem(-5.6, 1.5, SECTIONS, { inverters: 'nope' })).toBe('hybrid');
  });
  it('no stands, no item', () => expect(nearestItem(0, 0, [])).toBeNull());
});

describe('A-01 / A-02 HTML copy of the open card', () => {
  beforeEach(() => { store.setState({ selected: null, activeRow: -1 }); });
  it('renders nothing while no card is open', () => {
    expect(renderToStaticMarkup(<CardMirror />)).toBe('');
  });
  it('has the name, every row with value and explanation as buttons, paging and close', () => {
    store.selectItem('hybrid');
    const html = renderToStaticMarkup(<CardMirror />);
    const it = ITEMS.find((i) => i.id === 'hybrid')!;
    expect(html).toContain(`<h2 id="cm-title" tabindex="-1">${it.name}</h2>`);
    const rowButtons = html.match(/<li><button type="button" aria-pressed/g) ?? [];
    expect(rowButtons.length).toBe(it.rows.length);
    const esc = (t: string) => renderToStaticMarkup(<>{t}</>);
    for (const r of it.rows) {
      expect(html).toContain(esc(r[0]));
      expect(html).toContain(esc(r[2]));
    }
    expect(html).toContain(`>${C.ui.label.prev}</button>`);
    expect(html).toContain(`>${C.ui.label.next}</button>`);
    expect(html).toContain(`>${C.ui.label.close}</button>`);
    expect(html).not.toMatch(/aria-live/);
  });
  it('one-item stands have no pager', () => {
    store.selectItem('pv');
    expect(renderToStaticMarkup(<CardMirror />)).not.toContain('cm-pager');
  });
  it('the pressed row follows explainRow', () => {
    store.selectItem('lfp');
    store.explainRow(1);
    const html = renderToStaticMarkup(<CardMirror />);
    expect(html.match(/aria-pressed="true"/g)?.length).toBe(1);
    expect(html).toContain('aria-pressed="true" aria-describedby="cm-why-1"');
  });
});

describe('A-03 one live region for Soly', () => {
  it('announces the latest tutor line with its lead, skipping the trainee’s own lines', () => {
    const msgs = [
      { id: 1, from: 'tutor' as const, text: 'Hello' },
      { id: 2, from: 'tutor' as const, text: 'Q?', lead: 'Correct.' },
      { id: 3, from: 'me' as const, text: 'A' },
    ];
    expect(announcement(msgs).replace(/​/g, '')).toBe('Correct. Q?');
    expect(announcement([])).toBe('');
  });
  it('the same sentence twice in a row still changes the region', () => {
    const a = announcement([{ id: 1, from: 'tutor', text: 'Same' }]);
    const b = announcement([{ id: 2, from: 'tutor', text: 'Same' }]);
    expect(a).not.toBe(b);
  });
  it('App has exactly one aria-live region (the announcer), and the caption and question card are not live', () => {
    const app = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'App.tsx'), 'utf8');
    expect(app.match(/aria-live=/g)?.length).toBe(1);
    expect(app).toMatch(/className="sr-only" role="status" aria-live="polite"/);
    expect(app).not.toMatch(/className="qcard" role="dialog"/);
  });
});

describe('A-04 / A-05 End session', () => {
  it('a click opens the second step unless the hold already ended the session', () => {
    expect(clickStep(false, false)).toBe('sure');
    expect(clickStep(true, false)).toBeNull();
    expect(clickStep(false, true)).toBeNull();
  });
  it.each(['ar', 'en'] as const)('%s: the accessible name contains the visible label, and the second step has its words', (l) => {
    const B = CONTENT[l].ui.bar;
    expect(B.nextLearnerTitle.toLowerCase().startsWith(B.nextLearner.toLowerCase())).toBe(true);
    expect(B.nextLearnerNow.toLowerCase()).toContain(B.nextLearner.toLowerCase());
    expect(B.nextLearnerSure.length).toBeGreaterThan(10);
  });
});

describe('A-06 single-key shortcuts only on the 3D view', () => {
  const canvas = { tagName: 'CANVAS' };
  it('act on the view, on the page body or with no target', () => {
    expect(walkKeysAllowed(canvas, canvas)).toBe(true);
    expect(walkKeysAllowed({ tagName: 'BODY' })).toBe(true);
    expect(walkKeysAllowed(null)).toBe(true);
  });
  it.each(['BUTTON', 'INPUT', 'SELECT', 'TEXTAREA', 'A', 'SECTION', 'H2'])('ignored while focus is on %s', (tag) => {
    expect(walkKeysAllowed({ tagName: tag }, canvas)).toBe(false);
  });
  it('ignored in editable text', () => expect(walkKeysAllowed({ tagName: 'DIV', isContentEditable: true })).toBe(false));
});

describe('A-07 / A-08 contrast', () => {
  it('crouch "on": dark text on green (≥ 4.5:1)', () => {
    expect(CSS).toMatch(/\.crouch\.on\{[^}]*color:var\(--on-green\)/);
    expect(contrast(cssVar('on-green'), cssVar('green'))).toBeGreaterThanOrEqual(4.5);
  });
  it('field and outline-button borders ≥ 3:1 on white', () => {
    expect(contrast(cssVar('field-line'), '#ffffff')).toBeGreaterThanOrEqual(3);
    for (const sel of ['.btn.ghost{', '.qopts button{', '.ask input{', '.ch button{', 'select{', 'input.code{']) {
      const rule = CSS.slice(CSS.indexOf(sel), CSS.indexOf('}', CSS.indexOf(sel)));
      expect(rule, sel).toContain('var(--field-line)');
    }
  });
});

describe('A-10 focus trap order', () => {
  it('wraps both ways', () => {
    expect(nextTab(2, 3, false)).toBe(0);
    expect(nextTab(0, 3, true)).toBe(2);
    expect(nextTab(-1, 3, false)).toBe(0);
    expect(nextTab(-1, 3, true)).toBe(2);
    expect(nextTab(0, 0, false)).toBe(-1);
  });
});

describe('curriculum gaps (14/12/2026)', () => {
  it('the guided tour covers every item exactly once', () => {
    expect([...store.TOUR].sort()).toEqual(ITEMS.map((i) => i.id).sort());
    expect(new Set(store.TOUR).size).toBe(store.TOUR.length);
  });
  it.each(['ar', 'en'] as const)('%s: the option line has {n} and {text}', (l) => {
    expect(CONTENT[l].ui.soly.option).toMatch(/\{n\}/);
    expect(CONTENT[l].ui.soly.option).toMatch(/\{text\}/);
  });
  it('Soly reads every answer option aloud after the question', () => {
    const line = store.spokenChoices(['Yes.', 'No؟', 'Maybe']);
    expect(line.startsWith(C.ui.soly.readChoices)).toBe(true);
    for (const [i, t] of [['1', 'Yes'], ['2', 'No'], ['3', 'Maybe']] as const) expect(line).toContain(C.ui.soly.option.replace('{n}', i).replace('{text}', t));
  });
  it('a quiz question is spoken with its options', async () => {
    store.setState({ understood: ['hybrid', 'lfp', 'pv'], phase: 'lab', ageBand: '18-24', quizOpen: false });
    spoken.length = 0;
    store.startQuiz();
    await new Promise((r) => setTimeout(r, 0));
    const q = store.getState().msgs.filter((m) => m.choices && m.hard).at(-1);
    expect(q).toBeDefined();
    const said = spoken.find((s) => s.includes(q!.text));
    expect(said).toBeDefined();
    for (const o of q!.choices!) expect(said).toContain(o.trim().replace(/[.!?؟]+$/u, ''));
  });
});
