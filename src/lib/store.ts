import { isIsoDate } from './dates';
import { createDemoWorkspace } from './demo';
import type { Workspace } from './types';

export const STORAGE_KEY = 'fairload_ws_v1';

function defaultStorage(): Storage | undefined {
  try {
    return typeof window === 'undefined' ? undefined : window.localStorage;
  } catch {
    return undefined; // storage blocked (e.g. some private modes)
  }
}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object';

function looksLikeWorkspace(v: unknown): v is Workspace {
  if (!isObj(v) || v.version !== 1 || !Array.isArray(v.members) || !Array.isArray(v.tasks) || !Array.isArray(v.skills)) return false;
  const p = v.project;
  if (!isObj(p) || !isIsoDate(p.startDate) || !isIsoDate(p.deadline)) return false;
  const membersOk = v.members.every((m) => isObj(m) && typeof m.id === 'string' && typeof m.name === 'string' && isObj(m.skills) && typeof m.hoursPerDay === 'number' && Array.isArray(m.unavailable));
  const tasksOk = v.tasks.every((t) => isObj(t) && typeof t.id === 'string' && typeof t.title === 'string' && typeof t.estimatedHours === 'number' && ['todo', 'doing', 'done'].includes(t.status as string) && Array.isArray(t.dependsOn));
  return membersOk && tasksOk;
}

/** The saved workspace, or the demo team if nothing valid is saved or storage is unavailable. */
export function loadWorkspace(today: string, storage: Storage | undefined = defaultStorage()): Workspace {
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (looksLikeWorkspace(parsed)) {
        // The demo team is rebuilt for today so its dates and story never drift.
        return parsed.isDemo && parsed.project.startDate !== today ? createDemoWorkspace(today) : parsed;
      }
    }
  } catch {
    // corrupt JSON or blocked storage: fall through to the demo
  }
  return createDemoWorkspace(today);
}

export function saveWorkspace(ws: Workspace, storage: Storage | undefined = defaultStorage()): void {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(ws));
  } catch {
    // quota exceeded or blocked: the app keeps working in memory
  }
}

export function resetDemo(today: string, storage: Storage | undefined = defaultStorage()): Workspace {
  const ws = createDemoWorkspace(today);
  saveWorkspace(ws, storage);
  return ws;
}
