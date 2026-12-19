import { describe, expect, it } from 'vitest';
import { computeLoads } from './loads';
import { makeMember, makeTask, makeWs } from './test-helpers';

// window 2026-12-19..2026-12-23 = 5 days
const loadFor = (hoursPerDay: number, tasks: Parameters<typeof makeTask>[0][]) =>
  computeLoads(
    makeWs({ members: [makeMember({ id: 'a', hoursPerDay })], tasks: tasks.map((t, i) => makeTask({ id: `t${i}`, assigneeId: 'a', ...t })) }),
    '2026-12-19',
  )[0];

describe('computeLoads', () => {
  it('sums non-done task hours per member', () => {
    const l = loadFor(4, [{ estimatedHours: 4 }, { estimatedHours: 3, status: 'doing' }, { estimatedHours: 5, status: 'done' }]);
    expect(l.assigned).toBe(7);
    expect(l.capacity).toBe(20);
    expect(l.remaining).toBe(13);
  });
  it('ignores tasks assigned to someone else', () => {
    const l = computeLoads(makeWs({ members: [makeMember({ id: 'a' })], tasks: [makeTask({ assigneeId: 'b', estimatedHours: 5 })] }), '2026-12-19')[0];
    expect(l.assigned).toBe(0);
  });
  it('marks near at exactly 85%', () => expect(loadFor(4, [{ estimatedHours: 17 }]).level).toBe('near'));
  it('marks ok just below 85%', () => expect(loadFor(4, [{ estimatedHours: 16.5 }]).level).toBe('ok'));
  it('marks exactly 100% as near, not over', () => expect(loadFor(2, [{ estimatedHours: 10 }]).level).toBe('near'));
  it('marks over above 100%', () => expect(loadFor(2, [{ estimatedHours: 10.5 }]).level).toBe('over'));
  it('zero capacity with work is over with Infinity ratio', () => {
    const l = loadFor(0, [{ estimatedHours: 2 }]);
    expect(l).toMatchObject({ ratio: Infinity, level: 'over', remaining: 0 });
  });
  it('zero capacity and no work is ok with ratio 0', () =>
    expect(loadFor(0, [])).toMatchObject({ ratio: 0, level: 'ok' }));
});
