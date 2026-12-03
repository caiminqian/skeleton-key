import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { createRateLimiter, createMemoryRateLimitStore } from "../src/rate-limit";

/**
 * The single property-based test in the repository (per the hackathon scope
 * discipline): a fixed-window limiter must never accept more than `limit`
 * requests for one key inside one window, for any interleaving of clients and
 * any clock movement. The clock is injected, so this runs instantly.
 */
describe("rate limiter invariant (PBT)", () => {
  it("never accepts more than the quota in any window, for any request sequence", () => {
    const limit = 4;
    const windowMs = 1_000;

    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            key: fc.constantFrom("client-a", "client-b", "client-c"),
            deltaMs: fc.nat({ max: 400 }),
          }),
          { minLength: 1, maxLength: 120 },
        ),
        fc.integer({ min: 0, max: 10_000 }),
        (requests, startOffset) => {
          let now = startOffset;
          const limiter = createRateLimiter({
            limit,
            windowMs,
            clock: () => now,
            store: createMemoryRateLimitStore(),
          });

          const acceptedPerWindow = new Map<string, number>();

          for (const request of requests) {
            now += request.deltaMs;
            const result = limiter.check(request.key);

            if (result.allowed) {
              const windowStart = Math.floor(now / windowMs) * windowMs;
              const bucket = `${request.key}@${windowStart}`;
              const next = (acceptedPerWindow.get(bucket) ?? 0) + 1;
              acceptedPerWindow.set(bucket, next);
              expect(next).toBeLessThanOrEqual(limit);
            }

            expect(result.remaining).toBeGreaterThanOrEqual(0);
            expect(result.remaining).toBeLessThan(limit);
          }
        },
      ),
      { numRuns: 300 },
    );
  });

  it("resets the quota only after the window elapses", () => {
    let now = 0;
    const limiter = createRateLimiter({ limit: 2, windowMs: 1_000, clock: () => now });

    expect(limiter.check("a").allowed).toBe(true);
    expect(limiter.check("a").allowed).toBe(true);

    const rejected = limiter.check("a");
    expect(rejected.allowed).toBe(false);
    expect(rejected.retryAfterSeconds).toBeGreaterThan(0);

    now = 999;
    expect(limiter.check("a").allowed).toBe(false);

    now = 1_000;
    expect(limiter.check("a").allowed).toBe(true);
  });

  it("isolates clients from each other", () => {
    const limiter = createRateLimiter({ limit: 1, windowMs: 1_000, clock: () => 0 });

    expect(limiter.check("a").allowed).toBe(true);
    expect(limiter.check("a").allowed).toBe(false);
    expect(limiter.check("b").allowed).toBe(true);
  });
});
