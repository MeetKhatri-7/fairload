/** A simple fixed-window limiter kept in memory (best effort on serverless: per warm instance). */
export function createRateLimiter(limit: number, windowMs: number) {
  const hits = new Map<string, { start: number; count: number }>();
  return function allow(key: string, now: number = Date.now()): boolean {
    const entry = hits.get(key);
    if (!entry || now - entry.start > windowMs) {
      hits.set(key, { start: now, count: 1 });
      if (hits.size > 5000) hits.clear(); // keep memory bounded
      return true;
    }
    entry.count += 1;
    return entry.count <= limit;
  };
}
