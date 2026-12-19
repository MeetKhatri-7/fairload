'use client';

import { useCallback, useSyncExternalStore } from 'react';
import { localTodayIso } from '@/lib/dates';
import { createDemoWorkspace, emptyWorkspace } from '@/lib/demo';
import { loadWorkspace, resetDemo, saveWorkspace } from '@/lib/store';
import type { Workspace } from '@/lib/types';

/*
 * A tiny browser-side store: the workspace lives in memory, is saved to localStorage on every change,
 * and is read from localStorage the first time a component asks for it in the browser.
 * On the server (and during hydration) there is no snapshot, so `ready` is false.
 */
interface Snapshot {
  ws: Workspace;
  today: string;
}

let snapshot: Snapshot | null = null;
const listeners = new Set<() => void>();

function getSnapshot(): Snapshot {
  if (!snapshot) {
    const today = localTodayIso();
    snapshot = { ws: loadWorkspace(today), today };
  }
  return snapshot;
}

const getServerSnapshot = (): Snapshot | null => null;

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function setWorkspace(ws: Workspace, save = true) {
  const { today } = getSnapshot();
  snapshot = { ws, today };
  if (save) saveWorkspace(ws);
  listeners.forEach((l) => l());
}

const FALLBACK: Snapshot = { ws: createDemoWorkspace('2026-01-01'), today: '2026-01-01' };

export function useWorkspace() {
  const snap = useSyncExternalStore<Snapshot | null>(subscribe, getSnapshot, getServerSnapshot);
  const { ws, today } = snap ?? FALLBACK;

  const update = useCallback((fn: (ws: Workspace) => Workspace) => setWorkspace(fn(getSnapshot().ws)), []);
  const reset = useCallback(() => setWorkspace(resetDemo(getSnapshot().today), false), []);
  const startEmpty = useCallback(() => setWorkspace(emptyWorkspace(getSnapshot().today)), []);

  return { ws, today, ready: snap !== null, update, reset, startEmpty };
}
