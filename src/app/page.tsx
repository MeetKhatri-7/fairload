'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo } from 'react';
import { BrainCircuit, MessageSquareQuote, RefreshCcw } from 'lucide-react';
import { LoadChart } from '@/components/load-chart';
import { linkButton, Button, Sheet } from '@/components/ui';
import { useWorkspace } from '@/components/workspace-provider';
import { createDemoWorkspace } from '@/lib/demo';
import { computeLoads } from '@/lib/engine/loads';

const FEATURES = [
  { icon: BrainCircuit, title: 'AI breaks the project down', text: 'Describe the project in your own words. Gemini turns it into tasks with skills, hours and what has to happen first.' },
  { icon: MessageSquareQuote, title: 'Every assignment says why', text: '“Design 5/5, 6h free after this.” Tasks go to the right person by skill and free time, and nobody gets buried.' },
  { icon: RefreshCcw, title: 'Re-plan in one click', text: 'Someone has exams or falls sick? Mark them away and FairLoad moves only the work that no longer fits.' },
];

export default function Home() {
  const router = useRouter();
  const { today, ws, startEmpty } = useWorkspace();
  const demo = useMemo(() => createDemoWorkspace(today), [today]);
  const loads = useMemo(() => computeLoads(demo, today), [demo, today]);

  function planOwn() {
    if (ws.members.length && !confirm('Start a new, empty team? Your current team and plan will be replaced.')) return;
    startEmpty();
    router.push('/team');
  }

  return (
    <>
      <section className="grid lg:grid-cols-[1.1fr_1fr] gap-10 lg:gap-14 items-center pt-8 sm:pt-14">
        <div>
          <h1 className="text-[2.6rem] sm:text-6xl font-extrabold leading-[1.02]">
            Every teammate gets a <span className="mark">fair share</span>.
          </h1>
          <p className="mt-5 text-lg text-ink-soft max-w-[52ch]">
            Group projects go wrong when work is split by who speaks up, overload stays hidden until the night before, and nobody re-plans
            when someone gets sick. FairLoad plans your student team&apos;s project around each person&apos;s skills and free time.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/dashboard" className={linkButton('primary')}>Open the live demo</Link>
            <Button variant="secondary" onClick={planOwn}>Plan my own team</Button>
          </div>
        </div>

        <Sheet className="p-5 sm:p-7 shadow-[6px_6px_0_var(--color-ink)]">
          <div className="flex items-baseline justify-between gap-4 mb-6">
            <h2 className="text-lg font-bold">Team Nova, 10 days to the science fair</h2>
            <span className="text-sm text-ink-soft whitespace-nowrap">hours planned vs. free</span>
          </div>
          <LoadChart members={demo.members} loads={loads} height={200} />
        </Sheet>
      </section>

      <section className="mt-20 grid sm:grid-cols-3 gap-8" aria-label="What FairLoad does">
        {FEATURES.map(({ icon: Icon, title, text }) => (
          <div key={title}>
            <Icon className="text-brand" size={26} strokeWidth={2.2} aria-hidden />
            <h3 className="mt-3 text-xl font-bold">{title}</h3>
            <p className="mt-2 text-ink-soft">{text}</p>
          </div>
        ))}
      </section>
    </>
  );
}
