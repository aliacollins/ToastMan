const rateMap = new Map<string, number[]>();

// Clean up old entries every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [key, timestamps] of rateMap) {
    const filtered = timestamps.filter((t) => now - t < 60_000);
    if (filtered.length === 0) {
      rateMap.delete(key);
    } else {
      rateMap.set(key, filtered);
    }
  }
}, 5 * 60_000);

/**
 * Sliding window rate limiter (in-memory).
 * Returns { allowed, remaining, resetIn }
 */
export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number = 60_000
): { allowed: boolean; remaining: number; resetMs: number } {
  const now = Date.now();
  const timestamps = rateMap.get(key) ?? [];

  // Remove timestamps outside the window
  const recent = timestamps.filter((t) => now - t < windowMs);

  if (recent.length >= maxRequests) {
    const oldestInWindow = recent[0];
    const resetMs = windowMs - (now - oldestInWindow);
    return { allowed: false, remaining: 0, resetMs };
  }

  recent.push(now);
  rateMap.set(key, recent);

  return {
    allowed: true,
    remaining: maxRequests - recent.length,
    resetMs: windowMs,
  };
}
