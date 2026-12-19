import { describe, expect, it } from 'vitest';
import { memberCapacity } from './capacity';
import { daysInWindow } from '@/lib/dates';
import { makeMember } from './test-helpers';

const proj = { title: 'P', description: 'D', startDate: '2026-12-19', deadline: '2026-12-24' };

describe('memberCapacity', () => {
  it('counts days from today up to but not including the deadline', () =>
    expect(memberCapacity(makeMember({ hoursPerDay: 3 }), proj, '2026-12-19')).toBe(15));
  it('subtracts unavailable days', () =>
    expect(memberCapacity(makeMember({ hoursPerDay: 3, unavailable: ['2026-12-20', '2026-12-21'] }), proj, '2026-12-19')).toBe(9));
  it('ignores unavailable days outside the window', () =>
    expect(memberCapacity(makeMember({ hoursPerDay: 3, unavailable: ['2026-12-30'] }), proj, '2026-12-19')).toBe(15));
  it('is 0 when the deadline is today', () =>
    expect(memberCapacity(makeMember(), { ...proj, deadline: '2026-12-19' }, '2026-12-19')).toBe(0));
  it('is 0 when the deadline is past', () =>
    expect(memberCapacity(makeMember(), { ...proj, deadline: '2026-12-10' }, '2026-12-19')).toBe(0));
  it('counts from today when today is after startDate', () =>
    expect(memberCapacity(makeMember({ hoursPerDay: 3 }), proj, '2026-12-22')).toBe(6));
  it('counts from startDate when the project starts in the future', () =>
    expect(memberCapacity(makeMember({ hoursPerDay: 3 }), { ...proj, startDate: '2026-12-22' }, '2026-12-19')).toBe(6));
});

describe('daysInWindow', () => {
  it('does not shift across DST or time zones', () =>
    expect(daysInWindow('2026-03-28', '2026-04-01')).toEqual(['2026-03-28', '2026-03-29', '2026-03-30', '2026-03-31']));
  it('is empty when the window is empty or reversed', () => {
    expect(daysInWindow('2026-12-19', '2026-12-19')).toEqual([]);
    expect(daysInWindow('2026-12-20', '2026-12-19')).toEqual([]);
  });
});
