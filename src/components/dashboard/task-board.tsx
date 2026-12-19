import type { Member, Task, TaskStatus } from '@/lib/types';
import { hours } from '@/components/ui';

const COLUMNS: { status: TaskStatus; label: string }[] = [
  { status: 'todo', label: 'To do' },
  { status: 'doing', label: 'Doing' },
  { status: 'done', label: 'Done' },
];

export function TaskBoard({ tasks, members, movedIds, onStatus }: {
  tasks: Task[]; members: Member[]; movedIds: Set<string>; onStatus: (id: string, s: TaskStatus) => void;
}) {
  const nameOf = new Map(members.map((m) => [m.id, m.name]));
  return (
    <div className="grid lg:grid-cols-3 gap-4">
      {COLUMNS.map((col) => {
        const list = tasks.filter((t) => t.status === col.status);
        return (
          <section key={col.status} className="bg-sheet/70 border border-line rounded-2xl p-3" aria-label={col.label}>
            <h3 className="font-bold px-1 pb-2">{col.label} <span className="text-ink-soft font-normal">{list.length}</span></h3>
            <ul className="grid gap-2">
              {list.map((t) => (
                <li key={`${t.id}-${t.assigneeId}`} className={`bg-sheet border border-line rounded-xl p-3 ${movedIds.has(t.id) ? 'just-moved' : ''}`}>
                  <div className="flex items-start justify-between gap-2">
                    <p className={`font-bold leading-snug ${t.status === 'done' ? 'line-through text-ink-soft' : ''}`}>{t.title}</p>
                    <span className="shrink-0 text-sm font-bold">{hours(t.estimatedHours)}</span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="rounded-md bg-grid px-1.5 py-0.5 font-bold">{t.skill}</span>
                    <span className="rounded-md border border-line px-1.5 py-0.5 font-bold">
                      {t.assigneeId ? nameOf.get(t.assigneeId) ?? 'Former member' : 'Not assigned'}
                    </span>
                    {t.priority === 'high' && <span className="rounded-md bg-over-bg text-over px-1.5 py-0.5 font-bold">High priority</span>}
                  </div>
                  {t.reason && t.status !== 'done' && <p className="mt-1.5 text-xs text-ink-soft">Why: {t.reason}</p>}
                  <label className="mt-2 flex items-center gap-2 text-xs text-ink-soft">
                    Status
                    <select
                      className="rounded-md border border-line bg-sheet px-1.5 py-1 text-xs font-bold text-ink"
                      value={t.status} onChange={(e) => onStatus(t.id, e.target.value as TaskStatus)}
                      aria-label={`Status of ${t.title}`}
                    >
                      <option value="todo">To do</option><option value="doing">Doing</option><option value="done">Done</option>
                    </select>
                  </label>
                </li>
              ))}
              {!list.length && <li className="text-sm text-ink-soft px-1 pb-2">Nothing here yet.</li>}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
