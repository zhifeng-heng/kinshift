import { getLocales } from 'expo-localization';

import { parseISODate, type ISODate, type Weekday } from '@/domain/dates';

function locale(): string {
  try {
    return getLocales()[0]?.languageTag ?? 'en-GB';
  } catch {
    return 'en-GB';
  }
}

/** Formatters are created once; Intl objects are expensive on low-end Android phones. */
const cache = new Map<string, Intl.DateTimeFormat>();
function fmt(key: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  let f = cache.get(key);
  if (!f) {
    f = new Intl.DateTimeFormat(locale(), { timeZone: 'UTC', ...options });
    cache.set(key, f);
  }
  return f;
}

function asUTC(iso: ISODate): Date {
  const { year, month, day } = parseISODate(iso);
  return new Date(Date.UTC(year, month - 1, day, 12));
}

/** "Tuesday 1 December" */
export function longDate(iso: ISODate): string {
  return fmt('long', { weekday: 'long', day: 'numeric', month: 'long' }).format(asUTC(iso));
}

/** "Tue 1 Dec" */
export function shortDate(iso: ISODate): string {
  return fmt('short', { weekday: 'short', day: 'numeric', month: 'short' }).format(asUTC(iso));
}

/** "December 2026" */
export function monthTitle(iso: ISODate): string {
  return fmt('month', { month: 'long', year: 'numeric' }).format(asUTC(iso));
}

/** "Mon", "Tue", ... for a weekday index (0 = Sunday). */
export function weekdayShort(day: Weekday): string {
  // 2026-11-29 is a Sunday; offsetting from it gives each weekday.
  return fmt('wd', { weekday: 'short' }).format(new Date(Date.UTC(2026, 10, 29 + day, 12)));
}

export function weekdayNarrow(day: Weekday): string {
  return fmt('wdn', { weekday: 'narrow' }).format(new Date(Date.UTC(2026, 10, 29 + day, 12)));
}

/** "21:00" from a local instant. Shift times are always shown on a 24-hour clock. */
export function clockTime(d: Date): string {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function dayOfMonth(iso: ISODate): number {
  return parseISODate(iso).day;
}
