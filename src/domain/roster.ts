import { addDays, dateRange, diffDays, toISODate, type ISODate } from './dates';
import { isWorking, paidMinutes, shiftWindow } from './shiftCodes';
import { MAX_SHIFTS_PER_DAY, type DayChange, type RosterEntry, type RosterMap, type ShiftCode } from './types';

export function entriesFor(map: RosterMap, date: ISODate): RosterEntry[] {
  return map[date] ?? [];
}

function sameEntries(a: RosterEntry[], b: RosterEntry[]): boolean {
  if (a.length !== b.length) return false;
  return a.every((e, i) => {
    const o = b[i]!;
    return e.codeId === o.codeId && e.slot === o.slot && e.note === o.note;
  });
}

/** Normalises a day's list: drops extras beyond the max and renumbers slots 0..n. */
export function normaliseDay(date: ISODate, entries: Omit<RosterEntry, 'date' | 'slot'>[]): RosterEntry[] {
  return entries.slice(0, MAX_SHIFTS_PER_DAY).map((e, slot) => ({ date, slot, codeId: e.codeId, note: e.note ?? null }));
}

/** Builds the change that sets a day to `after`, or null when nothing would change. */
export function dayChange(map: RosterMap, date: ISODate, after: RosterEntry[]): DayChange | null {
  const before = entriesFor(map, date);
  return sameEntries(before, after) ? null : { date, before, after };
}

/** Paint: the day becomes exactly one entry with this code (or empty when `codeId` is null). */
export function paintChange(map: RosterMap, date: ISODate, codeId: string | null): DayChange | null {
  const after = codeId ? normaliseDay(date, [{ codeId, note: entriesFor(map, date)[0]?.note ?? null }]) : [];
  return dayChange(map, date, after);
}

export function applyChanges(map: RosterMap, changes: DayChange[]): RosterMap {
  if (changes.length === 0) return map;
  const next: RosterMap = { ...map };
  for (const c of changes) {
    if (c.after.length === 0) delete next[c.date];
    else next[c.date] = c.after;
  }
  return next;
}

/** The changes that undo `changes` (applied in reverse order). */
export function invertChanges(changes: DayChange[]): DayChange[] {
  return [...changes].reverse().map((c) => ({ date: c.date, before: c.after, after: c.before }));
}

export function buildMap(entries: RosterEntry[]): RosterMap {
  const map: RosterMap = {};
  for (const e of entries) (map[e.date] ??= []).push(e);
  for (const d of Object.keys(map)) map[d]!.sort((a, b) => a.slot - b.slot);
  return map;
}

export function flattenMap(map: RosterMap): RosterEntry[] {
  return Object.keys(map)
    .sort()
    .flatMap((d) => map[d]!);
}

// ---------------------------------------------------------------------------
// Repeating patterns
// ---------------------------------------------------------------------------

/** A pattern is a cycle of steps; `null` means "leave the day blank". */
export type PatternStep = string | null;

export interface PatternOptions {
  steps: PatternStep[];
  start: ISODate;
  end: ISODate;
  /** When false, days that already have shifts are left alone. */
  overwrite: boolean;
}

export const MAX_PATTERN_LENGTH = 56; // 8 weeks
export const MAX_PATTERN_DAYS = 366;

export function patternChanges(map: RosterMap, opts: PatternOptions): DayChange[] {
  const { steps, start, end, overwrite } = opts;
  if (steps.length === 0 || steps.length > MAX_PATTERN_LENGTH) return [];
  const span = diffDays(start, end);
  if (span < 0 || span >= MAX_PATTERN_DAYS) return [];
  const changes: DayChange[] = [];
  dateRange(start, end).forEach((date, i) => {
    const step = steps[i % steps.length] ?? null;
    if (!overwrite && entriesFor(map, date).length > 0) return;
    const c = step === null ? (overwrite ? dayChange(map, date, []) : null) : paintChange(map, date, step);
    if (c) changes.push(c);
  });
  return changes;
}

// ---------------------------------------------------------------------------
// Totals
// ---------------------------------------------------------------------------

export interface RangeSummary {
  shifts: number;
  paidMinutes: number;
  nights: number;
  leaveDays: number;
  offDays: number;
}

export function summarize(map: RosterMap, codes: ShiftCode[], start: ISODate, end: ISODate): RangeSummary {
  const byId = new Map(codes.map((c) => [c.id, c]));
  const sum: RangeSummary = { shifts: 0, paidMinutes: 0, nights: 0, leaveDays: 0, offDays: 0 };
  for (const date of dateRange(start, end)) {
    const kinds = new Set<string>();
    for (const e of entriesFor(map, date)) {
      const code = byId.get(e.codeId);
      if (!code) continue;
      kinds.add(code.kind);
      if (isWorking(code)) {
        sum.shifts += 1;
        sum.paidMinutes += paidMinutes(code, date);
        if (shiftWindow(code, date)?.overnight) sum.nights += 1;
      }
    }
    if (kinds.has('leave')) sum.leaveDays += 1;
    else if (kinds.has('off') && !kinds.has('work') && !kinds.has('training')) sum.offDays += 1;
  }
  return sum;
}

// ---------------------------------------------------------------------------
// What's next
// ---------------------------------------------------------------------------

export interface UpcomingShift {
  date: ISODate;
  code: ShiftCode;
  start: Date;
  end: Date;
  inProgress: boolean;
}

/**
 * The shift in progress, or else the next one to start, looking back one day so a
 * night shift that began yesterday is still found after midnight.
 */
export function nextShift(map: RosterMap, codes: ShiftCode[], now: Date, lookaheadDays = 62): UpcomingShift | null {
  const byId = new Map(codes.map((c) => [c.id, c]));
  const today = toISODate(now);
  for (let i = -1; i <= lookaheadDays; i++) {
    const date = addDays(today, i);
    for (const e of entriesFor(map, date)) {
      const code = byId.get(e.codeId);
      if (!code) continue;
      const w = shiftWindow(code, date);
      if (!w) continue;
      if (w.end.getTime() <= now.getTime()) continue;
      return { date, code, start: w.start, end: w.end, inProgress: w.start.getTime() <= now.getTime() };
    }
  }
  return null;
}

/** The main code shown for a day: first working shift, else the first entry. */
export function primaryCode(map: RosterMap, codes: ShiftCode[] | Map<string, ShiftCode>, date: ISODate): ShiftCode | null {
  const byId = codes instanceof Map ? codes : new Map(codes.map((c) => [c.id, c]));
  const list = entriesFor(map, date)
    .map((e) => byId.get(e.codeId))
    .filter((c): c is ShiftCode => !!c);
  return list.find(isWorking) ?? list[0] ?? null;
}
