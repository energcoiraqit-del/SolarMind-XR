import type { KeyValueStorage } from './storage';
import { TransportError, type LabTransport, type QueueItem } from './types';

export interface FlushResult {
  sent: number;
  dropped: number;
  remaining: number;
}

/**
 * Offline-first queue (adapted from packages/webxr-client). Items are kept on
 * the device and sent in order when a connection is available, so training
 * works the same with or without internet.
 */
export class OfflineQueue {
  private flushing: Promise<FlushResult> | null = null;

  constructor(
    private readonly storage: KeyValueStorage,
    private readonly key = 'solarmind.lab.telemetryQueue.v1',
    private readonly maxItems = 300,
  ) {}

  items(): QueueItem[] {
    try {
      const raw = this.storage.getItem(this.key);
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? (parsed as QueueItem[]) : [];
    } catch {
      return [];
    }
  }

  get size(): number {
    return this.items().length;
  }

  private save(items: QueueItem[]): void {
    if (items.length === 0) this.storage.removeItem(this.key);
    else this.storage.setItem(this.key, JSON.stringify(items));
  }

  /** Adds an item. When full, the oldest non-session events are dropped first. */
  enqueue(item: QueueItem): void {
    const items = [...this.items(), item];
    while (items.length > this.maxItems) {
      const i = items.findIndex((x) => x.kind !== 'session');
      items.splice(i < 0 ? 0 : i, 1);
    }
    this.save(items);
  }

  clear(): void {
    this.save([]);
  }

  /** Removes every queued item that matches (for example, all events of a refused session). */
  removeWhere(match: (item: QueueItem) => boolean): number {
    const items = this.items();
    const keep = items.filter((i) => !match(i));
    if (keep.length !== items.length) this.save(keep);
    return items.length - keep.length;
  }

  /** Replaces every queued item that matches with `fn(item)` (for example, to add a session's erase hash). */
  updateWhere(match: (item: QueueItem) => boolean, fn: (item: QueueItem) => QueueItem): number {
    const items = this.items();
    let n = 0;
    const next = items.map((i) => (match(i) ? (n++, fn(i)) : i));
    if (n > 0) this.save(next);
    return n;
  }

  /** Resolves when no flush is running (at once when idle). Never rejects. */
  async idle(): Promise<void> {
    if (this.flushing) await this.flushing.catch(() => undefined);
  }

  /**
   * Sends up to `batch` queued items in order. Stops at the first retryable
   * failure (for example, offline) and keeps the rest; drops items the server
   * rejects as invalid so they cannot block the queue forever. Concurrent
   * calls share one flush.
   */
  flush(transport: LabTransport, batch = 50): Promise<FlushResult> {
    if (!this.flushing) {
      this.flushing = this.doFlush(transport, batch).finally(() => {
        this.flushing = null;
      });
    }
    return this.flushing;
  }

  private async doFlush(transport: LabTransport, batch: number): Promise<FlushResult> {
    let sent = 0;
    let dropped = 0;
    for (let n = 0; n < batch; n++) {
      const items = this.items();
      const item = items[0];
      if (!item) break;
      try {
        await transport.send(item);
        sent++;
      } catch (error) {
        if (error instanceof TransportError && !error.retryable) dropped++;
        else break;
      }
      // Re-read so items added while sending are kept.
      const now = this.items();
      if (now.length > 0 && JSON.stringify(now[0]) === JSON.stringify(item)) this.save(now.slice(1));
    }
    return { sent, dropped, remaining: this.size };
  }
}
