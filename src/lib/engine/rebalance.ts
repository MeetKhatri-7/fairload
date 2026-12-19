import type { Move, Priority, RiskStatus, Task, Workspace } from '@/lib/types';
import { assignAll, refreshReasons } from './assign';
import { computeLoads } from './loads';
import { assessRisk } from './risk';

const LABEL: Record<RiskStatus, string> = { 'on-track': 'On track', 'at-risk': 'At risk', 'will-miss': 'Will miss' };
const PRIORITY_RANK: Record<Priority, number> = { low: 0, medium: 1, high: 2 };

/**
 * Applies a team change (availability, hours, skills, or a removed member) with the fewest moves:
 * only work that no longer fits is taken off people, then placed with the same fair scoring.
 * riskBefore = what the change would do with no rebalance; riskAfter = after the rebalance.
 */
export function applyTeamChange(prev: Workspace, next: Workspace, today: string): Workspace {
  const memberIds = new Set(next.members.map((m) => m.id));
  const riskBefore = assessRisk({ ...next, tasks: next.tasks.map((t) => (t.assigneeId && !memberIds.has(t.assigneeId) && t.status !== 'done' ? { ...t, assigneeId: null } : t)) }, today).status;

  // 1. Open tasks of removed members lose their assignee.
  let tasks: Task[] = next.tasks.map((t) =>
    t.status !== 'done' && t.assigneeId !== null && !memberIds.has(t.assigneeId) ? { ...t, assigneeId: null } : t,
  );

  // 2a. Todo work given to someone who no longer has the skill, while a teammate does, is freed.
  const unassign = new Set<string>();
  const levelOf = (memberId: string, skill: string) => next.members.find((m) => m.id === memberId)?.skills[skill] ?? 0;
  for (const t of tasks) {
    if (t.status !== 'todo' || !t.assigneeId) continue;
    if (levelOf(t.assigneeId, t.skill) === 0 && next.members.some((m) => (m.skills[t.skill] ?? 0) > 0)) unassign.add(t.id);
  }

  // 2b. Take work off anyone now over capacity: todo work first (lowest priority, then smallest),
  //     then in-progress work if that is still not enough.
  const free = (ts: Task[]) => ts.map((t) => (unassign.has(t.id) ? { ...t, assigneeId: null } : t));
  for (const load of computeLoads({ ...next, tasks: free(tasks) }, today)) {
    if (load.level !== 'over') continue;
    const theirs = tasks.filter((t) => t.assigneeId === load.memberId && t.status !== 'done' && !unassign.has(t.id));
    const byLeastImportant = (a: Task, b: Task) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || a.estimatedHours - b.estimatedHours;
    const candidates = [
      ...theirs.filter((t) => t.status === 'todo').sort(byLeastImportant),
      ...theirs.filter((t) => t.status === 'doing').sort(byLeastImportant),
    ];
    let assigned = load.assigned;
    for (const t of candidates) {
      if (assigned <= load.capacity && load.capacity > 0) break;
      unassign.add(t.id);
      assigned -= t.estimatedHours;
    }
  }
  tasks = free(tasks);

  // 3. Place the freed work fairly; everything else stays put.
  tasks = assignAll({ ...next, tasks }, today, { keepExisting: true });
  const placed = new Set(tasks.filter((t) => unassign.has(t.id) || !memberIds.has(t.assigneeId ?? '')).map((t) => t.id));
  tasks = refreshReasons({ ...next, tasks }, today, new Set(tasks.filter((t) => !placed.has(t.id)).map((t) => t.id)));

  // 4. Summarise what changed.
  const prevAssignee = new Map(prev.tasks.map((t) => [t.id, t.assigneeId]));
  const moves: Move[] = tasks
    .filter((t) => prevAssignee.has(t.id) && prevAssignee.get(t.id) !== t.assigneeId)
    .map((t) => ({ taskId: t.id, taskTitle: t.title, hours: t.estimatedHours, fromId: prevAssignee.get(t.id) ?? null, toId: t.assigneeId }));

  const result: Workspace = { ...next, tasks };
  const riskAfter = assessRisk(result, today).status;
  const hours = Math.round(moves.reduce((s, m) => s + m.hours, 0) * 10) / 10;
  const note = moves.length
    ? `Moved ${moves.length} task${moves.length === 1 ? '' : 's'} (${hours}h). Deadline: ${LABEL[riskBefore]} → ${LABEL[riskAfter]}.`
    : 'No changes needed — the plan still fits.';

  return { ...result, lastChange: { moves, riskBefore, riskAfter, note } };
}
