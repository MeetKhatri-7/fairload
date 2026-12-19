'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Scale } from 'lucide-react';
import { useWorkspace } from './workspace-provider';

const STEPS = [
  { href: '/team', label: 'Team' },
  { href: '/project', label: 'Project' },
  { href: '/dashboard', label: 'Dashboard' },
];

export function Nav() {
  const path = usePathname();
  const { reset } = useWorkspace();

  function onReset() {
    if (confirm('Reset to the demo team? This replaces your current team and plan.')) reset();
  }

  return (
    <header className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center gap-x-6 gap-y-3">
      <Link href="/" className="flex items-center gap-2 font-display text-xl font-extrabold tracking-tight">
        <span className="grid place-items-center size-9 rounded-lg bg-ink text-mark" aria-hidden>
          <Scale size={20} strokeWidth={2.5} />
        </span>
        FairLoad
      </Link>
      <nav aria-label="Planning steps" className="order-3 sm:order-none w-full sm:w-auto">
        <ol className="flex gap-1 rounded-xl bg-sheet border border-line p-1">
          {STEPS.map((s, i) => {
            const active = path.startsWith(s.href);
            return (
              <li key={s.href} className="flex-1 sm:flex-none">
                <Link
                  href={s.href}
                  aria-current={active ? 'page' : undefined}
                  className={`flex items-center justify-center gap-2 rounded-lg px-3 py-1.5 text-sm font-bold ${active ? 'bg-ink text-white' : 'text-ink-soft hover:text-ink hover:bg-grid/70'}`}
                >
                  <span className={`grid place-items-center size-5 rounded-full text-[11px] ${active ? 'bg-mark text-ink' : 'bg-grid text-ink'}`}>{i + 1}</span>
                  {s.label}
                </Link>
              </li>
            );
          })}
        </ol>
      </nav>
      <button onClick={onReset} className="ml-auto text-sm font-bold text-ink-soft hover:text-ink underline underline-offset-4 decoration-line">
        Reset demo
      </button>
    </header>
  );
}
