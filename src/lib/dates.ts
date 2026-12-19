const DAY_MS = 86_400_000;

function toUtcMs(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

function fromUtcMs(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

/** Adds n calendar days to an ISO date (YYYY-MM-DD), using UTC so no time zone can shift the day. */
export function addDays(iso: string, n: number): string {
  return fromUtcMs(toUtcMs(iso) + n * DAY_MS);
}

/** Every date from `fromIso` (inclusive) to `toExclusiveIso` (exclusive). */
export function daysInWindow(fromIso: string, toExclusiveIso: string): string[] {
  const days: string[] = [];
  for (let ms = toUtcMs(fromIso), end = toUtcMs(toExclusiveIso); ms < end; ms += DAY_MS) days.push(fromUtcMs(ms));
  return days;
}

/** Number of days from a to b (b − a). */
export function daysBetween(a: string, b: string): number {
  return Math.round((toUtcMs(b) - toUtcMs(a)) / DAY_MS);
}

/** Today's date in the browser's local time zone. */
export function localTodayIso(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
