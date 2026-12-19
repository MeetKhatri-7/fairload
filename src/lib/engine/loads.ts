import type { MemberLoad, Workspace } from '@/lib/types';
import { memberCapacity } from './capacity';

export const NEAR_LIMIT = 0.85;

export function computeLoads(ws: Workspace, today: string): MemberLoad[] {
  return ws.members.map((m) => {
    const capacity = memberCapacity(m, ws.project, today);
    const assigned = ws.tasks
      .filter((t) => t.assigneeId === m.id && t.status !== 'done')
      .reduce((sum, t) => sum + t.estimatedHours, 0);
    const ratio = capacity === 0 ? (assigned > 0 ? Infinity : 0) : assigned / capacity;
    const level = ratio > 1 ? 'over' : ratio >= NEAR_LIMIT ? 'near' : 'ok';
    return { memberId: m.id, capacity, assigned, remaining: Math.max(0, capacity - assigned), ratio, level };
  });
}
