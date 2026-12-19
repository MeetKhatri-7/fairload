import { describe, expect, it } from 'vitest';
import { applyTeamChange } from './rebalance';
import { makeMember, makeTask, makeWs } from './test-helpers';
import type { Workspace } from '@/lib/types';

const TODAY = '2026-12-19'; // window 19..23 Dec (5 days)
const arjun = makeMember({ id: 'arjun', name: 'Arjun', hoursPerDay: 3, skills: { Coding: 5 } }); // 15h
const kabir = makeMember({ id: 'kabir', name: 'Kabir', hoursPerDay: 3, skills: { Coding: 3 } }); // 15h
const riya = makeMember({ id: 'riya', name: 'Riya', hoursPerDay: 3, skills: { Design: 5 } }); // 15h

function base(): Workspace {
  return makeWs({
    members: [arjun, kabir, riya],
    tasks: [
      makeTask({ id: 'a1', title: 'API', assigneeId: 'arjun', estimatedHours: 4, priority: 'high' }),
      makeTask({ id: 'a2', title: 'Login', assigneeId: 'arjun', estimatedHours: 3, priority: 'low' }),
      makeTask({ id: 'a3', title: 'Charts', assigneeId: 'arjun', estimatedHours: 4, priority: 'medium' }),
      makeTask({ id: 'k1', title: 'Tests', assigneeId: 'kabir', estimatedHours: 4 }),
      makeTask({ id: 'r1', title: 'Mockups', assigneeId: 'riya', skill: 'Design', estimatedHours: 5 }),
    ],
  });
}
// Arjun away 3 days → capacity 6h, but has 11h
const arjunAway = (ws: Workspace): Workspace => ({
  ...ws,
  members: ws.members.map((m) => (m.id === 'arjun' ? { ...m, unavailable: ['2026-12-20', '2026-12-21', '2026-12-22'] } : m)),
});

