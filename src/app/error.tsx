'use client'; // Error boundaries must be Client Components

import { useEffect } from 'react';
import { localTodayIso } from '@/lib/dates';
import { resetDemo } from '@/lib/store';

export default function Error({ error }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  function restore() {
    resetDemo(localTodayIso());
    // A full page load on purpose: the in-memory store must re-read the restored data.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign('/dashboard');
  }

  return (
    <div className="mt-16 mx-auto max-w-lg rounded-2xl border border-line bg-sheet p-8 text-center grid gap-4">
      <h1 className="text-3xl font-extrabold">This page couldn&apos;t load</h1>
      <p className="text-ink-soft">Some saved data looks damaged. Restoring the demo team will fix it. Your own team on this browser will be replaced.</p>
      <div className="flex justify-center gap-3">
        <button onClick={restore} className="rounded-lg bg-brand px-4 py-2.5 font-bold text-white">Restore the demo team</button>
        <button onClick={() => window.location.reload()} className="rounded-lg border border-line px-4 py-2.5 font-bold">Reload</button>
      </div>
    </div>
  );
}
