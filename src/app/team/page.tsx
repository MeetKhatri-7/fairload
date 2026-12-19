'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Crown, Pencil, Plus, Trash2 } from 'lucide-react';
import { MemberEditor } from '@/components/team/member-editor';
import { Button, inputCls, linkButton, Sheet } from '@/components/ui';
import { useWorkspace } from '@/components/workspace-provider';
import { applyTeamChange } from '@/lib/engine/rebalance';
import type { Member, Workspace } from '@/lib/types';

const blankMember = (): Member => ({ id: `m${Date.now().toString(36)}`, name: '', role: '', isLeader: false, skills: {}, hoursPerDay: 2, unavailable: [] });

function topSkills(m: Member) {
  return Object.entries(m.skills).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 3);
}

export default function TeamPage() {
  const { ws, today, ready, update } = useWorkspace();
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState<Member | null>(null);
  const [newSkill, setNewSkill] = useState('');
  const hasTasks = ws.tasks.length > 0;

  /** Saves a team edit; when a plan exists, it is re-balanced with the fewest moves. */
  function commit(next: Workspace) {
    update((prev) => (prev.tasks.length ? applyTeamChange(prev, next, today) : next));
  }

  function save(m: Member) {
    const members = ws.members.some((x) => x.id === m.id) ? ws.members.map((x) => (x.id === m.id ? m : x)) : [...ws.members, m];
    commit({ ...ws, members: m.isLeader ? members.map((x) => ({ ...x, isLeader: x.id === m.id })) : members });
    setEditing(null);
    setDraft(null);
  }

  function remove(m: Member) {
    const open = ws.tasks.filter((t) => t.assigneeId === m.id && t.status !== 'done').length;
    const msg = open ? `Remove ${m.name}? Their ${open} open task${open === 1 ? '' : 's'} will be given to others.` : `Remove ${m.name} from the team?`;
    if (confirm(msg)) commit({ ...ws, members: ws.members.filter((x) => x.id !== m.id) });
  }

  function addSkill(e: React.FormEvent) {
    e.preventDefault();
    const s = newSkill.trim().replace(/\s+/g, ' ').slice(0, 24);
    if (!s || ws.skills.some((x) => x.toLowerCase() === s.toLowerCase())) return setNewSkill('');
    update((prev) => ({ ...prev, skills: [...prev.skills, s] }));
    setNewSkill('');
  }

  const sorted = useMemo(() => [...ws.members].sort((a, b) => Number(b.isLeader) - Number(a.isLeader)), [ws.members]);

  if (!ready) return <div className="mt-10 h-64 rounded-2xl bg-sheet/60 animate-pulse" />;

  return (
    <div className="pt-6 grid gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-extrabold">Who&apos;s on the team?</h1>
          <p className="mt-2 text-ink-soft max-w-[60ch]">
            Add each teammate, what they&apos;re good at, and how many hours a day they can really give this project after classes and homework.
          </p>
        </div>
        <label className="grid gap-1 text-sm font-bold w-full sm:w-64">
          Team name
          <input className={inputCls} value={ws.teamName} maxLength={40} onChange={(e) => update((p) => ({ ...p, teamName: e.target.value }))} />
        </label>
      </div>

      {hasTasks && (
        <p className="text-sm text-ink-soft -mt-4">Changes here re-balance your plan automatically. You&apos;ll see what moved on the dashboard.</p>
      )}

      <div className="grid md:grid-cols-2 gap-4">
        {sorted.map((m) =>
          editing === m.id ? (
            <Sheet key={m.id} className="p-5 md:col-span-2 border-brand">
              <MemberEditor initial={m} skills={ws.skills} onSave={save} onCancel={() => setEditing(null)} />
            </Sheet>
          ) : (
            <Sheet key={m.id} className="p-5 flex gap-4">
              <div className="grid place-items-center size-12 shrink-0 rounded-full bg-grid font-display font-extrabold text-lg">
                {m.name.slice(0, 1).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold truncate">{m.name}</h2>
                  {m.isLeader && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-mark px-2 py-0.5 text-xs font-bold"><Crown size={12} aria-hidden /> Leader</span>
                  )}
                </div>
                <p className="text-sm text-ink-soft">{m.role || 'Team member'}, {m.hoursPerDay}h free a day</p>
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {topSkills(m).map(([s, v]) => (
                    <li key={s} className="rounded-md border border-line px-2 py-0.5 text-xs font-bold">{s} {v}/5</li>
                  ))}
                  {!topSkills(m).length && <li className="text-xs text-ink-soft">No skills added yet</li>}
                </ul>
              </div>
              <div className="flex flex-col gap-1">
                <Button variant="ghost" className="!px-2 !py-1.5" onClick={() => { setEditing(m.id); setDraft(null); }} aria-label={`Edit ${m.name}`}><Pencil size={16} /></Button>
                <Button variant="danger" className="!px-2 !py-1.5" onClick={() => remove(m)} aria-label={`Remove ${m.name}`}><Trash2 size={16} /></Button>
              </div>
            </Sheet>
          ),
        )}

        {draft ? (
          <Sheet className="p-5 md:col-span-2 border-brand">
            <MemberEditor initial={draft} skills={ws.skills} onSave={save} onCancel={() => setDraft(null)} />
          </Sheet>
        ) : (
          <button
            onClick={() => { setDraft(blankMember()); setEditing(null); }}
            className="rounded-2xl border-2 border-dashed border-line hover:border-brand hover:text-brand text-ink-soft font-bold p-5 min-h-28 flex items-center justify-center gap-2"
          >
            <Plus size={18} /> Add a teammate
          </button>
        )}
      </div>

      <form onSubmit={addSkill} className="flex flex-wrap items-end gap-2">
        <label className="grid gap-1 text-sm font-bold">
          Need a skill that isn&apos;t listed?
          <input className={`${inputCls} w-56`} value={newSkill} onChange={(e) => setNewSkill(e.target.value)} placeholder="e.g. Video editing" />
        </label>
        <Button type="submit" variant="secondary" disabled={!newSkill.trim()}>Add skill</Button>
        <p className="w-full text-sm text-ink-soft">Team skills: {ws.skills.join(', ')}</p>
      </form>

      <div className="flex justify-end">
        {ws.members.length ? (
          <Link href={hasTasks ? '/dashboard' : '/project'} className={linkButton('primary')}>
            {hasTasks ? 'Back to the dashboard' : 'Next: describe the project'}
          </Link>
        ) : (
          <p className="text-ink-soft">Add at least one teammate to continue.</p>
        )}
      </div>
    </div>
  );
}
