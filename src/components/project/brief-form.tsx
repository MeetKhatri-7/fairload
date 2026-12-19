'use client';

import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { addDays, isIsoDate } from '@/lib/dates';
import type { Project } from '@/lib/types';
import { Button, inputCls } from '@/components/ui';

export interface BreakdownResult {
  tasks: import('@/lib/types').Task[];
  source: 'gemini' | 'template';
  notice?: string;
}

/** Project title, description and deadline, and the button that asks Gemini for a task breakdown. */
export function BriefForm({ project, skills, today, hasTasks, onProjectChange, onTasks }: {
  project: Project; skills: string[]; today: string; hasTasks: boolean;
  onProjectChange: (p: Project) => void; onTasks: (r: BreakdownResult) => void;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const len = project.description.trim().length;
  const valid = len >= 10 && len <= 2000 && project.deadline > today;

  async function generate(e: React.FormEvent) {
    e.preventDefault();
    if (!valid || loading) return;
    if (hasTasks && !confirm('Replace your current tasks with a new breakdown?')) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/breakdown', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ project: { ...project, startDate: today }, skills }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'The breakdown failed.');
      onTasks(data as BreakdownResult);
    } catch (err) {
      setError(err instanceof Error ? `${err.message} Check your connection and try again.` : 'The breakdown failed. Try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={generate} className="grid gap-4">
      <label className="grid gap-1 text-sm font-bold">
        Project title
        <input className={inputCls} value={project.title} maxLength={120} placeholder="e.g. Science fair: water-saving app" onChange={(e) => onProjectChange({ ...project, title: e.target.value })} />
      </label>
      <label className="grid gap-1 text-sm font-bold">
        What do you need to make?
        <textarea
          className={`${inputCls} min-h-36 font-normal`} value={project.description} maxLength={2000}
          placeholder="Describe the project the way you'd explain it to a teacher: what you're building, what has to be handed in, and anything that's required (a report, slides, a demo)."
          onChange={(e) => onProjectChange({ ...project, description: e.target.value })}
        />
        <span className={`text-xs font-normal ${len > 0 && len < 10 ? 'text-over' : 'text-ink-soft'}`}>
          {len < 10 ? 'At least 10 characters' : `${len} / 2000`}
        </span>
      </label>
      <div className="flex flex-wrap items-end gap-4">
        <label className="grid gap-1 text-sm font-bold">
          Deadline
          <input type="date" className={inputCls} min={addDays(today, 1)} value={project.deadline} onChange={(e) => isIsoDate(e.target.value) && onProjectChange({ ...project, deadline: e.target.value })} />
        </label>
        <Button type="submit" disabled={!valid || loading} className="w-full sm:w-auto sm:min-w-64">
          <Sparkles size={18} className={loading ? 'animate-spin' : ''} />
          {loading ? 'Gemini is breaking your project into tasks…' : 'Break it down with AI'}
        </Button>
      </div>
      {project.deadline <= today && <p className="text-sm text-over font-bold">Pick a deadline after today.</p>}
      {error && <p className="text-sm text-over font-bold" role="alert">{error}</p>}
    </form>
  );
}
