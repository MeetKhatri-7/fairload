const DAY_MS = 86_400_000;

function toUtcMs(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

function fromUtcMs(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

/** True for a real calendar date written as YYYY-MM-DD. */
export function isIsoDate(v: unknown): v is string {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const ms = toUtcMs(v);
  return Number.isFinite(ms) && fromUtcMs(ms) === v;
}

/** Adds n calendar days to an ISO date (YYYY-MM-DD), using UTC so no time zone can shift the day. */
export function addDays(iso: string, n: number): string {
  if (!isIsoDate(iso)) return iso; // never throw on a half-typed or empty date
  return fromUtcMs(toUtcMs(iso) + n * DAY_MS);
}

/** Every date from `fromIso` (inclusive) to `toExclusiveIso` (exclusive). */
export function daysInWindow(fromIso: string, toExclusiveIso: string): string[] {
  const days: string[] = [];
  if (!isIsoDate(fromIso) || !isIsoDate(toExclusiveIso)) return days;
  for (let ms = toUtcMs(fromIso), end = toUtcMs(toExclusiveIso); ms < end; ms += DAY_MS) days.push(fromUtcMs(ms));
  return days;
}

/** Number of days from a to b (b − a). */
export function daysBetween(a: string, b: string): number {
  if (!isIsoDate(a) || !isIsoDate(b)) return 0;
  return Math.round((toUtcMs(b) - toUtcMs(a)) / DAY_MS);
}

/** Today's date in the browser's local time zone. */
export function localTodayIso(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
