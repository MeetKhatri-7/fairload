import { describe, expect, it } from 'vitest';
import { addDays, daysBetween, daysInWindow, isIsoDate } from './dates';

describe('date helpers with bad input (review: empty deadline crashed the dashboard)', () => {
  it('addDays returns the input unchanged for an empty or invalid date instead of throwing', () => {
    expect(addDays('', -1)).toBe('');
    expect(addDays('not-a-date', 1)).toBe('not-a-date');
  });
  it('daysInWindow is empty for invalid dates', () => expect(daysInWindow('', '2026-12-24')).toEqual([]));
  it('daysBetween is 0 for invalid dates', () => expect(daysBetween('2026-12-19', '')).toBe(0));
  it('isIsoDate accepts only real YYYY-MM-DD dates', () => {
    expect(isIsoDate('2026-12-19')).toBe(true);
    expect(isIsoDate('')).toBe(false);
    expect(isIsoDate('2026-13-40')).toBe(false);
  });
});
