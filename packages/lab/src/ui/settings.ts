/**
 * 14/12/2026 (docs/ACCESSIBILITY.md decisions D-1, D-2, D-3): learner settings for this browser tab only.
 *
 * - D-1: caption size (normal / large / larger), Soly's voice speed (0.8 / 1 / 1.2) and «keep the caption until the
 *   next line» (follows Mute by itself until the learner changes it).
 * - D-2: a trainer link `?mute=1` starts the lab with Soly muted (for a screen-reader learner's device).
 * - D-3: «Comfort» = the same behaviour as the system "reduce motion" setting (jump instead of glide, 30° snap turn,
 *   field of view ≤ 75°); a trainer link `?comfort=1` turns it on from the start.
 *
 * Nothing is stored on the device (no localStorage, no cookie): the values live in memory and go back to the
 * defaults (including the link switches) at «End session». Pure module: no DOM access at import time except
 * reading the address once, safe in Node tests.
 */
import { useSyncExternalStore } from 'react';

export type CaptionSize = 'normal' | 'large' | 'larger';
export const CAPTION_SIZES: readonly CaptionSize[] = ['normal', 'large', 'larger'];
export const VOICE_RATES = [0.8, 1, 1.2] as const;
export type VoiceRate = (typeof VOICE_RATES)[number];

export interface Settings {
  size: CaptionSize;
  rate: VoiceRate;
  /** null = not chosen by the learner: the caption is kept exactly while Soly is muted. */
  hold: boolean | null;
  comfort: boolean;
}

/** Trainer link switches (D-2, D-3): `?mute=1`, `?comfort=1` (also `true` / `on`). Exported for tests. */
export function linkFlags(search: string | undefined): { mute: boolean; comfort: boolean } {
  let q: URLSearchParams;
  try { q = new URLSearchParams(search ?? ''); } catch { return { mute: false, comfort: false }; }
  const on = (k: string) => ['1', 'true', 'on', 'yes'].includes((q.get(k) ?? '').trim().toLowerCase());
  return { mute: on('mute'), comfort: on('comfort') };
}

/** Read once at start (the link a trainer opened). */
export const START = linkFlags(globalThis.location?.search);

export const defaults = (): Settings => ({ size: 'normal', rate: 1, hold: null, comfort: START.comfort });

let current: Settings = defaults();
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

export const getSettings = (): Settings => current;
export function setSetting<K extends keyof Settings>(k: K, v: Settings[K]) {
  if (current[k] === v) return;
  current = { ...current, [k]: v };
  emit();
}
/** «End session»: back to the defaults (the trainer's link switches stay, they belong to the device's link). */
export function resetSettings() {
  current = defaults();
  emit();
}
export function onSettings(f: () => void): () => void {
  subs.add(f);
  return () => { subs.delete(f); };
}
export function useSettings<T>(sel: (s: Settings) => T): T {
  const get = () => sel(current);
  return useSyncExternalStore(onSettings, get, get);
}

/** D-1: is the caption kept on screen after the line ends? Learner's choice, else on exactly while muted. */
export const holdCaption = (s: Pick<Settings, 'hold'>, muted: boolean): boolean => s.hold ?? muted;

/** Reading time scales with the voice speed (a slower voice gives captions more time). */
export const paced = (ms: number, rate: number): number => Math.round(ms / (rate > 0 ? rate : 1));
