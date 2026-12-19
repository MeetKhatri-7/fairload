import { describe, expect, it } from 'vitest';
import { createDemoWorkspace, emptyWorkspace } from './demo';
import { addDays } from './dates';
import { assessRisk } from './engine/risk';
import { computeLoads } from './engine/loads';
import { applyTeamChange } from './engine/rebalance';

const TODAY = '2026-12-19';

describe('createDemoWorkspace', () => {
  const demo = createDemoWorkspace(TODAY);

  it('has a 5-person team with one leader and a 10-day deadline', () => {
    expect(demo.members).toHaveLength(5);
    expect(demo.members.filter((m) => m.isLeader)).toHaveLength(1);
    expect(demo.project.startDate).toBe(TODAY);
    expect(demo.project.deadline).toBe(addDays(TODAY, 10));
    expect(demo.aiSource).toBe('template');
  });

  it('starts on track with everyone busy and nobody over', () => {
    expect(assessRisk(demo, TODAY).status).toBe('on-track');
    for (const m of demo.members) expect(demo.tasks.some((t) => t.assigneeId === m.id)).toBe(true);
    expect(computeLoads(demo, TODAY).every((l) => l.level !== 'over')).toBe(true);
  });

  it('only depends on tasks that exist', () => {
    const ids = new Set(demo.tasks.map((t) => t.id));
    expect(demo.tasks.every((t) => t.dependsOn.every((d) => ids.has(d)))).toBe(true);
  });

  it('tells the rebalance story: Arjun has exams for 5 days → risky, then fixed', () => {
    const away = [2, 3, 4, 5, 6].map((n) => addDays(TODAY, n));
    const next = { ...demo, members: demo.members.map((m) => (m.name === 'Arjun' ? { ...m, unavailable: away } : m)) };
    expect(assessRisk(next, TODAY).status).not.toBe('on-track');
    const r = applyTeamChange(demo, next, TODAY);
    expect(r.lastChange!.moves.length).toBeGreaterThanOrEqual(1);
    expect(r.lastChange!.riskAfter).not.toBe('will-miss');
  });
});

describe('emptyWorkspace', () => {
  it('has no members or tasks and a deadline two weeks out', () => {
    const ws = emptyWorkspace(TODAY);
    expect(ws.members).toEqual([]);
    expect(ws.tasks).toEqual([]);
    expect(ws.project.deadline).toBe(addDays(TODAY, 14));
  });
});
