import type { KeyValueStorage } from './storage';
import { TransportError, type ImpactTransport, type ResultInfo, type SessionInfo } from './types';

export type QueueItem = { kind: 'session'; payload: SessionInfo } | { kind: 'result'; payload: ResultInfo };

export interface FlushResult {
  sent: number;
  dropped: number;
  remaining: number;
}

/**
 * Offline-first queue for anonymous statistics. Items are persisted on the
 * device and sent in order when a connection is available, so training works
 * the same with or without internet.
 */
export class OfflineQueue {
  private flushing: Promise<FlushResult> | null = null;

  constructor(
    private readonly storage: KeyValueStorage,
    private readonly key = 'solarmind.impactQueue.v1',
    private readonly maxItems = 200,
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

  enqueue(item: QueueItem): void {
    this.save([...this.items(), item].slice(-this.maxItems));
  }

  clear(): void {
    this.save([]);
  }

  /**
   * Sends queued items in order. Stops at the first retryable failure
   * (for example, offline) and keeps the rest; drops items the server rejects
   * as invalid so they cannot block the queue forever. Concurrent calls share
   * one flush.
   */
  flush(transport: ImpactTransport): Promise<FlushResult> {
    if (!this.flushing) {
      this.flushing = this.doFlush(transport).finally(() => {
        this.flushing = null;
      });
    }
    return this.flushing;
  }

  /** Resolves when no flush is running (an item being sent has either reached the server or stayed queued). */
  async idle(): Promise<void> {
    if (this.flushing) await this.flushing;
  }

  private async doFlush(transport: ImpactTransport): Promise<FlushResult> {
    let sent = 0;
    let dropped = 0;
    let items = this.items();
    while (items.length > 0) {
      const item = items[0]!;
      try {
        if (item.kind === 'session') await transport.registerSession(item.payload);
        else await transport.recordResult(item.payload);
        sent++;
      } catch (error) {
        if (error instanceof TransportError && !error.retryable) {
          dropped++;
        } else {
          break;
        }
      }
      items = items.slice(1);
      this.save(items);
    }
    return { sent, dropped, remaining: items.length };
  }
}
