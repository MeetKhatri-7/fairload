import { CalendarOff, Crown, X } from 'lucide-react';
import type { Member, MemberLoad, Task } from '@/lib/types';
import { hours, LEVEL_BAR, LEVEL_TEXT, loadPercent } from '@/components/ui';

const LEVEL_NOTE = { ok: '', near: 'Close to their limit', over: 'Overloaded' };

function formatDays(days: string[]) {
  const fmt = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  if (days.length === 1) return fmt(days[0]);
  return `${fmt(days[0])} to ${fmt(days[days.length - 1])} (${days.length} days)`;
}

export function WorkloadCard({ member, load, tasks, highlighted, onClearAway }: {
  member: Member; load: MemberLoad; tasks: Task[]; highlighted: boolean; onClearAway: () => void;
}) {
  const open = tasks.filter((t) => t.status !== 'done');
  const away = [...member.unavailable].sort();
  const width = Number.isFinite(load.ratio) ? Math.min(load.ratio, 1) * 100 : 100;

  return (
    <article className={`bg-sheet border rounded-2xl p-4 ${load.level === 'over' ? 'border-over/60' : 'border-line'} ${highlighted ? 'ring-4 ring-mark' : ''}`}>
      <header className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-bold text-lg flex items-center gap-1.5 truncate">
            {member.name}
            {member.isLeader && <Crown size={15} className="text-near shrink-0" aria-label="Leader" />}
          </h3>
          <p className="text-sm text-ink-soft truncate">{member.role || 'Team member'}</p>
        </div>
        <div className="text-right shrink-0">
          <div className={`font-display text-2xl font-extrabold leading-none ${LEVEL_TEXT[load.level]}`}>{loadPercent(load)}</div>
          {LEVEL_NOTE[load.level] && <div className={`text-xs font-bold ${LEVEL_TEXT[load.level]}`}>{LEVEL_NOTE[load.level]}</div>}
        </div>
      </header>

      <div className="mt-3 h-3 rounded-full bg-grid overflow-hidden" role="meter" aria-valuemin={0} aria-valuemax={Math.max(load.capacity, load.assigned)} aria-valuenow={load.assigned} aria-label={`${member.name}'s workload`}>
        <div className={`h-full rounded-full transition-[width] duration-700 ${LEVEL_BAR[load.level]}`} style={{ width: `${width}%` }} />
      </div>
      <p className="mt-1.5 text-sm text-ink-soft">
        {hours(load.assigned)} of work, {load.capacity === 0 ? 'no free time before the deadline' : `${hours(load.capacity)} free before the deadline`}
      </p>

      {away.length > 0 && (
        <p className="mt-2 flex items-center gap-1.5 rounded-lg bg-grid/70 px-2 py-1 text-sm">
          <CalendarOff size={15} aria-hidden /> Away {formatDays(away)}
          <button onClick={onClearAway} className="ml-auto rounded p-0.5 hover:bg-line" aria-label={`Clear ${member.name}'s away days`}><X size={14} /></button>
        </p>
      )}

      <ul className="mt-3 grid gap-1 text-sm">
        {open.slice(0, 4).map((t) => <li key={t.id} className="truncate">{t.title} <span className="text-ink-soft">({hours(t.estimatedHours)})</span></li>)}
        {open.length > 4 && <li className="text-ink-soft">and {open.length - 4} more</li>}
        {open.length === 0 && <li className="text-ink-soft">No open tasks</li>}
      </ul>
    </article>
  );
}
