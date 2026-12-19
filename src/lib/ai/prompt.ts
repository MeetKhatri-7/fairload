import { daysBetween } from '@/lib/dates';
import type { Project, Skill } from '@/lib/types';

export const SYSTEM_INSTRUCTION =
  'You are an experienced project planner helping a high-school student team (Grades 11–12) plan a school or college project. ' +
  'You break a project into concrete, doable tasks with realistic time estimates for students who also have classes and homework. ' +
  'You only reply with JSON that matches the schema.';

export function buildPrompt(project: Project, skills: Skill[]): string {
  const days = Math.max(0, daysBetween(project.startDate, project.deadline));
  return [
    `Project title: ${project.title || '(untitled)'}`,
    `Project description: ${project.description}`,
    `Deadline: ${project.deadline} (${days} days from ${project.startDate}).`,
    '',
    'Break this project into 6 to 15 concrete tasks that together finish it before the deadline.',
    'Rules:',
    '- Each title is a short action a student can start today (e.g. "Design the home page wireframe"), at most 80 characters.',
    '- description: one sentence on what "done" means for this task.',
    `- skill: exactly one of: ${skills.join(', ')}. Pick the main skill the task needs.`,
    '- estimatedHours: realistic hours for one student, between 0.5 and 20. Split anything bigger.',
    '- priority: "high" for work others depend on or that is essential, "medium" for normal work, "low" for nice-to-haves.',
    '- dependsOn: 0-based indexes of EARLIER tasks in your list that must be finished first. Use [] when none.',
    '- Include research, building, testing and presenting work where the project needs it.',
  ].join('\n');
}

export const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    tasks: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          description: { type: 'string' },
          skill: { type: 'string' },
          estimatedHours: { type: 'number' },
          priority: { type: 'string', enum: ['high', 'medium', 'low'] },
          dependsOn: { type: 'array', items: { type: 'integer' } },
        },
        required: ['title', 'description', 'skill', 'estimatedHours', 'priority', 'dependsOn'],
      },
    },
  },
  required: ['tasks'],
} as const;
