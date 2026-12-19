'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { BrainCircuit, FileText, Info } from 'lucide-react';
import { BriefForm, type BreakdownResult } from '@/components/project/brief-form';
import { TaskReviewTable } from '@/components/project/task-review-table';
import { Button, linkButton, Sheet } from '@/components/ui';
import { useWorkspace } from '@/components/workspace-provider';
import { assignAll } from '@/lib/engine/assign';

export default function ProjectPage() {
  const router = useRouter();
  const { ws, today, ready, update } = useWorkspace();
  const [notice, setNotice] = useState('');

  function onTasks(r: BreakdownResult) {
    update((p) => ({ ...p, tasks: r.tasks, aiSource: r.source, lastChange: null }));
    setNotice(r.notice ?? '');
  }

  function assign() {
    update((p) => ({ ...p, project: { ...p.project, startDate: today }, tasks: assignAll({ ...p, project: { ...p.project, startDate: today } }, today), lastChange: null }));
    router.push('/dashboard');
  }

  if (!ready) return <div className="mt-10 h-64 rounded-2xl bg-sheet/60 animate-pulse" />;

  const canAssign = ws.members.length > 0 && ws.tasks.length > 0;

  return (
    <div className="pt-6 grid gap-8">
      <div>
        <h1 className="text-4xl font-extrabold">What&apos;s the project?</h1>
        <p className="mt-2 text-ink-soft max-w-[60ch]">
          Describe it in your own words. Gemini suggests the tasks, you check and edit them, then FairLoad shares them out fairly.
        </p>
      </div>

      <Sheet className="p-5 sm:p-6">
        <BriefForm
          project={ws.project} skills={ws.skills} today={today} hasTasks={ws.tasks.length > 0}
          onProjectChange={(project) => update((p) => ({ ...p, project }))} onTasks={onTasks}
        />
      </Sheet>

      {ws.tasks.length > 0 && (
        <Sheet className="p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h2 className="text-2xl font-bold">Check the tasks</h2>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-grid px-3 py-1 text-sm font-bold">
              {ws.aiSource === 'gemini' ? <><BrainCircuit size={15} aria-hidden /> Suggested by Gemini</> : <><FileText size={15} aria-hidden /> Starter plan</>}
            </span>
          </div>
          {notice && (
            <p className="mb-4 flex gap-2 rounded-lg bg-near-bg text-near p-3 text-sm font-bold"><Info size={18} className="shrink-0" aria-hidden />{notice}</p>
          )}
          <p className="mb-3 text-sm text-ink-soft">Hours are AI estimates, so adjust anything that looks wrong. Nothing is assigned until you press the button.</p>
          <TaskReviewTable tasks={ws.tasks} skills={ws.skills} onChange={(tasks) => update((p) => ({ ...p, tasks }))} />
        </Sheet>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/team" className={linkButton('ghost')}>Back to the team</Link>
        <div className="flex items-center gap-3">
          {!ws.members.length && <span className="text-sm text-ink-soft">Add teammates first.</span>}
          {ws.members.length > 0 && !ws.tasks.length && <span className="text-sm text-ink-soft">Break the project down to get tasks.</span>}
          <Button onClick={assign} disabled={!canAssign}>Share out the tasks fairly</Button>
        </div>
      </div>
    </div>
  );
}
