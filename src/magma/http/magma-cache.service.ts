import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { MIN_POLL_INTERVAL_MS } from '../../config/configuration.js';

interface Entry {
  expiresAt: number;
  value?: unknown;
  error?: unknown;
}

/**
 * Cache in-memory + deduplikasi request bersamaan.
 * - TTL dipaksa >= 3 detik (tidak ada polling < 3 detik ke MAGMA).
 * - Error juga di-cache 3 detik agar kegagalan tidak memicu hammering.
 */
@Injectable()
export class MagmaCacheService implements OnModuleDestroy {
  private readonly store = new Map<string, Entry>();
  private readonly inflight = new Map<string, Promise<unknown>>();
  private readonly sweeper = setInterval(() => this.sweep(), 60_000);

  constructor() {
    this.sweeper.unref();
  }

  async wrap<T>(key: string, ttlMs: number, loader: () => Promise<T>): Promise<T> {
    const ttl = Math.max(ttlMs, MIN_POLL_INTERVAL_MS);
    const hit = this.store.get(key);
    if (hit && hit.expiresAt > Date.now()) {
      if (hit.error) throw hit.error;
      return hit.value as T;
    }

    const running = this.inflight.get(key);
    if (running) return running as Promise<T>;

    const p = loader()
      .then((value) => {
        this.store.set(key, { value, expiresAt: Date.now() + ttl });
        return value;
      })
      .catch((error) => {
        this.store.set(key, { error, expiresAt: Date.now() + MIN_POLL_INTERVAL_MS });
        throw error;
      })
      .finally(() => this.inflight.delete(key));

    this.inflight.set(key, p);
    return p;
  }

  private sweep() {
    const now = Date.now();
    for (const [k, v] of this.store) if (v.expiresAt <= now) this.store.delete(k);
  }

  onModuleDestroy() {
    clearInterval(this.sweeper);
  }
  
}

export interface PublicRawResponse {
  body: Buffer;
  contentType: string;
  status: number;
}