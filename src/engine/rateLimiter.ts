export interface IpRateLimiterOptions {
  windowMs: number;
  maxRequests: number;
  maxBuckets?: number;
}

export interface IpRateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export interface IpRateLimiter {
  consume: (ip: string, now?: number) => IpRateLimitResult;
  reset: () => void;
}

export function createIpRateLimiter(options: IpRateLimiterOptions): IpRateLimiter {
  const windowMs = Math.max(1_000, Math.floor(options.windowMs));
  const maxRequests = Math.max(1, Math.floor(options.maxRequests));
  const maxBuckets = Math.max(64, Math.floor(options.maxBuckets ?? 5_000));

  const buckets = new Map<string, number[]>();

  const pruneOldestIfFull = (now: number) => {
    if (buckets.size < maxBuckets) return;
    const cutoff = now - windowMs;
    for (const [key, timestamps] of buckets) {
      const fresh = timestamps.filter((t) => t > cutoff);
      if (fresh.length === 0) {
        buckets.delete(key);
      } else {
        buckets.set(key, fresh);
      }
      if (buckets.size < maxBuckets) return;
    }
    const firstKey = buckets.keys().next().value;
    if (firstKey !== undefined) {
      buckets.delete(firstKey);
    }
  };

  return {
    consume(ip: string, now = Date.now()): IpRateLimitResult {
      const key = (ip || 'unknown').trim().slice(0, 128) || 'unknown';
      const cutoff = now - windowMs;
      const existing = buckets.get(key) ?? [];
      const active = existing.filter((ts) => ts > cutoff);

      if (active.length >= maxRequests) {
        buckets.set(key, active);
        const oldest = active[0] ?? now;
        const retryAfterMs = Math.max(1_000, oldest + windowMs - now);
        return {
          allowed: false,
          remaining: 0,
          retryAfterSeconds: Math.ceil(retryAfterMs / 1_000),
        };
      }

      if (!buckets.has(key)) {
        pruneOldestIfFull(now);
      }
      active.push(now);
      buckets.set(key, active);

      return {
        allowed: true,
        remaining: Math.max(0, maxRequests - active.length),
        retryAfterSeconds: 0,
      };
    },

    reset() {
      buckets.clear();
    },
  };
}
