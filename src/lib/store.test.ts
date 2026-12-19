import { describe, expect, it } from 'vitest';
import { loadWorkspace, resetDemo, saveWorkspace, STORAGE_KEY } from './store';
import { emptyWorkspace } from './demo';

const TODAY = '2026-12-19';

function memStorage(initial: Record<string, string> = {}): Storage {
  const data = new Map(Object.entries(initial));
  return {
    get length() { return data.size; },
    clear: () => data.clear(),
    getItem: (k) => data.get(k) ?? null,
    key: (i) => [...data.keys()][i] ?? null,
    removeItem: (k) => void data.delete(k),
    setItem: (k, v) => void data.set(k, String(v)),
  };
}
const throwing: Storage = { ...memStorage(), getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } };

describe('store', () => {
  it('loads the demo when nothing is saved', () => expect(loadWorkspace(TODAY, memStorage()).members).toHaveLength(5));
  it('falls back to the demo on corrupt JSON', () => expect(loadWorkspace(TODAY, memStorage({ [STORAGE_KEY]: '{oops' })).members).toHaveLength(5));
  it('falls back to the demo on an unknown version', () =>
    expect(loadWorkspace(TODAY, memStorage({ [STORAGE_KEY]: JSON.stringify({ version: 99 }) })).members).toHaveLength(5));
  it('falls back to the demo when storage throws', () => expect(loadWorkspace(TODAY, throwing).members).toHaveLength(5));
  it('saving never throws even when storage is blocked', () => expect(() => saveWorkspace(emptyWorkspace(TODAY), throwing)).not.toThrow());
  it('round-trips a saved workspace', () => {
    const s = memStorage();
    const ws = { ...emptyWorkspace(TODAY), teamName: 'Round Trip' };
    saveWorkspace(ws, s);
    expect(loadWorkspace(TODAY, s)).toEqual(ws);
  });
  it('resetDemo overwrites what was saved', () => {
    const s = memStorage();
    saveWorkspace(emptyWorkspace(TODAY), s);
    expect(resetDemo(TODAY, s).members).toHaveLength(5);
    expect(loadWorkspace(TODAY, s).members).toHaveLength(5);
  });
});
