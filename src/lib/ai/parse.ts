import type { Priority, Skill, Task } from '@/lib/types';

const MAX_TASKS = 20;
const MIN_TASKS = 3;
const PRIORITIES: Priority[] = ['high', 'medium', 'low'];

/** Maps a free-text skill onto the team's skill list: exact, case-insensitive, contained either way, else a safe default. */
export function matchSkill(raw: unknown, skills: Skill[]): Skill {
  const fallback = skills.includes('Research') ? 'Research' : skills[0] ?? 'Research';
  if (typeof raw !== 'string' || !raw.trim()) return fallback;
  const r = raw.trim().toLowerCase();
  return (
    skills.find((s) => s === raw.trim()) ??
    skills.find((s) => s.toLowerCase() === r) ??
    skills.find((s) => r.includes(s.toLowerCase()) || s.toLowerCase().includes(r)) ??
    fallback
  );
}

/** Validates and cleans the AI's task list. Returns null when there is nothing usable (caller falls back to the template). */
export function parseTasks(raw: unknown, skills: Skill[]): Task[] | null {
  const list = Array.isArray(raw) ? raw : Array.isArray((raw as { tasks?: unknown })?.tasks) ? (raw as { tasks: unknown[] }).tasks : null;
  if (!list) return null;

  const idByOriginalIndex = new Map<number, string>();
  const tasks: Task[] = [];

  list.forEach((value, index) => {
    if (tasks.length >= MAX_TASKS || !value || typeof value !== 'object') return;
    const v = value as Record<string, unknown>;
    const title = typeof v.title === 'string' ? v.title.trim().slice(0, 80) : '';
    const hours = Number(v.estimatedHours);
    if (!title || !Number.isFinite(hours) || typeof v.estimatedHours === 'boolean') return;

    const id = `t${tasks.length + 1}`;
    const deps = Array.isArray(v.dependsOn) ? v.dependsOn : [];
    tasks.push({
      id,
      title,
      description: typeof v.description === 'string' ? v.description.trim().slice(0, 300) : '',
      skill: matchSkill(v.skill, skills),
      estimatedHours: Math.min(20, Math.max(0.5, Math.round(hours * 2) / 2)),
      priority: PRIORITIES.includes(v.priority as Priority) ? (v.priority as Priority) : 'medium',
      dependsOn: [...new Set(
        deps
          .filter((d): d is number => Number.isInteger(d) && (d as number) >= 0 && (d as number) < index)
          .map((d) => idByOriginalIndex.get(d))
          .filter((d): d is string => !!d),
      )],
      assigneeId: null,
      status: 'todo',
      reason: '',
    });
    idByOriginalIndex.set(index, id);
  });

  return tasks.length >= MIN_TASKS ? tasks : null;
}
