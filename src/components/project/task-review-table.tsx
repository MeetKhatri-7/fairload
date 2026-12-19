'use client';

import { Plus, Trash2 } from 'lucide-react';
import type { Priority, Skill, Task } from '@/lib/types';
import { Button, hours } from '@/components/ui';

const cell = 'rounded-md border border-transparent hover:border-line focus:border-brand focus:outline-none bg-transparent px-2 py-1.5';

/** Editable list of tasks from the AI (or template) before anything is assigned. */
export function TaskReviewTable({ tasks, skills, onChange }: { tasks: Task[]; skills: Skill[]; onChange: (tasks: Task[]) => void }) {
  const titleOf = new Map(tasks.map((t) => [t.id, t.title]));
  const total = tasks.reduce((s, t) => s + t.estimatedHours, 0);

  const patch = (id: string, p: Partial<Task>) => onChange(tasks.map((t) => (t.id === id ? { ...t, ...p } : t)));
  const remove = (id: string) => onChange(tasks.filter((t) => t.id !== id).map((t) => ({ ...t, dependsOn: t.dependsOn.filter((d) => d !== id) })));
  const add = () => {
    const n = Math.max(0, ...tasks.map((t) => Number(t.id.replace(/\D/g, '')) || 0)) + 1;
    onChange([...tasks, { id: `t${n}`, title: 'New task', description: '', skill: skills[0] ?? 'Research', estimatedHours: 2, priority: 'medium', dependsOn: [], assigneeId: null, status: 'todo', reason: '' }]);
  };

  return (
    <div>
      <div className="hidden md:grid grid-cols-[1fr_9rem_6rem_7rem_2.5rem] gap-2 px-2 pb-2 text-sm font-bold text-ink-soft border-b border-line">
        <span>Task</span><span>Main skill</span><span>Hours</span><span>Priority</span><span className="sr-only">Remove</span>
      </div>
      <ul>
        {tasks.map((t) => (
          <li key={t.id} className="grid md:grid-cols-[1fr_9rem_6rem_7rem_2.5rem] gap-2 items-start py-2 border-b border-line/70">
            <div className="min-w-0">
              <input aria-label="Task title" className={`${cell} w-full font-bold`} value={t.title} maxLength={80} onChange={(e) => patch(t.id, { title: e.target.value })} />
              {(t.description || t.dependsOn.length > 0) && (
                <p className="px-2 text-sm text-ink-soft">
                  {t.description}
                  {t.dependsOn.length > 0 && <span className="block">After: {t.dependsOn.map((d) => titleOf.get(d)).filter(Boolean).join('; ')}</span>}
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-2 md:contents">
              <select aria-label="Main skill" className={`${cell} border-line md:border-transparent`} value={t.skill} onChange={(e) => patch(t.id, { skill: e.target.value })}>
                {[...new Set([...skills, t.skill])].map((s) => <option key={s}>{s}</option>)}
              </select>
              <input
                aria-label="Estimated hours" type="number" min={0.5} max={20} step={0.5} className={`${cell} border-line md:border-transparent w-24 md:w-auto`}
                value={t.estimatedHours}
                onChange={(e) => patch(t.id, { estimatedHours: Math.min(20, Math.max(0.5, Number(e.target.value) || 0.5)) })}
              />
              <select aria-label="Priority" className={`${cell} border-line md:border-transparent`} value={t.priority} onChange={(e) => patch(t.id, { priority: e.target.value as Priority })}>
                <option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option>
              </select>
              <Button variant="danger" className="!px-2 !py-1.5" aria-label={`Remove ${t.title}`} onClick={() => remove(t.id)}><Trash2 size={16} /></Button>
            </div>
          </li>
        ))}
      </ul>
      <div className="flex items-center justify-between pt-3">
        <Button variant="ghost" onClick={add}><Plus size={16} /> Add a task</Button>
        <span className="text-sm text-ink-soft">{tasks.length} tasks, {hours(total)} in total</span>
      </div>
    </div>
  );
}
