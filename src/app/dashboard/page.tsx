'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { CalendarOff, Shuffle } from 'lucide-react';
import { ChangePanel } from '@/components/dashboard/change-panel';
import { RiskBanner } from '@/components/dashboard/risk-banner';
import { TaskBoard } from '@/components/dashboard/task-board';
import { UnavailableDialog, type AwayRequest } from '@/components/dashboard/unavailable-dialog';
import { WorkloadCard } from '@/components/dashboard/workload-card';
import { LoadChart } from '@/components/load-chart';
import { Button, linkButton, Sheet } from '@/components/ui';
import { useWorkspace } from '@/components/workspace-provider';
import { daysBetween } from '@/lib/dates';
import { computeLoads } from '@/lib/engine/loads';
import { applyTeamChange } from '@/lib/engine/rebalance';
import { assessRisk } from '@/lib/engine/risk';
import type { TaskStatus, Workspace } from '@/lib/types';

function deadlineText(deadline: string, today: string) {
  const d = new Date(`${deadline}T00:00:00Z`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
  const left = daysBetween(today, deadline);
  return `Due ${d}, ${left > 1 ? `${left} days left` : left === 1 ? '1 day left' : left === 0 ? 'due today' : 'deadline passed'}`;
}

export default function DashboardPage() {
  const { ws, today, ready, update } = useWorkspace();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [headline, setHeadline] = useState('');

  const loads = useMemo(() => computeLoads(ws, today), [ws, today]);
  const risk = useMemo(() => assessRisk(ws, today), [ws, today]);
  const movedIds = useMemo(() => new Set(ws.lastChange?.moves.map((m) => m.taskId) ?? []), [ws.lastChange]);
  const receivers = useMemo(() => new Set(ws.lastChange?.moves.map((m) => m.toId).filter((x): x is string => !!x) ?? []), [ws.lastChange]);

  function changeTeam(fn: (ws: Workspace) => Workspace) {
    update((prev) => applyTeamChange(prev, fn(prev), today));
  }

  function markAway({ memberId, days, reason }: AwayRequest) {
    const name = ws.members.find((m) => m.id === memberId)?.name ?? 'Someone';
    setHeadline(`${name} is away for ${days.length} day${days.length === 1 ? '' : 's'} (${reason.toLowerCase()}).`);
    changeTeam((p) => ({ ...p, members: p.members.map((m) => (m.id === memberId ? { ...m, unavailable: [...new Set([...m.unavailable, ...days])] } : m)) }));
    setDialogOpen(false);
  }

  function clearAway(memberId: string) {
    const name = ws.members.find((m) => m.id === memberId)?.name ?? 'Someone';
    setHeadline(`${name} is available again.`);
    changeTeam((p) => ({ ...p, members: p.members.map((m) => (m.id === memberId ? { ...m, unavailable: [] } : m)) }));
  }

  function rebalanceNow() {
    setHeadline('Re-planned with the latest hours and skills.');
    changeTeam((p) => p);
  }

  function setStatus(id: string, status: TaskStatus) {
    update((p) => ({ ...p, tasks: p.tasks.map((t) => (t.id === id ? { ...t, status } : t)) }));
  }

  if (!ready) return <div className="mt-10 h-96 rounded-2xl bg-sheet/60 animate-pulse" />;

  if (!ws.members.length || !ws.tasks.length) {
    return (
      <Sheet className="mt-10 p-8 text-center grid gap-4 justify-items-center">
        <h1 className="text-3xl font-extrabold">{!ws.members.length ? 'Add your team first' : 'No tasks yet'}</h1>
        <p className="text-ink-soft max-w-[48ch]">
          {!ws.members.length
            ? 'The dashboard shows who is doing what. Start by adding your teammates, their skills and their free time.'
            : 'Describe the project and let Gemini break it into tasks. Then share them out fairly.'}
        </p>
        <Link href={!ws.members.length ? '/team' : '/project'} className={linkButton('primary')}>
          {!ws.members.length ? 'Add teammates' : 'Describe the project'}
        </Link>
      </Sheet>
    );
  }

  const showChange = !!ws.lastChange;

  return (
    <div className="pt-6 grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="font-bold text-ink-soft">{ws.teamName}</p>
          <h1 className="text-3xl sm:text-4xl font-extrabold">{ws.project.title || 'Our project'}</h1>
          <p className="mt-1 text-ink-soft">{deadlineText(ws.project.deadline, today)}</p>
        </div>
        <Button onClick={() => setDialogOpen(true)}><CalendarOff size={18} /> Someone can&apos;t work?</Button>
      </div>

      <RiskBanner risk={risk} />
      {risk.status !== 'on-track' && (loads.some((l) => l.level === 'over') || ws.tasks.some((t) => t.status !== 'done' && !t.assigneeId)) && (
        <div className="-mt-3 flex justify-end">
          <Button variant="secondary" onClick={rebalanceNow}><Shuffle size={16} /> Rebalance now</Button>
        </div>
      )}

      {showChange && (
        <ChangePanel change={ws.lastChange!} members={ws.members} headline={headline} onDismiss={() => { setHeadline(''); update((p) => ({ ...p, lastChange: null })); }} />
      )}

      <Sheet className="p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-6">
          <h2 className="text-2xl font-bold">Is the work shared fairly?</h2>
          <p className="text-sm text-ink-soft">Each bar is a person&apos;s planned hours compared with their own free time.</p>
        </div>
        <LoadChart members={ws.members} loads={loads} highlight={showChange ? receivers : undefined} />
      </Sheet>

      <section aria-label="Team members" className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        {ws.members.map((m) => (
          <WorkloadCard
            key={m.id} member={m} load={loads.find((l) => l.memberId === m.id)!}
            tasks={ws.tasks.filter((t) => t.assigneeId === m.id)} highlighted={showChange && receivers.has(m.id)}
            onClearAway={() => clearAway(m.id)}
          />
        ))}
      </section>

      <section className="grid gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-2xl font-bold">Tasks</h2>
          <Link href="/project" className="text-sm font-bold text-brand underline underline-offset-4">Edit tasks</Link>
        </div>
        <TaskBoard tasks={ws.tasks} members={ws.members} movedIds={showChange ? movedIds : new Set()} onStatus={setStatus} />
      </section>

      <UnavailableDialog
        open={dialogOpen} members={ws.members} today={today} deadline={ws.project.deadline}
        onClose={() => setDialogOpen(false)} onConfirm={markAway}
      />
    </div>
  );
}
