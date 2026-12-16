/**
 * Per-device learning progress (best mastery score per scenario).
 *
 * This is a local convenience only. It is wrapped in try/catch because
 * storage can be unavailable (private browsing, blocked site data), and the
 * app works without it. Public impact data will come from the stage 4 backend.
 */
const KEY = 'solarmind.progress.v1';

export type ProgressRecord = Record<string, { best: number; completed: boolean }>;

export function loadProgress(): ProgressRecord {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as ProgressRecord) : {};
  } catch {
    return {};
  }
}

export function saveProgress(record: ProgressRecord): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(record));
  } catch {
    // Ignore: progress simply is not remembered on this device.
  }
}

/** Average mastery over scenarios the trainee has attempted, including the live session. */
export function overallMastery(record: ProgressRecord, liveScenarioId: string, liveMastery: number): number {
  const merged: Record<string, number> = {};
  for (const [id, entry] of Object.entries(record)) merged[id] = entry.best;
  merged[liveScenarioId] = Math.max(merged[liveScenarioId] ?? 0, liveMastery);
  const attempted = Object.values(merged).filter((v) => v > 0);
  if (attempted.length === 0) return 0;
  return Math.round(attempted.reduce((a, b) => a + b, 0) / attempted.length);
}
