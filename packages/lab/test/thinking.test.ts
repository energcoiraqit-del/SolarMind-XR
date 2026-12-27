/**
 * 14/12/2026: the short "looking" line while a typed question waits for its answer (the first one may wait up to
 * 3 s for the on-device model). It is said once through the ONE live region (A-03), never shows for a quick
 * answer, goes away when the answer comes, and its dot does not pulse under reduce-motion / Comfort.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/voice', () => ({
  speak: () => Promise.resolve(),
  hush: () => {},
  onVoice: () => () => {},
  setMuted: () => {},
  isMuted: () => false,
}));

import { CONTENT } from '../src/content';
import * as store from '../src/store';
import type { TutorProvider, TutorReply } from '../src/tutor';
import { announcement } from '../src/ui/a11y';

const SRC = join(dirname(fileURLToPath(import.meta.url)), '..', 'src');
const APP = readFileSync(join(SRC, 'App.tsx'), 'utf8');
const CSS = readFileSync(join(SRC, 'styles.css'), 'utf8');

/** A tutor whose answer comes only when the test says so. */
function slowTutor() {
  let release: (r: TutorReply) => void = () => {};
  const t: TutorProvider = {
    reply: async () => '',
    replyWithSource: () => new Promise<TutorReply>((res) => { release = res; }),
  };
  return { t, answer: (text: string) => release({ text, via: 'retrieval' }) };
}

describe('thinking line: text', () => {
  it('Arabic and English lines exist and are short', () => {
    expect(CONTENT.ar.ui.chat.thinking).toBe('يبحث المرشد…');
    expect(CONTENT.en.ui.chat.thinking).toBe('The guide is looking…');
  });
});

describe('thinking line: one live region', () => {
  it('the announcer says the thinking line while pending, then the answer replaces it', () => {
    const msgs = [{ id: 1, from: 'tutor' as const, text: 'Hello' }, { id: 2, from: 'me' as const, text: 'Q' }];
    expect(announcement(msgs, 'Looking…')).toBe('Looking…');
    expect(announcement(msgs, null).replace(/​/g, '')).toBe('Hello');
    expect(announcement([...msgs, { id: 3, from: 'tutor' as const, text: 'Answer' }]).replace(/​/g, '')).toBe('Answer');
  });
  it('App still has exactly one aria-live region; the visible line is hidden from screen readers', () => {
    expect(APP.match(/aria-live=/g)?.length).toBe(1);
    expect(APP).toMatch(/className=\{`thinking[^`]*`\} aria-hidden="true"/);
    // 15/12/2026: a third argument (the model-download notice) may follow; still the same single region.
    expect(APP).toMatch(/announcement\(s\.msgs, s\.thinking \? T\.chat\.thinking : null(, [^)]*)?\)/);
    expect(APP).not.toMatch(/smart-offer[^\n]*aria-live|smart-offer[^\n]*role="status"/);
  });
  it('no pulsing dot under reduce-motion / Comfort', () => {
    expect(CSS).toMatch(/\.thinking\.still \.dots\{animation:none\}/);
    expect(APP).toMatch(/watchReducedMotion\(setStill\)/);
  });
});

describe('thinking line: store', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    store.setState({ phase: 'lab', ageBand: '25+', under15: false, msgs: [], thinking: false });
  });
  afterEach(() => {
    store.setTutor(null);
    vi.useRealTimers();
  });

  it('shows after the delay while the answer is pending, and goes away when it comes', async () => {
    const s = slowTutor();
    store.setTutor(s.t);
    const p = store.ask('what is this?');
    expect(store.getState().thinking).toBe(false);
    await vi.advanceTimersByTimeAsync(store.THINKING_DELAY_MS + 10);
    expect(store.getState().thinking).toBe(true);
    s.answer('It is a breaker.');
    await p;
    expect(store.getState().thinking).toBe(false);
    expect(store.getState().msgs.at(-1)?.text).toBe('It is a breaker.');
  });

  it('a quick answer never shows (or announces) the line', async () => {
    const seen: boolean[] = [];
    const t: TutorProvider = { reply: async () => '', replyWithSource: async () => ({ text: 'Quick.', via: 'retrieval' }) };
    store.setTutor(t);
    await store.ask('q');
    seen.push(store.getState().thinking);
    await vi.advanceTimersByTimeAsync(store.THINKING_DELAY_MS * 3);
    seen.push(store.getState().thinking);
    expect(seen).toEqual([false, false]);
  });

  it('a failed answer does not leave the line on', async () => {
    const t: TutorProvider = { reply: async () => '', replyWithSource: () => new Promise((_, rej) => setTimeout(() => rej(new Error('x')), 1000)) };
    store.setTutor(t);
    const p = store.ask('q').catch(() => 'failed');
    await vi.advanceTimersByTimeAsync(500);
    expect(store.getState().thinking).toBe(true);
    await vi.advanceTimersByTimeAsync(600);
    expect(await p).toBe('failed');
    expect(store.getState().thinking).toBe(false);
  });
});
