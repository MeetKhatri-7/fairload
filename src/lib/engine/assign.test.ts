import { describe, expect, it } from 'vitest';
import { assignAll, orderTasks } from './assign';
import { computeLoads } from './loads';
import { makeMember, makeTask, makeWs } from './test-helpers';

const TODAY = '2026-12-19'; // default window: 5 days to 2026-12-24
const arjun = makeMember({ id: 'arjun', name: 'Arjun', skills: { Coding: 5 } });
const kabir = makeMember({ id: 'kabir', name: 'Kabir', skills: { Coding: 3 } });
const byId = (tasks: ReturnType<typeof assignAll>, id: string) => tasks.find((t) => t.id === id)!;

describe('assignAll', () => {
  it('gives a Coding task to the stronger coder when both are free', () => {
    const tasks = assignAll(makeWs({ members: [kabir, arjun], tasks: [makeTask({ id: 'a', estimatedHours: 2 })] }), TODAY);
    expect(byId(tasks, 'a').assigneeId).toBe('arjun');
  });

  it('spreads load instead of piling onto the specialist', () => {
    // capacity 12h each (2.4h/day × 5 days); 4 tasks × 4h = 16h
    const members = [makeMember({ ...arjun, hoursPerDay: 2.4 }), makeMember({ ...kabir, hoursPerDay: 2.4 })];
    const ws = makeWs({ members, tasks: [1, 2, 3, 4].map((i) => makeTask({ id: `c${i}`, estimatedHours: 4 })) });
    const tasks = assignAll(ws, TODAY);
    const counts = members.map((m) => tasks.filter((t) => t.assigneeId === m.id).length);
    expect(Math.min(...counts)).toBeGreaterThanOrEqual(1);
    expect(computeLoads({ ...ws, tasks }, TODAY).every((l) => l.level !== 'over')).toBe(true);
  });

  it('never assigns to a zero-capacity member while others have time', () => {
    const busy = makeMember({ ...arjun, hoursPerDay: 0 });
    const tasks = assignAll(makeWs({ members: [busy, kabir], tasks: [makeTask({ id: 'a' })] }), TODAY);
    expect(byId(tasks, 'a').assigneeId).toBe('kabir');
  });

  it('assigns a skill nobody has to the member with most free time', () => {
    const zoya = makeMember({ id: 'zoya', name: 'Zoya', hoursPerDay: 5 });
    const tasks = assignAll(makeWs({ members: [arjun, zoya], tasks: [makeTask({ id: 'v', skill: 'Video' })] }), TODAY);
    expect(byId(tasks, 'v').assigneeId).toBe('zoya');
    expect(byId(tasks, 'v').reason.startsWith('No one on the team has Video')).toBe(true);
  });

  it('keeps done tasks and their assignee untouched', () => {
    const done = makeTask({ id: 'd', assigneeId: 'kabir', status: 'done', reason: 'old' });
    const tasks = assignAll(makeWs({ members: [arjun, kabir], tasks: [done] }), TODAY);
    expect(byId(tasks, 'd')).toEqual(done);
  });

  it('reassigns already-assigned open tasks by default', () => {
    const t = makeTask({ id: 'a', assigneeId: 'kabir' });
    expect(byId(assignAll(makeWs({ members: [arjun, kabir], tasks: [t] }), TODAY), 'a').assigneeId).toBe('arjun');
  });

  it('keepExisting only fills unassigned tasks', () => {
    const kept = makeTask({ id: 'k', assigneeId: 'kabir', reason: 'kept' });
    const open = makeTask({ id: 'o' });
    const tasks = assignAll(makeWs({ members: [arjun, kabir], tasks: [kept, open] }), TODAY, { keepExisting: true });
    expect(byId(tasks, 'k')).toEqual(kept);
    expect(byId(tasks, 'o').assigneeId).not.toBeNull();
  });

  it('keepExisting counts kept work when placing new tasks', () => {
    // arjun already has 14h of his 15h; the new task must go to kabir
    const kept = makeTask({ id: 'k', assigneeId: 'arjun', estimatedHours: 14 });
    const tasks = assignAll(makeWs({ members: [arjun, kabir], tasks: [kept, makeTask({ id: 'o', estimatedHours: 3 })] }), TODAY, { keepExisting: true });
    expect(byId(tasks, 'o').assigneeId).toBe('kabir');
  });

  it('reason shows skill level and free hours', () => {
    const tasks = assignAll(makeWs({ members: [arjun], tasks: [makeTask({ id: 'a', estimatedHours: 2 })] }), TODAY);
    expect(byId(tasks, 'a').reason).toMatch(/Coding 5\/5 · \d+(\.5)?h free after this/);
  });

  it('marks over-capacity assignments honestly', () => {
    const tasks = assignAll(makeWs({ members: [arjun], tasks: [makeTask({ id: 'big', estimatedHours: 20 })] }), TODAY);
    expect(byId(tasks, 'big').reason).toContain('Over capacity');
  });

  it('is deterministic', () => {
    const ws = makeWs({ members: [arjun, kabir], tasks: [1, 2, 3].map((i) => makeTask({ id: `t${i}`, estimatedHours: i })) });
    expect(assignAll(ws, TODAY)).toEqual(assignAll(ws, TODAY));
  });

  it('assigns nothing and does not crash with no members', () => {
    const tasks = assignAll(makeWs({ tasks: [makeTask({ id: 'a' })] }), TODAY);
    expect(byId(tasks, 'a').assigneeId).toBeNull();
  });
});

describe('orderTasks', () => {
  it('orders dependencies first', () => {
    const b = makeTask({ id: 'b', dependsOn: ['a'], priority: 'high' });
    const a = makeTask({ id: 'a', priority: 'low' });
    expect(orderTasks([b, a]).map((t) => t.id)).toEqual(['a', 'b']);
  });

  it('orders by priority, then larger tasks first', () => {
    const ts = [makeTask({ id: 'low', priority: 'low' }), makeTask({ id: 'hs', priority: 'high', estimatedHours: 1 }), makeTask({ id: 'hb', priority: 'high', estimatedHours: 5 })];
    expect(orderTasks(ts).map((t) => t.id)).toEqual(['hb', 'hs', 'low']);
  });

  it('does not hang on a dependency cycle', () => {
    const ts = [makeTask({ id: 'a', dependsOn: ['b'] }), makeTask({ id: 'b', dependsOn: ['a'] })];
    expect(orderTasks(ts).map((t) => t.id).sort()).toEqual(['a', 'b']);
  });

  it('ignores dependencies on tasks that do not exist', () =>
    expect(orderTasks([makeTask({ id: 'a', dependsOn: ['ghost'] })]).map((t) => t.id)).toEqual(['a']));
});
