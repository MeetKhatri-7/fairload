'use client';

import { useEffect, useRef, useState } from 'react';
import { CalendarOff } from 'lucide-react';
import { addDays } from '@/lib/dates';
import type { Member } from '@/lib/types';
import { Button, inputCls } from '@/components/ui';

const REASONS = ['Exams', 'Sick', 'Family event', 'Other'];

export interface AwayRequest { memberId: string; days: string[]; reason: string }

/** "Someone can't work?" Picks a teammate and the days they're away. */
export function UnavailableDialog({ open, members, today, deadline, onClose, onConfirm }: {
  open: boolean; members: Member[]; today: string; deadline: string; onClose: () => void; onConfirm: (r: AwayRequest) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [memberId, setMemberId] = useState('');
  const [from, setFrom] = useState(today);
  const [count, setCount] = useState(3);
  const [reason, setReason] = useState(REASONS[0]);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const chosen = memberId || members[0]?.id || '';
  const days = Array.from({ length: count }, (_, i) => addDays(from, i));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!chosen) return;
    onConfirm({ memberId: chosen, days, reason });
  }

  return (
    <dialog
      ref={ref} onClose={onClose}
      className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-2xl border border-line bg-sheet p-0 text-ink shadow-[8px_8px_0_var(--color-ink)] backdrop:bg-ink/40"
      aria-labelledby="away-title"
    >
      <form onSubmit={submit} className="grid gap-4 p-6">
        <div className="flex items-center gap-2">
          <CalendarOff className="text-brand" aria-hidden />
          <h2 id="away-title" className="text-2xl font-bold">Someone can&apos;t work?</h2>
        </div>
        <p className="text-ink-soft -mt-2">FairLoad will move only the work that no longer fits, and show you exactly what changed.</p>
        <label className="grid gap-1 text-sm font-bold">
          Who
          <select className={inputCls} value={chosen} onChange={(e) => setMemberId(e.target.value)}>
            {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="grid gap-1 text-sm font-bold">
            From
            <input type="date" className={inputCls} value={from} min={today} max={addDays(deadline, -1)} onChange={(e) => e.target.value && setFrom(e.target.value)} />
          </label>
          <label className="grid gap-1 text-sm font-bold">
            For how many days
            <input type="number" className={inputCls} min={1} max={14} value={count} onChange={(e) => setCount(Math.min(14, Math.max(1, Number(e.target.value) || 1)))} />
          </label>
        </div>
        <fieldset className="grid gap-1">
          <legend className="text-sm font-bold mb-1">Why</legend>
          <div className="flex flex-wrap gap-2">
            {REASONS.map((r) => (
              <label key={r} className={`cursor-pointer rounded-full border px-3 py-1 text-sm font-bold ${reason === r ? 'bg-ink text-white border-ink' : 'border-line'}`}>
                <input type="radio" name="reason" className="sr-only" checked={reason === r} onChange={() => setReason(r)} />{r}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit">Re-plan around it</Button>
        </div>
      </form>
    </dialog>
  );
}
