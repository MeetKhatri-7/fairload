import { describe, expect, it } from 'vitest';
import { parseTasks } from './parse';
import { DEFAULT_SKILLS } from '@/lib/types';

const SKILLS = [...DEFAULT_SKILLS];
const item = (p: Record<string, unknown> = {}) => ({ title: 'Do a thing', description: 'd', skill: 'Coding', estimatedHours: 2, priority: 'high', dependsOn: [], ...p });
const many = (n: number, p: Record<string, unknown> = {}) => Array.from({ length: n }, (_, i) => item({ title: `Task ${i + 1}`, ...p }));

describe('parseTasks', () => {
  it('parses a valid response', () => {
    const tasks = parseTasks({ tasks: many(6) }, SKILLS)!;
    expect(tasks).toHaveLength(6);
    expect(tasks.map((t) => t.id)).toEqual(['t1', 't2', 't3', 't4', 't5', 't6']);
    expect(tasks[0]).toMatchObject({ title: 'Task 1', status: 'todo', assigneeId: null, reason: '', priority: 'high', skill: 'Coding' });
  });

  it('accepts a bare array', () => expect(parseTasks(many(3), SKILLS)).toHaveLength(3));

  it('clamps and rounds hours', () => {
    const hours = parseTasks(many(4).map((t, i) => ({ ...t, estimatedHours: [100, 0, '3', 2.3][i] })), SKILLS)!.map((t) => t.estimatedHours);
    expect(hours).toEqual([20, 0.5, 3, 2.5]);
  });

  it('drops tasks with non-numeric hours', () =>
    expect(parseTasks([...many(3), item({ title: 'Bad', estimatedHours: 'lots' })], SKILLS)!.map((t) => t.title)).not.toContain('Bad'));

  it('drops tasks without a title and trims long titles to 80 chars', () => {
    const tasks = parseTasks([...many(3), item({ title: '   ' }), item({ title: 'x'.repeat(200) })], SKILLS)!;
    expect(tasks).toHaveLength(4);
    expect(tasks[3].title).toHaveLength(80);
  });

  it('maps fuzzy skills', () => {
    const skills = parseTasks(many(4).map((t, i) => ({ ...t, skill: ['ui design', 'CODING', 'Videography', 42][i] })), SKILLS)!.map((t) => t.skill);
    expect(skills).toEqual(['Design', 'Coding', 'Research', 'Research']);
  });

  it('defaults an unknown priority to medium', () =>
    expect(parseTasks(many(3, { priority: 'urgent!!' }), SKILLS)![0].priority).toBe('medium'));

  it('drops forward, self and out-of-range dependencies', () => {
    const tasks = parseTasks([item({ title: 'A' }), item({ title: 'B' }), item({ title: 'C', dependsOn: [0, 2, 5, -1, 1.5, 'x'] })], SKILLS)!;
    expect(tasks[2].dependsOn).toEqual(['t1']);
  });

  it('keeps dependency ids correct when an earlier task was dropped', () => {
    const tasks = parseTasks([item({ title: 'A' }), item({ title: 'Bad', estimatedHours: 'x' }), item({ title: 'B' }), item({ title: 'C', dependsOn: [2, 1] })], SKILLS)!;
    expect(tasks.map((t) => t.title)).toEqual(['A', 'B', 'C']);
    expect(tasks[2].dependsOn).toEqual(['t2']);
  });

  it('returns null for junk or too few tasks', () => {
    expect(parseTasks(null, SKILLS)).toBeNull();
    expect(parseTasks('hi', SKILLS)).toBeNull();
    expect(parseTasks({ tasks: many(2) }, SKILLS)).toBeNull();
    expect(parseTasks({ nope: [] }, SKILLS)).toBeNull();
  });

  it('caps at 20 tasks', () => expect(parseTasks(many(30), SKILLS)).toHaveLength(20));
});
