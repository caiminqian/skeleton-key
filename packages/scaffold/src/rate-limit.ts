/**
 * Fixed-window rate limiter with an injected clock and pluggable store.
 *
 * The clock is injected so tests can advance time without sleeping. The
 * default store is process-local; a single-container deployment only needs
 * that. A database-backed store can be supplied without changing callers.
 */

export interface RateLimitStore {
  get(clientKey: string, windowStart: number): number;
  set(clientKey: string, windowStart: number, value: number): void;
}

export interface RateLimiterOptions {
  /** Maximum number of accepted requests per key per window. Must be > 0. */
  limit: number;
  /** Window length in milliseconds. Must be > 0. */
  windowMs: number;
  /** Injectable clock, milliseconds since epoch. Defaults to Date.now. */
  clock?: () => number;
  /** Optional backing store. Defaults to an in-memory store. */
  store?: RateLimitStore;
}

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  /** Epoch milliseconds at which the current window ends. */
  resetAt: number;
  /** Seconds a caller should wait before retrying (0 when allowed). */
  retryAfterSeconds: number;
}

export interface RateLimiter {
  check(clientKey: string): RateLimitResult;
  peek(clientKey: string): { used: number; remaining: number; resetAt: number };
}

export function createMemoryRateLimitStore(): RateLimitStore {
  const windows = new Map<string, Map<number, number>>();

  return {
    get(clientKey, windowStart) {
      return windows.get(clientKey)?.get(windowStart) ?? 0;
    },
    set(clientKey, windowStart, value) {
      const perKey = windows.get(clientKey) ?? new Map<number, number>();
      perKey.set(windowStart, value);

      // Drop windows that can no longer be reached by a monotonic clock.
      for (const start of perKey.keys()) {
        if (start < windowStart - 1) {
          perKey.delete(start);
        }
      }

      windows.set(clientKey, perKey);
    },
  };
}

export function createRateLimiter(options: RateLimiterOptions): RateLimiter {
  const { limit, windowMs, clock = Date.now, store = createMemoryRateLimitStore() } = options;

  if (!Number.isInteger(limit) || limit <= 0) {
    throw new Error("rate limiter limit must be a positive integer");
  }
  if (!Number.isFinite(windowMs) || windowMs <= 0) {
    throw new Error("rate limiter windowMs must be a positive number");
  }

  function windowFor(now: number): number {
    return Math.floor(now / windowMs) * windowMs;
  }

  return {
    check(clientKey) {
      const windowStart = windowFor(clock());
      const resetAt = windowStart + windowMs;
      const used = store.get(clientKey, windowStart);

      if (used >= limit) {
        return {
          allowed: false,
          limit,
          remaining: 0,
          resetAt,
          retryAfterSeconds: Math.max(1, Math.ceil((resetAt - clock()) / 1000)),
        };
      }

      store.set(clientKey, windowStart, used + 1);

      return {
        allowed: true,
        limit,
        remaining: limit - used - 1,
        resetAt,
        retryAfterSeconds: 0,
      };
    },

    peek(clientKey) {
      const windowStart = windowFor(clock());
      const used = store.get(clientKey, windowStart);

      return {
        used,
        remaining: Math.max(0, limit - used),
        resetAt: windowStart + windowMs,
      };
    },
  };
}
