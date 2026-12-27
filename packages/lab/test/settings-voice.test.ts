/**
 * D-1 (14/12/2026): Soly's voice speed from the settings pop-over reaches the browser's speech synthesis.
 * A fake speechSynthesis stands in for the browser (Node only).
 */
import { afterAll, describe, expect, it, vi } from 'vitest';

const spoken: { text: string; rate: number }[] = [];
class FakeUtterance { text: string; rate = 1; lang = ''; voice: unknown = null; onend: (() => void) | null = null; onerror: (() => void) | null = null; constructor(t: string) { this.text = t; } }
const synth = { getVoices: () => [], speak: (u: FakeUtterance) => { spoken.push({ text: u.text, rate: u.rate }); u.onend?.(); }, cancel: () => {} };
vi.stubGlobal('window', { speechSynthesis: synth });
vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance);
afterAll(() => { vi.unstubAllGlobals(); });

describe('voice speed', () => {
  it('each line is spoken at the chosen rate', async () => {
    vi.useFakeTimers();
    const { resetSettings, setSetting } = await import('../src/ui/settings');
    const voice = await import('../src/voice');
    setSetting('rate', 0.8);
    const a = voice.speak('one');
    await vi.runAllTimersAsync();
    await a;
    setSetting('rate', 1.2);
    const b = voice.speak('two');
    await vi.runAllTimersAsync();
    await b;
    vi.useRealTimers();
    resetSettings();
    expect(spoken.map((s) => s.rate)).toEqual([0.8, 1.2]);
  });
});
