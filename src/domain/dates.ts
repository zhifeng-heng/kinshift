/**
 * Calendar-date helpers.
 *
 * A roster day is a wall-calendar date, not an instant, so it is stored as an ISO
 * `YYYY-MM-DD` string. Day arithmetic uses UTC so a daylight-saving change can never
 * shift a date. Only when a shift needs real start/end instants do we build local
 * `Date`s (see `localDateTime`), which lets the platform apply the user's time zone.
 */

export type ISODate = string; // YYYY-MM-DD
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = Sunday

const ISO_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const HHMM_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function isISODate(value: string): value is ISODate {
  const m = ISO_RE.exec(value);
  if (!m) return false;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  return mo >= 1 && mo <= 12 && d >= 1 && d <= daysInMonth(y, mo);
}

export function parseISODate(iso: ISODate): { year: number; month: number; day: number } {
  const m = ISO_RE.exec(iso);
  if (!m) throw new Error(`Invalid ISO date: ${iso}`);
  return { year: Number(m[1]), month: Number(m[2]), day: Number(m[3]) };
}

export function makeISODate(year: number, month: number, day: number): ISODate {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** The local calendar date of an instant (what the user sees on their phone). */
export function toISODate(date: Date): ISODate {
  return makeISODate(date.getFullYear(), date.getMonth() + 1, date.getDate());
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function utcMs(iso: ISODate): number {
  const { year, month, day } = parseISODate(iso);
  return Date.UTC(year, month - 1, day);
}

export function addDays(iso: ISODate, days: number): ISODate {
  const d = new Date(utcMs(iso) + days * 86_400_000);
  return makeISODate(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
}

/** Whole days from `a` to `b` (positive when b is later). */
export function diffDays(a: ISODate, b: ISODate): number {
  return Math.round((utcMs(b) - utcMs(a)) / 86_400_000);
}

export function weekday(iso: ISODate): Weekday {
  return new Date(utcMs(iso)).getUTCDay() as Weekday;
}

export function compareISO(a: ISODate, b: ISODate): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** Inclusive list of dates from `start` to `end`. */
export function dateRange(start: ISODate, end: ISODate): ISODate[] {
  const n = diffDays(start, end);
  if (n < 0) return [];
  return Array.from({ length: n + 1 }, (_, i) => addDays(start, i));
}

export function startOfMonth(iso: ISODate): ISODate {
  const { year, month } = parseISODate(iso);
  return makeISODate(year, month, 1);
}

export function endOfMonth(iso: ISODate): ISODate {
  const { year, month } = parseISODate(iso);
  return makeISODate(year, month, daysInMonth(year, month));
}

export function addMonths(iso: ISODate, months: number): ISODate {
  const { year, month, day } = parseISODate(iso);
  const total = year * 12 + (month - 1) + months;
  const y = Math.floor(total / 12);
  const m = (total % 12) + 1;
  return makeISODate(y, m, Math.min(day, daysInMonth(y, m)));
}

export function isSameMonth(a: ISODate, b: ISODate): boolean {
  return a.slice(0, 7) === b.slice(0, 7);
}

/**
 * The dates shown in a month grid: whole weeks covering the month, starting on
 * `weekStartsOn`. Returns 5 or 6 rows (35 or 42 dates), never padding an empty row.
 */
export function monthGrid(monthDate: ISODate, weekStartsOn: 0 | 1): ISODate[] {
  const first = startOfMonth(monthDate);
  const last = endOfMonth(monthDate);
  const lead = (weekday(first) - weekStartsOn + 7) % 7;
  const gridStart = addDays(first, -lead);
  const daysCovered = lead + diffDays(first, last) + 1;
  const rows = Math.ceil(daysCovered / 7);
  return Array.from({ length: rows * 7 }, (_, i) => addDays(gridStart, i));
}

/** Weekday indices in display order for a week starting on `weekStartsOn`. */
export function weekdayOrder(weekStartsOn: 0 | 1): Weekday[] {
  return Array.from({ length: 7 }, (_, i) => ((i + weekStartsOn) % 7) as Weekday);
}

// ---------------------------------------------------------------------------
// Times of day
// ---------------------------------------------------------------------------

export function isHHMM(value: string): boolean {
  return HHMM_RE.test(value);
}

/** Minutes after midnight for an `HH:mm` string. */
export function parseHHMM(value: string): number {
  const m = HHMM_RE.exec(value);
  if (!m) throw new Error(`Invalid time: ${value}`);
  return Number(m[1]) * 60 + Number(m[2]);
}

export function formatHHMM(minutes: number): string {
  const m = ((minutes % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

/** A local instant for a calendar date and wall-clock time in the device time zone. */
export function localDateTime(iso: ISODate, hhmm: string): Date {
  const { year, month, day } = parseISODate(iso);
  const mins = parseHHMM(hhmm);
  return new Date(year, month - 1, day, Math.floor(mins / 60), mins % 60, 0, 0);
}

/** "7h 30m", "45m", "12h". */
export function formatDuration(totalMinutes: number): string {
  const sign = totalMinutes < 0 ? '-' : '';
  const abs = Math.abs(Math.round(totalMinutes));
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  if (h === 0) return `${sign}${m}m`;
  if (m === 0) return `${sign}${h}h`;
  return `${sign}${h}h ${m}m`;
}

/** Hours with at most one decimal: 7.5, 164, 10.5. */
export function formatHours(totalMinutes: number): string {
  const hours = Math.round((totalMinutes / 60) * 10) / 10;
  return Number.isInteger(hours) ? String(hours) : hours.toFixed(1);
}
