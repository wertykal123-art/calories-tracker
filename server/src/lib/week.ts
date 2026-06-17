/**
 * Week helpers. weekStart is always a Monday at 00:00 UTC, represented as a
 * "YYYY-MM-DD" string on the wire and a Date in the DB.
 */

/** Parse "YYYY-MM-DD" into a UTC Date at midnight. */
export function parseDateUTC(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

/** Snap any "YYYY-MM-DD" to the Monday of its ISO week (UTC). */
export function normalizeWeekStart(s: string): Date {
  const date = parseDateUTC(s);
  const day = date.getUTCDay(); // 0=Sun..6=Sat
  const diff = (day + 6) % 7; // days since Monday
  date.setUTCDate(date.getUTCDate() - diff);
  date.setUTCHours(0, 0, 0, 0);
  return date;
}

/** Format a Date as "YYYY-MM-DD" (UTC). */
export function formatDateUTC(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** dayOfWeek 0..6 (Mon..Sun) for a given date relative to a weekStart Monday. */
export function dayDateUTC(weekStart: Date, dayOfWeek: number): Date {
  const d = new Date(weekStart);
  d.setUTCDate(d.getUTCDate() + dayOfWeek);
  return d;
}
