import type { Request } from 'express';
import { ApiError } from './errors.ts';

/** Once this many clients are tracked, expired windows are swept on the next request. */
const SWEEP_AT = 1000;

/**
 * Small fixed-window limiter, per client IP, to slow down password guessing and spam.
 * In-memory, so it suits a single local server; a hosted API would use a shared store.
 */
export function rateLimit(max: number, windowMs: number, clock: () => number = Date.now) {
  const hits = new Map<string, { count: number; reset: number }>();

  function check(req: Pick<Request, 'ip'>) {
    const now = clock();
    if (hits.size >= SWEEP_AT) {
      for (const [key, entry] of hits) if (entry.reset <= now) hits.delete(key);
    }
    const key = req.ip ?? 'unknown';
    const entry = hits.get(key);
    if (!entry || entry.reset <= now) hits.set(key, { count: 1, reset: now + windowMs });
    else if (++entry.count > max) throw new ApiError(429, 'rate_limited', 'Too many attempts. Try again shortly.');
  }

  /** Number of clients currently tracked (for tests). */
  check.tracked = () => hits.size;
  return check;
}
