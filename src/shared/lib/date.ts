/** Seed-time helpers — produce ISO timestamps anchored to today at 00:00. */
const dayStart = new Date();
dayStart.setHours(0, 0, 0, 0);

function at(base: Date, hours: number, minutes: number): string {
  const d = new Date(base);
  d.setHours(hours, minutes, 0, 0);
  return d.toISOString();
}

export function todayAt(hours: number, minutes = 0): string {
  return at(dayStart, hours, minutes);
}

export function daysAgoAt(days: number, hours: number, minutes = 0): string {
  const d = new Date(dayStart);
  d.setDate(d.getDate() - days);
  return at(d, hours, minutes);
}

export function daysAheadAt(days: number, hours: number, minutes = 0): string {
  const d = new Date(dayStart);
  d.setDate(d.getDate() + days);
  return at(d, hours, minutes);
}

/**
 * Local-timezone-correct calendar date (yyyy-mm-dd) for a Date.
 * Unlike a raw `toISOString()`, this never rolls a day forward/back when the
 * local offset crosses UTC midnight.
 */
export function toISODate(d: Date): string {
  const x = new Date(d);
  x.setMinutes(x.getMinutes() - x.getTimezoneOffset());
  return x.toISOString().slice(0, 10);
}

/** Compact relative time, e.g. "just now", "12m ago", "3h ago", "2d ago". */
export function timeAgo(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const min = Math.round(diffMs / 60_000);
  if (min < 1) return "just now";
  if (min < 60) return `${min}m ago`;
  const hr = Math.round(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const day = Math.round(hr / 24);
  if (day === 1) return "yesterday";
  if (day < 7) return `${day}d ago`;
  return `${Math.round(day / 7)}w ago`;
}
