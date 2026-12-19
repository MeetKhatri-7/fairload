'use client';

import { useState } from 'react';
import type { Member, Skill } from '@/lib/types';
import { Button, inputCls } from '@/components/ui';

function SkillDots({ skill, value, onChange }: { skill: Skill; value: number; onChange: (v: number) => void }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-sm font-bold">{skill}</span>
      <div className="flex gap-1" role="radiogroup" aria-label={`${skill} level`}>
        {[0, 1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${skill} ${n} of 5`}
            onClick={() => onChange(n)}
            className={`size-7 rounded-md text-xs font-bold border ${
              n === 0
                ? value === 0 ? 'bg-ink-soft text-white border-ink-soft' : 'border-line text-ink-soft'
                : n <= value ? 'bg-brand text-white border-brand' : 'bg-sheet border-line text-ink-soft hover:border-brand'
            }`}
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  );
}

export function MemberEditor({ initial, skills, onSave, onCancel }: { initial: Member; skills: Skill[]; onSave: (m: Member) => void; onCancel: () => void }) {
  const [m, setM] = useState<Member>(initial);
  const [error, setError] = useState('');

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (!m.name.trim()) return setError('Add a name so the team knows who this is.');
    onSave({ ...m, name: m.name.trim(), role: m.role.trim() });
  }

  return (
    <form onSubmit={save} className="grid gap-4" aria-label={initial.name ? `Edit ${initial.name}` : 'New member'}>
      <div className="grid sm:grid-cols-2 gap-3">
        <label className="grid gap-1 text-sm font-bold">
          Name
          <input className={inputCls} value={m.name} autoFocus onChange={(e) => { setM({ ...m, name: e.target.value }); setError(''); }} placeholder="e.g. Aisha" maxLength={40} />
        </label>
        <label className="grid gap-1 text-sm font-bold">
          Role
          <input className={inputCls} value={m.role} onChange={(e) => setM({ ...m, role: e.target.value })} placeholder="e.g. Designer" maxLength={40} />
        </label>
      </div>
      {error && <p className="text-sm text-over font-bold" role="alert">{error}</p>}

      <div className="grid sm:grid-cols-2 gap-3 items-end">
        <label className="grid gap-1 text-sm font-bold">
          Free hours per day for this project
          <input
            type="number" min={0} max={12} step={0.5} className={inputCls} value={m.hoursPerDay}
            onChange={(e) => setM({ ...m, hoursPerDay: Math.min(12, Math.max(0, Number(e.target.value) || 0)) })}
          />
        </label>
        <label className="flex items-center gap-2 text-sm font-bold py-2">
          <input type="checkbox" className="size-4 accent-brand" checked={m.isLeader} onChange={(e) => setM({ ...m, isLeader: e.target.checked })} />
          Team leader
        </label>
      </div>

      <fieldset className="grid gap-2">
        <legend className="text-sm font-bold mb-1">Skills <span className="font-normal text-ink-soft">(0 = can&apos;t, 5 = best on the team)</span></legend>
        {skills.map((s) => (
          <SkillDots key={s} skill={s} value={m.skills[s] ?? 0} onChange={(v) => setM({ ...m, skills: { ...m.skills, [s]: v } })} />
        ))}
      </fieldset>

      <div className="flex gap-2 justify-end">
        <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>
        <Button type="submit">Save member</Button>
      </div>
    </form>
  );
}
