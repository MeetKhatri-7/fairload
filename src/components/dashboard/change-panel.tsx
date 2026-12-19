import { ArrowRight, X } from 'lucide-react';
import type { ChangeSummary, Member } from '@/lib/types';
import { hours, RiskPill } from '@/components/ui';

export function ChangePanel({ change, members, headline, onDismiss }: { change: ChangeSummary; members: Member[]; headline?: string; onDismiss: () => void }) {
  const nameOf = (id: string | null) => (id ? members.find((m) => m.id === id)?.name ?? 'Former member' : 'Nobody');
  return (
    <section className="relative rounded-2xl border-2 border-ink bg-sheet p-5 shadow-[6px_6px_0_var(--color-mark)]" aria-labelledby="change-title" role="status">
      <button onClick={onDismiss} className="absolute right-3 top-3 rounded-lg p-1.5 text-ink-soft hover:bg-grid" aria-label="Close what changed"><X size={18} /></button>
      {headline && <p className="text-sm font-bold text-ink-soft">{headline}</p>}
      <h2 id="change-title" className="text-2xl font-bold pr-8"><span className="mark">{change.note}</span></h2>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
        <span className="text-ink-soft font-bold">Deadline</span>
        <RiskPill status={change.riskBefore} size="sm" />
        <ArrowRight size={16} aria-label="became" />
        <RiskPill status={change.riskAfter} size="sm" />
      </div>
      {change.moves.length > 0 && (
        <ul className="mt-4 grid gap-2">
          {change.moves.map((m) => (
            <li key={m.taskId} className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl bg-grid/60 px-3 py-2">
              <span className="font-bold">{m.taskTitle}</span>
              <span className="text-ink-soft">({hours(m.hours)})</span>
              <span className="ml-auto flex items-center gap-1.5 text-sm font-bold">
                {nameOf(m.fromId)} <ArrowRight size={14} aria-label="to" /> {nameOf(m.toId)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
