import { describe, expect, it } from 'vitest';
import { createRateLimiter } from './rate-limit';

describe('createRateLimiter', () => {
  it('allows up to the limit per window, then blocks', () => {
    const allow = createRateLimiter(3, 60_000);
    expect([1, 2, 3, 4].map(() => allow('ip1', 1000))).toEqual([true, true, true, false]);
  });
  it('counts each key separately', () => {
    const allow = createRateLimiter(1, 60_000);
    expect(allow('a', 0)).toBe(true);
    expect(allow('b', 0)).toBe(true);
    expect(allow('a', 0)).toBe(false);
  });
  it('allows again after the window passes', () => {
    const allow = createRateLimiter(1, 60_000);
    allow('a', 0);
    expect(allow('a', 60_001)).toBe(true);
  });
});
