import { describe, expect, it } from 'vitest';
import { assessRisk } from './risk';
import { makeMember, makeTask, makeWs } from './test-helpers';

const TODAY = '2026-12-19'; // 5-day window, so capacity = hoursPerDay × 5
const m = (id: string, hoursPerDay: number, skills: Record<string, number> = { Coding: 3 }) =>
  makeMember({ id, name: id[0].toUpperCase() + id.slice(1), hoursPerDay, skills });
const t = (id: string, assigneeId: string | null, estimatedHours: number, extra = {}) =>
  makeTask({ id, assigneeId, estimatedHours, ...extra });

describe('assessRisk', () => {
  it('rule 1: deadline passed with work left → will-miss', () => {
    const r = assessRisk(makeWs({ members: [m('a', 3)], tasks: [t('x', 'a', 4)], project: { title: 'P', description: 'D', startDate: '2026-12-01', deadline: '2026-12-19' } }), TODAY);
    expect(r).toEqual({ status: 'will-miss', reason: 'The deadline has passed with 4h of work left.' });
  });

  it('rule 2: total work above team capacity → will-miss', () => {
    const r = assessRisk(makeWs({ members: [m('a', 1), m('b', 1)], tasks: [t('x', 'a', 6), t('y', 'b', 6)] }), TODAY);
    expect(r).toEqual({ status: 'will-miss', reason: 'The plan needs 12h but the team has only 10h before the deadline.' });
  });

  it('rule 3: overloaded member and nobody can take their smallest task → will-miss naming them', () => {
    // a: 5h cap, 8h work (tasks 4h + 4h); b: 5h cap, 1h work → 4h free, which fits a 4h task... make b have 3.5h free
    const r = assessRisk(makeWs({ members: [m('a', 1), m('b', 2)], tasks: [t('x', 'a', 4), t('y', 'a', 4), t('z', 'b', 1.5)] }), TODAY);
    expect(r.status).toBe('at-risk'); // b has 8.5h free → someone can help
    const r2 = assessRisk(makeWs({ members: [m('a', 1), m('b', 1.5)], tasks: [t('x', 'a', 4), t('y', 'a', 4), t('z', 'b', 4)] }), TODAY);
    expect(r2.status).toBe('will-miss');
    expect(r2.reason).toContain('A');
  });

  it('rule 4: overloaded member someone could help → at-risk with percentage', () => {
    const r = assessRisk(makeWs({ members: [m('a', 1), m('b', 4)], tasks: [t('x', 'a', 3), t('y', 'a', 3)] }), TODAY);
    expect(r).toEqual({ status: 'at-risk', reason: 'A is overloaded (120% of their free time). Rebalance to fix.' });
  });

  it('rule 5: skill demand above capacity of strong members → at-risk naming the skill', () => {
    // only a has Design ≥ 3 (cap 5h); 6h of Design work split a 4h + b 2h, nobody over or near
    const r = assessRisk(makeWs({
      members: [m('a', 1, { Design: 4 }), m('b', 4, { Design: 1 })],
      tasks: [t('x', 'a', 4, { skill: 'Design' }), t('y', 'b', 2, { skill: 'Design' })],
    }), TODAY);
    // a is at 80% → not near; so rule 5 fires
    expect(r).toEqual({ status: 'at-risk', reason: 'Design work needs 6h but members strong in Design have only 5h.' });
  });

  it('rule 6: a member near their limit → at-risk', () => {
    const r = assessRisk(makeWs({ members: [m('a', 2), m('b', 4)], tasks: [t('x', 'a', 9)] }), TODAY);
    expect(r).toEqual({ status: 'at-risk', reason: 'A is close to their limit (90%).' });
  });

  it('rule 7: unassigned open tasks → at-risk', () => {
    const r = assessRisk(makeWs({ members: [m('a', 4)], tasks: [t('x', null, 2)] }), TODAY);
    expect(r).toEqual({ status: 'at-risk', reason: 'Some tasks are not assigned yet.' });
  });

  it('rule 8: otherwise on-track', () => {
    const r = assessRisk(makeWs({ members: [m('a', 4)], tasks: [t('x', 'a', 4), t('d', 'a', 50, { status: 'done' })] }), TODAY);
    expect(r).toEqual({ status: 'on-track', reason: 'Everyone has enough time before the deadline.' });
  });

  it('no tasks at all is on-track even if the deadline passed', () =>
    expect(assessRisk(makeWs({ members: [m('a', 1)], project: { title: 'P', description: 'D', startDate: '2026-12-01', deadline: '2026-12-10' } }), TODAY).status).toBe('on-track'));

  it('zero-capacity overloaded member never prints Infinity or NaN', () => {
    const r = assessRisk(makeWs({ members: [m('a', 0), m('b', 4)], tasks: [t('x', 'a', 2)] }), TODAY);
    expect(r.status).toBe('at-risk');
    expect(r.reason).not.toMatch(/Infinity|NaN/);
    expect(r.reason).toContain('no free time left');
  });
});
