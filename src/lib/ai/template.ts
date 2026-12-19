import type { Priority, Project, Skill, Task } from '@/lib/types';
import { matchSkill } from './parse';

/** A generic student-project plan, used when the AI is unavailable. Every task can be edited by the leader. */
export function templateTasks(project: Project, skills: Skill[]): Task[] {
  const name = project.title.trim() ? `“${project.title.trim()}”` : 'the project';
  const rows: [string, Skill, number, Priority, number[]][] = [
    [`Research the problem behind ${name}`, 'Research', 3, 'high', []],
    ['Write the project plan and goals', 'Writing', 2, 'high', [0]],
    ['Sketch the design and layout', 'Design', 4, 'high', [1]],
    ['Set up the project', 'Coding', 2, 'high', [1]],
    ['Build the main feature', 'Coding', 8, 'high', [2, 3]],
    ['Build the remaining features', 'Coding', 6, 'medium', [4]],
    ['Test everything and fix bugs', 'Testing', 4, 'medium', [5]],
    ['Write the report', 'Writing', 5, 'medium', [0]],
    ['Make the presentation slides', 'Presentation', 4, 'medium', [7]],
    ['Rehearse the final presentation', 'Presentation', 2, 'low', [8]],
  ];
  return rows.map(([title, skill, estimatedHours, priority, deps], i) => ({
    id: `t${i + 1}`,
    title,
    description: '',
    skill: matchSkill(skill, skills),
    estimatedHours,
    priority,
    dependsOn: deps.map((d) => `t${d + 1}`),
    assigneeId: null,
    status: 'todo',
    reason: '',
  }));
}
