/**
 * In-memory rate limiter.
 * Works on a single-server deployment (Hetzner VPS).
 * Replace with Redis-based limiter for multi-instance deployments.
 */

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const store = new Map<string, RateLimitEntry>();

// Clean up expired entries every 5 minutes
if (typeof setInterval !== 'undefined') {
  setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of store.entries()) {
      if (entry.resetAt < now) store.delete(key);
    }
  }, 5 * 60 * 1000);
}

export interface RateLimitOptions {
  /** Max requests allowed in the window */
  limit: number;
  /** Window duration in seconds */
  windowSec: number;
}

/**
 * Returns { success: true } if under limit, { success: false, retryAfter } if exceeded.
 * key should be something like `login:${ip}` or `register:${ip}`.
 */
export function rateLimit(
  key: string,
  options: RateLimitOptions
): { success: boolean; retryAfter?: number } {
  const now = Date.now();
  const windowMs = options.windowSec * 1000;
  const entry = store.get(key);

  if (!entry || entry.resetAt < now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return { success: true };
  }

  if (entry.count >= options.limit) {
    return { success: false, retryAfter: Math.ceil((entry.resetAt - now) / 1000) };
  }

  entry.count += 1;
  return { success: true };
}

/**
 * Convenience: extract real IP from Next.js request headers.
 */
export function getIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return req.headers.get('x-real-ip') ?? 'unknown';
}
