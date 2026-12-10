export interface RateLimitConfig {
  windowMs: number;
  maxRequests: number;
}

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
}

interface BucketEntry {
  count: number;
  resetAt: number;
}

const globalRateStore = globalThis as unknown as {
  __rateLimitBuckets?: Map<string, BucketEntry>;
};

function getBuckets(): Map<string, BucketEntry> {
  if (!globalRateStore.__rateLimitBuckets) {
    globalRateStore.__rateLimitBuckets = new Map<string, BucketEntry>();
  }
  return globalRateStore.__rateLimitBuckets;
}

/**
 * Fixed-window rate limiter suitable for Vercel serverless warm instances and local testing.
 * Periodically prunes expired keys to avoid unbounded memory growth.
 */
export function checkRateLimit(
  key: string,
  config: RateLimitConfig,
  nowMs: number = Date.now(),
): RateLimitResult {
  const buckets = getBuckets();

  if (buckets.size > 5000) {
    for (const [k, entry] of buckets.entries()) {
      if (entry.resetAt <= nowMs) {
        buckets.delete(k);
      }
    }
  }

  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= nowMs) {
    const resetAt = nowMs + config.windowMs;
    buckets.set(key, { count: 1, resetAt });
    return {
      allowed: true,
      limit: config.maxRequests,
      remaining: Math.max(0, config.maxRequests - 1),
      resetAt,
    };
  }

  if (existing.count >= config.maxRequests) {
    return {
      allowed: false,
      limit: config.maxRequests,
      remaining: 0,
      resetAt: existing.resetAt,
    };
  }

  existing.count += 1;
  return {
    allowed: true,
    limit: config.maxRequests,
    remaining: Math.max(0, config.maxRequests - existing.count),
    resetAt: existing.resetAt,
  };
}

/**
 * Clears in-memory rate limit buckets (intended for unit tests).
 */
export function resetRateLimitStore(): void {
  getBuckets().clear();
}

export const RATE_LIMIT_PRESETS = {
  appApi: { windowMs: 60_000, maxRequests: 120 },
  adminApi: { windowMs: 60_000, maxRequests: 60 },
  authSensitive: { windowMs: 60_000, maxRequests: 20 },
} as const satisfies Record<string, RateLimitConfig>;
