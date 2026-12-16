/**
 * Soly's voice: reads tutor lines aloud with the browser's built-in speech
 * synthesis (no account, no key). Only OUR lesson text is spoken; nothing the
 * trainee says or types is sent anywhere, and the microphone is never used here.
 * When muted or when the device has no voice, lines still "take time" (based on
 * their length) so guided explanations keep a readable pace with captions.
 */
import { C } from './content';
import { START, getSettings, paced } from './ui/settings';

type Listener = (speaking: boolean, text: string) => void;
interface Job { text: string; resolve: () => void }

/** Language tag used when the device has no matching voice (the browser may still find one). */
const FALLBACK_LANG = C.lang === 'en' ? 'en-GB' : 'ar-SA';

const synth: SpeechSynthesis | undefined = typeof window !== 'undefined' ? window.speechSynthesis : undefined;
let voice: SpeechSynthesisVoice | null = null;
/** D-2: a trainer link `?mute=1` starts with Soly muted (nothing stored on the device). */
let muted = START.mute;
let busy = false;
let current: Job | null = null;
let gen = 0;
const queue: Job[] = [];
const listeners = new Set<Listener>();

function pickVoice() {
  const all = synth?.getVoices() ?? [];
  const mine = all.filter((v) => v.lang.toLowerCase().startsWith(C.lang));
  // Prefer a voice that runs on the device itself; in English prefer British, then any English voice.
  const pref = mine.filter((v) => v.lang.toLowerCase().replace('_', '-').startsWith(FALLBACK_LANG.toLowerCase()));
  voice = pref.find((v) => v.localService) ?? mine.find((v) => v.localService) ?? pref[0] ?? mine[0] ?? null;
}
if (synth) { pickVoice(); synth.addEventListener?.('voiceschanged', pickVoice); }

const emit = (speaking: boolean, text: string) => listeners.forEach((l) => l(speaking, text));
export function onVoice(l: Listener) { listeners.add(l); return () => { listeners.delete(l); }; }

/** Turn lesson text into something a voice reads naturally (units etc.). */
function forSpeech(text: string) {
  return C.ui.speech.reduce((t, [re, to]) => t.replace(re, to), text);
}

/** D-1: a slower voice speed also gives the caption more time (and a faster one less). */
const readingTime = (text: string) => paced(Math.max(1800, text.length * 60), getSettings().rate);

function pump() {
  if (busy) return;
  const job = queue.shift();
  if (!job) { emit(false, ''); return; }
  busy = true;
  current = job;
  emit(true, job.text);
  const mine = gen;
  let finished = false;
  const done = () => {
    if (finished || mine !== gen) return;
    finished = true;
    busy = false;
    current = null;
    job.resolve();
    pump();
  };
  if (muted || !synth) { setTimeout(done, readingTime(job.text)); return; }
  const u = new SpeechSynthesisUtterance(forSpeech(job.text));
  u.lang = voice?.lang ?? FALLBACK_LANG;
  if (voice) u.voice = voice;
  u.rate = getSettings().rate; // D-1: 0.8 / 1 / 1.2, chosen in the settings pop-over
  const started = performance.now();
  // No usable voice (or the browser refused): keep the reading pace with captions instead.
  const fallback = () => setTimeout(done, Math.max(0, readingTime(job.text) - (performance.now() - started)));
  u.onend = () => (performance.now() - started < 300 ? fallback() : done());
  u.onerror = fallback;
  synth.speak(u);
  // Some browsers never fire onend; never let the lesson get stuck.
  setTimeout(done, readingTime(job.text) * 2 + 4000);
}

/** Queue a line; resolves when it has been spoken (or skipped). */
export function speak(text: string): Promise<void> {
  return new Promise((resolve) => { queue.push({ text, resolve }); pump(); });
}

/** Stop talking now and drop anything queued (e.g. the trainee moved on). */
export function hush() {
  gen++;
  // Resolve everything so no lesson step waits forever.
  current?.resolve();
  current = null;
  queue.splice(0).forEach((j) => j.resolve());
  synth?.cancel();
  busy = false;
  emit(false, '');
}

export function setMuted(m: boolean) {
  muted = m;
  if (m) synth?.cancel();
}
export const isMuted = () => muted;
