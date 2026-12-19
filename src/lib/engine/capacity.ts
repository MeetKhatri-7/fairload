import { daysInWindow } from '@/lib/dates';
import type { Member, Project } from '@/lib/types';

/** Hours the member can still work: from max(today, start) up to but not including the deadline, minus days away. */
export function memberCapacity(m: Member, p: Project, today: string): number {
  const from = today > p.startDate ? today : p.startDate;
  const away = new Set(m.unavailable);
  const workingDays = daysInWindow(from, p.deadline).filter((d) => !away.has(d)).length;
  return Math.max(0, m.hoursPerDay) * workingDays;
}
