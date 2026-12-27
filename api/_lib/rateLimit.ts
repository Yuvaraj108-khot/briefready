interface Bucket {
  timestamps: number[];
}

const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 20;

const buckets = new Map<string, Bucket>();

/**
 * Simple best-effort in-memory sliding-window rate limiter per client key.
 * Adequate for a single serverless instance or local server demo; never logs text.
 */
export function checkRateLimit(
  clientKey: string,
  nowMs: number = Date.now(),
  maxRequests: number = MAX_REQUESTS_PER_WINDOW,
  windowMs: number = WINDOW_MS,
): { allowed: boolean; retryAfterSeconds: number } {
  const key = clientKey.trim() || "unknown";
  const cutoff = nowMs - windowMs;

  const bucket = buckets.get(key) ?? { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((ts) => ts > cutoff);

  if (bucket.timestamps.length >= maxRequests) {
    const oldest = bucket.timestamps[0];
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + windowMs - nowMs) / 1000),
    );
    buckets.set(key, bucket);
    return { allowed: false, retryAfterSeconds };
  }

  bucket.timestamps.push(nowMs);
  buckets.set(key, bucket);
  return { allowed: true, retryAfterSeconds: 0 };
}

export function resetRateLimitsForTests(): void {
  buckets.clear();
}
