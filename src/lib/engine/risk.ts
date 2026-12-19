import type { MemberLoad, Risk, Workspace } from '@/lib/types';
import { memberCapacity } from './capacity';
import { computeLoads } from './loads';

const fmt = (h: number) => `${Math.round(h * 10) / 10}h`;
const pctText = (l: MemberLoad) => (Number.isFinite(l.ratio) ? `${Math.round(l.ratio * 100)}% of their free time` : 'no free time left');
const pctShort = (l: MemberLoad) => (Number.isFinite(l.ratio) ? `${Math.round(l.ratio * 100)}%` : 'no free time left');

/** Is the plan going to make the deadline? Rules are checked in order; the first match wins and names the bottleneck. */
export function assessRisk(ws: Workspace, today: string): Risk {
  const open = ws.tasks.filter((t) => t.status !== 'done');
  const need = open.reduce((s, t) => s + t.estimatedHours, 0);
  const loads = computeLoads(ws, today);
  const have = loads.reduce((s, l) => s + l.capacity, 0);
  const nameOf = (id: string) => ws.members.find((m) => m.id === id)?.name ?? 'Someone';

  // 1. Deadline passed
  if (need > 0 && ws.project.deadline <= today) {
    return { status: 'will-miss', reason: `The deadline has passed with ${fmt(need)} of work left.` };
  }

  // 2. Not enough total time
  if (need > have) {
    return { status: 'will-miss', reason: `The plan needs ${fmt(need)} but the team has only ${fmt(have)} before the deadline.` };
  }

  // 3 & 4. Overloaded members
  const over = loads.filter((l) => l.level === 'over');
  for (const l of over) {
    const theirs = open.filter((t) => t.assigneeId === l.memberId);
    const movable = theirs.filter((t) => t.status === 'todo');
    const smallest = Math.min(...(movable.length ? movable : theirs).map((t) => t.estimatedHours));
    const someoneCanHelp = loads.some((o) => o.memberId !== l.memberId && o.remaining >= smallest);
    if (!someoneCanHelp) {
      return { status: 'will-miss', reason: `${nameOf(l.memberId)} is overloaded and no one has enough free time to take over their work.` };
    }
  }
  if (over.length) {
    const l = over[0];
    return { status: 'at-risk', reason: `${nameOf(l.memberId)} is overloaded (${pctText(l)}). Rebalance to fix.` };
  }

  // 5. A skill is a bottleneck
  for (const skill of [...new Set(open.map((t) => t.skill))]) {
    const demand = open.filter((t) => t.skill === skill).reduce((s, t) => s + t.estimatedHours, 0);
    const strong = ws.members.filter((m) => (m.skills[skill] ?? 0) >= 3);
    if (!strong.length) continue; // nobody is strong in it: the assignment reason already says so
    const capacity = strong.reduce((s, m) => s + memberCapacity(m, ws.project, today), 0);
    if (demand > capacity) {
      return { status: 'at-risk', reason: `${skill} work needs ${fmt(demand)} but members strong in ${skill} have only ${fmt(capacity)}.` };
    }
  }

  // 6. Someone close to their limit
  const near = loads.find((l) => l.level === 'near');
  if (near) return { status: 'at-risk', reason: `${nameOf(near.memberId)} is close to their limit (${pctShort(near)}).` };

  // 7. Unassigned work
  if (open.some((t) => t.assigneeId === null)) return { status: 'at-risk', reason: 'Some tasks are not assigned yet.' };

  return { status: 'on-track', reason: 'Everyone has enough time before the deadline.' };
}
