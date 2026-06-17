import { addDays, format, startOfWeek } from "date-fns";
import { cs } from "date-fns/locale";

/** Monday-of-week as "YYYY-MM-DD" for a given date (local). */
export function weekStartOf(date: Date): string {
  return format(startOfWeek(date, { weekStartsOn: 1 }), "yyyy-MM-dd");
}

export function todayWeekStart(): string {
  return weekStartOf(new Date());
}

/** Shift a weekStart string by N weeks. */
export function shiftWeek(weekStart: string, weeks: number): string {
  const d = new Date(weekStart + "T00:00:00");
  return weekStartOf(addDays(d, weeks * 7));
}

/** Human label like "15. – 21. čvn". */
export function weekLabel(weekStart: string): string {
  const start = new Date(weekStart + "T00:00:00");
  const end = addDays(start, 6);
  const sameMonth = start.getMonth() === end.getMonth();
  return sameMonth
    ? `${format(start, "d.", { locale: cs })} – ${format(end, "d. MMM", { locale: cs })}`
    : `${format(start, "d. MMM", { locale: cs })} – ${format(end, "d. MMM", { locale: cs })}`;
}

/** Date for a given dayOfWeek (0=Mon) within a weekStart. */
export function dateForDay(weekStart: string, dayOfWeek: number): Date {
  return addDays(new Date(weekStart + "T00:00:00"), dayOfWeek);
}

/** 0=Mon..6=Sun for today, or -1 if today is outside the given week. */
export function todayIndexIn(weekStart: string): number {
  const today = format(new Date(), "yyyy-MM-dd");
  for (let i = 0; i < 7; i++) {
    if (format(dateForDay(weekStart, i), "yyyy-MM-dd") === today) return i;
  }
  return -1;
}

export function isoToday(): string {
  return format(new Date(), "yyyy-MM-dd");
}
