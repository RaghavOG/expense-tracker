/**
 * Calendar maths in India time (IST, UTC+05:30, no daylight saving).
 *
 * The app is ₹-only and its server runs in UTC, so the machine's local timezone must never
 * decide which day or month an expense belongs to: 01:00 IST is still "yesterday" in UTC.
 */
export const APP_TIME_ZONE = 'Asia/Kolkata';

const IST_OFFSET_MS = 330 * 60 * 1000;
const DAY_MS = 86_400_000;

/** Date whose UTC fields read as the IST wall clock. */
function toIstFields(d: Date): Date {
  return new Date(d.getTime() + IST_OFFSET_MS);
}

function istMidnight(year: number, month: number, day: number): Date {
  return new Date(Date.UTC(year, month, day) - IST_OFFSET_MS);
}

export function startOfDay(d: Date): Date {
  const x = toIstFields(d);
  return istMidnight(x.getUTCFullYear(), x.getUTCMonth(), x.getUTCDate());
}

export function endOfDay(d: Date): Date {
  return new Date(startOfDay(d).getTime() + DAY_MS - 1);
}

export function addDays(d: Date, days: number): Date {
  return new Date(d.getTime() + days * DAY_MS);
}

export function startOfMonth(d: Date): Date {
  const x = toIstFields(d);
  return istMidnight(x.getUTCFullYear(), x.getUTCMonth(), 1);
}

export function endOfMonth(d: Date): Date {
  const x = toIstFields(d);
  return new Date(istMidnight(x.getUTCFullYear(), x.getUTCMonth() + 1, 1).getTime() - 1);
}

export function startOfPreviousMonth(d: Date): Date {
  return startOfMonth(new Date(startOfMonth(d).getTime() - 1));
}

export function endOfPreviousMonth(d: Date): Date {
  return new Date(startOfMonth(d).getTime() - 1);
}

export function isDateInRange(date: Date, from?: Date, to?: Date): boolean {
  const t = date.getTime();
  if (from && t < startOfDay(from).getTime()) return false;
  if (to && t > endOfDay(to).getTime()) return false;
  return true;
}

/** Mongo filter: expenseDate in range, or legacy rows without expenseDate use createdAt. */
export function mongoEffectiveDateRange(from?: Date, to?: Date): Record<string, unknown> | null {
  if (!from && !to) return null;
  const range: Record<string, Date> = {};
  if (from) range.$gte = from;
  if (to) range.$lte = to;
  return {
    $or: [
      { expenseDate: range },
      { expenseDate: { $exists: false }, createdAt: range },
    ],
  };
}

/** YYYY-MM-DD in India time — for grouping and <input type="date">. */
export function calendarDayKey(date: Date): string {
  return toIstFields(date).toISOString().slice(0, 10);
}

/** Midday IST on a YYYY-MM-DD day, so the calendar day survives small timezone shifts. */
export function dateFromDayKey(key: string): Date {
  return new Date(`${key}T12:00:00+05:30`);
}
