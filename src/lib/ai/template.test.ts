import { describe, expect, it } from 'vitest';
import { templateTasks } from './template';
import { DEFAULT_SKILLS } from '@/lib/types';

const project = { title: 'Science fair app', description: 'A website', startDate: '2026-12-19', deadline: '2026-12-29' };

describe('templateTasks', () => {
  it('gives 8–12 tasks using only team skills with valid deps', () => {
    const skills = [...DEFAULT_SKILLS];
    const tasks = templateTasks(project, skills);
    expect(tasks.length).toBeGreaterThanOrEqual(8);
    expect(tasks.length).toBeLessThanOrEqual(12);
    const ids = new Set(tasks.map((t) => t.id));
    for (const t of tasks) {
      expect(skills).toContain(t.skill);
      expect(t.dependsOn.every((d) => ids.has(d))).toBe(true);
      expect(t).toMatchObject({ status: 'todo', assigneeId: null });
    }
  });

  it('maps template skills onto a smaller team skill list', () => {
    const tasks = templateTasks(project, ['Coding', 'Writing']);
    expect(tasks.every((t) => ['Coding', 'Writing'].includes(t.skill))).toBe(true);
  });

  it('mentions the project title', () => expect(templateTasks(project, [...DEFAULT_SKILLS]).some((t) => t.title.includes('Science fair app'))).toBe(true));
});