describe('applyTeamChange', () => {
  it('no change → no moves and same assignments', () => {
    const prev = base();
    const r = applyTeamChange(prev, prev, TODAY);
    expect(r.lastChange!.moves).toEqual([]);
    expect(r.tasks.map((t) => t.assigneeId)).toEqual(prev.tasks.map((t) => t.assigneeId));
    expect(r.lastChange!.note).toBe('No changes needed — the plan still fits.');
  });

  it('unavailability moves todo work off the overloaded member', () => {
    const r = applyTeamChange(base(), arjunAway(base()), TODAY);
    const moves = r.lastChange!.moves;
    expect(moves.length).toBeGreaterThanOrEqual(1);
    expect(moves.every((m) => m.fromId === 'arjun' && m.toId !== 'arjun')).toBe(true);
    const arjunHours = r.tasks.filter((t) => t.assigneeId === 'arjun').reduce((s, t) => s + t.estimatedHours, 0);
    expect(arjunHours).toBeLessThanOrEqual(6);
  });

  it('moves the lowest-priority work first', () => {
    const r = applyTeamChange(base(), arjunAway(base()), TODAY);
    expect(r.lastChange!.moves[0].taskId).toBe('a2');
    expect(r.tasks.find((t) => t.id === 'a1')!.assigneeId).toBe('arjun');
  });

  it('never moves done tasks', () => {
    const prev = base();
    prev.tasks[0] = { ...prev.tasks[0], status: 'done' };
    const next = arjunAway(prev);
    next.members = next.members.map((m) => (m.id === 'arjun' ? { ...m, hoursPerDay: 0 } : m));
    const r = applyTeamChange(prev, next, TODAY);
    expect(r.tasks.find((t) => t.id === 'a1')!.assigneeId).toBe('arjun');
  });

  it('keeps doing tasks when the member still has capacity', () => {
    const prev = base();
    prev.tasks[2] = { ...prev.tasks[2], status: 'doing' }; // a3 Charts 4h
    const r = applyTeamChange(prev, arjunAway(prev), TODAY);
    expect(r.tasks.find((t) => t.id === 'a3')!.assigneeId).toBe('arjun');
  });

  it('moves doing tasks when the member has no time at all', () => {
    const prev = base();
    prev.tasks[2] = { ...prev.tasks[2], status: 'doing' };
    const next = { ...prev, members: prev.members.map((m) => (m.id === 'arjun' ? { ...m, hoursPerDay: 0 } : m)) };
    const r = applyTeamChange(prev, next, TODAY);
    expect(r.tasks.filter((t) => t.status !== 'done').every((t) => t.assigneeId !== 'arjun')).toBe(true);
  });

  it("leaves unaffected members' tasks where they are", () => {
    const r = applyTeamChange(base(), arjunAway(base()), TODAY);
    expect(r.tasks.find((t) => t.id === 'k1')!.assigneeId).toBe('kabir');
    expect(r.tasks.find((t) => t.id === 'r1')!.assigneeId).toBe('riya');
  });

  it("reassigns all of a removed member's open tasks", () => {
    const prev = base();
    const next = { ...prev, members: prev.members.filter((m) => m.id !== 'arjun') };
    const r = applyTeamChange(prev, next, TODAY);
    expect(r.tasks.every((t) => t.assigneeId !== 'arjun')).toBe(true);
    expect(r.lastChange!.moves).toHaveLength(3);
  });

  it('note reports count, hours and risk change', () => {
    const r = applyTeamChange(base(), arjunAway(base()), TODAY);
    const { moves, riskBefore, riskAfter, note } = r.lastChange!;
    const hours = moves.reduce((s, m) => s + m.hours, 0);
    const label = { 'on-track': 'On track', 'at-risk': 'At risk', 'will-miss': 'Will miss' };
    expect(note).toBe(`Moved ${moves.length} task${moves.length === 1 ? '' : 's'} (${hours}h). Deadline: ${label[riskBefore]} → ${label[riskAfter]}.`);
    expect(riskBefore).not.toBe('on-track'); // the change made it risky...
    expect(riskAfter).not.toBe('will-miss'); // ...and the rebalance fixed it
  });
});

describe('applyTeamChange — review fixes', () => {
  it('moves in-progress work too when todo work alone cannot fix the overload', () => {
    const prev = base();
    prev.tasks = prev.tasks.map((t) => (t.assigneeId === 'arjun' ? { ...t, status: 'doing' as const } : t));
    const r = applyTeamChange(prev, arjunAway(prev), TODAY);
    expect(r.lastChange!.moves.length).toBeGreaterThanOrEqual(1);
    const arjunHours = r.tasks.filter((t) => t.assigneeId === 'arjun' && t.status !== 'done').reduce((s, t) => s + t.estimatedHours, 0);
    expect(arjunHours).toBeLessThanOrEqual(6);
  });

  it('moves todo work off someone who lost the skill when a skilled teammate has room', () => {
    const prev = base();
    prev.members = prev.members.map((m) => (m.id === 'kabir' ? { ...m, hoursPerDay: 5 } : m)); // 25h, room for all 15h
    const next = { ...prev, members: prev.members.map((m) => (m.id === 'arjun' ? { ...m, skills: {} } : m)) };
    const r = applyTeamChange(prev, next, TODAY);
    expect(r.tasks.filter((t) => t.skill === 'Coding' && t.status === 'todo').every((t) => t.assigneeId !== 'arjun')).toBe(true);
  });

  it('refreshes the reason of tasks that stay put after a skill change', () => {
    const prev = base();
    prev.tasks = prev.tasks.map((t) => ({ ...t, reason: 'Coding 5/5 · old' }));
    const next = { ...prev, members: prev.members.map((m) => (m.id === 'kabir' ? { ...m, skills: { Coding: 4 } } : m)) };
    const r = applyTeamChange(prev, next, TODAY);
    expect(r.tasks.find((t) => t.id === 'k1')!.reason).toContain('Coding 4/5');
  });
});
