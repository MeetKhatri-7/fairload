import type { Member, Priority, Task, Workspace } from '@/lib/types';
import { memberCapacity } from './capacity';

const PRIORITY_RANK: Record<Priority, number> = { high: 0, medium: 1, low: 2 };

/** Weight per skill level (0–5). */
const SKILL_WEIGHT = 10;
/** Weight on projected load ratio: high enough that a 5/5 specialist doesn't take everything. */
const LOAD_WEIGHT = 60;
/** Penalty for pushing someone over 100% of their free time. */
const OVER_PENALTY = 100;

function byPriorityThenSize(a: { t: Task; i: number }, b: { t: Task; i: number }): number {
  return (
    PRIORITY_RANK[a.t.priority] - PRIORITY_RANK[b.t.priority] ||
    b.t.estimatedHours - a.t.estimatedHours ||
    a.i - b.i
  );
}

/** Dependencies first (Kahn's algorithm); among ready tasks: priority, then bigger first, then original order. Cycles never hang. */
export function orderTasks(tasks: Task[]): Task[] {
  const ids = new Set(tasks.map((t) => t.id));
  const items = tasks.map((t, i) => ({ t, i, deps: new Set(t.dependsOn.filter((d) => ids.has(d) && d !== t.id)) }));
  const placed = new Set<string>();
  const out: Task[] = [];
  let remaining = items;

  while (remaining.length) {
    const ready = remaining.filter((x) => [...x.deps].every((d) => placed.has(d)));
    // On a cycle nothing is ready: take the best remaining task anyway.
    const next = (ready.length ? ready : remaining).sort(byPriorityThenSize)[0];
    out.push(next.t);
    placed.add(next.t.id);
    remaining = remaining.filter((x) => x !== next);
  }
  return out;
}

const roundHalf = (n: number) => Math.round(n * 2) / 2;
const level = (m: Member, skill: string) => m.skills[skill] ?? 0;

/**
 * Assigns every open (not done) task to the best member by skill and remaining free time.
 * With keepExisting, tasks that already have a valid assignee stay where they are and count toward that member's load.
 */
export function assignAll(ws: Workspace, today: string, opts: { keepExisting?: boolean } = {}): Task[] {
  const members = ws.members;
  const memberIds = new Set(members.map((m) => m.id));
  const capacity = new Map(members.map((m) => [m.id, memberCapacity(m, ws.project, today)]));
  const assigned = new Map(members.map((m) => [m.id, 0]));

  const keeps = (t: Task) => t.status === 'done' || (!!opts.keepExisting && t.assigneeId !== null && memberIds.has(t.assigneeId));

  for (const t of ws.tasks) {
    if (t.status !== 'done' && keeps(t)) assigned.set(t.assigneeId!, assigned.get(t.assigneeId!)! + t.estimatedHours);
  }

  const result = new Map<string, Task>();
  if (members.length === 0) return ws.tasks.map((t) => (keeps(t) ? t : { ...t, assigneeId: null, reason: '' }));

  const ratioOf = (id: string, extra = 0) => {
    const cap = capacity.get(id)!;
    const load = assigned.get(id)! + extra;
    return cap === 0 ? (load > 0 ? Infinity : 0) : load / cap;
  };
  const freeOf = (id: string) => capacity.get(id)! - assigned.get(id)!;

  for (const task of orderTasks(ws.tasks.filter((t) => !keeps(t)))) {
    const h = task.estimatedHours;
    const nobodyHasSkill = members.every((m) => level(m, task.skill) === 0);

    let best: Member;
    if (nobodyHasSkill) {
      best = members.reduce((a, b) => (freeOf(b.id) > freeOf(a.id) ? b : a));
    } else {
      const score = (m: Member) => {
        const projected = ratioOf(m.id, h);
        return SKILL_WEIGHT * level(m, task.skill) - LOAD_WEIGHT * Math.min(projected, 3) - (projected > 1 ? OVER_PENALTY : 0);
      };
      best = members.reduce((a, b) => {
        const diff = score(b) - score(a);
        if (diff !== 0) return diff > 0 ? b : a;
        return ratioOf(b.id) < ratioOf(a.id) ? b : a;
      });
    }

    const lvl = level(best, task.skill);
    const over = ratioOf(best.id, h) > 1;
    const freeAfter = roundHalf(Math.max(0, freeOf(best.id) - h));

    let reason: string;
    if (over) {
      reason = `Over capacity — no one has enough free time for this (${task.skill} ${lvl}/5)`;
    } else if (nobodyHasSkill) {
      reason = `No one on the team has ${task.skill} — given to ${best.name}, who has the most free time (${freeAfter}h left)`;
    } else {
      const strongest = !members.some((m) => m.id !== best.id && freeOf(m.id) > 0 && level(m, task.skill) > lvl);
      reason = `${strongest ? `Strongest available in ${task.skill} · ` : ''}${task.skill} ${lvl}/5 · ${freeAfter}h free after this`;
    }

    assigned.set(best.id, assigned.get(best.id)! + h);
    result.set(task.id, { ...task, assigneeId: best.id, reason });
  }

  return ws.tasks.map((t) => result.get(t.id) ?? t);
}

/**
 * Rewrites the "why" of every open, assigned task from the current team and loads,
 * so reasons stay true after skills or free time change.
 */
export function refreshReasons(ws: Workspace, today: string, onlyIds?: Set<string>): Task[] {
  const capacity = new Map(ws.members.map((m) => [m.id, memberCapacity(m, ws.project, today)]));
  const assigned = new Map(ws.members.map((m) => [m.id, 0]));
  for (const t of ws.tasks) if (t.status !== 'done' && t.assigneeId && assigned.has(t.assigneeId)) assigned.set(t.assigneeId, assigned.get(t.assigneeId)! + t.estimatedHours);
  const free = (id: string) => capacity.get(id)! - assigned.get(id)!;

  return ws.tasks.map((t) => {
    if (t.status === 'done' || !t.assigneeId || !capacity.has(t.assigneeId) || (onlyIds && !onlyIds.has(t.id))) return t;
    const m = ws.members.find((x) => x.id === t.assigneeId)!;
    const lvl = level(m, t.skill);
    const left = roundHalf(Math.max(0, free(m.id)));
    let reason: string;
    if (free(m.id) < 0) reason = `Over capacity — no one has enough free time for this (${t.skill} ${lvl}/5)`;
    else if (ws.members.every((x) => level(x, t.skill) === 0)) reason = `No one on the team has ${t.skill} — given to ${m.name}, who has time for it (${left}h left)`;
    else {
      const strongest = !ws.members.some((x) => x.id !== m.id && free(x.id) > 0 && level(x, t.skill) > lvl);
      reason = `${strongest ? `Strongest available in ${t.skill} · ` : ''}${t.skill} ${lvl}/5 · ${left}h free after their tasks`;
    }
    return { ...t, reason };
  });
}
