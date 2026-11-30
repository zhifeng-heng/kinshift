import type { ISODate } from './dates';

/** What a shift code means for totals and colour. */
export type ShiftKind = 'work' | 'off' | 'leave' | 'training';

/** Palette slots from the design system; each has a light and dark fill + text colour. */
export type ShiftColor = 'day' | 'evening' | 'night' | 'off' | 'leave' | 'training' | 'teal' | 'rose';

export const SHIFT_COLORS: ShiftColor[] = [
  'day',
  'evening',
  'night',
  'off',
  'leave',
  'training',
  'teal',
  'rose',
];

export interface ShiftCode {
  id: string;
  /** What appears in the calendar cell, 1–4 characters, e.g. "N", "AM", "AL". */
  label: string;
  /** Full name read by screen readers and shown in lists, e.g. "Night". */
  name: string;
  kind: ShiftKind;
  color: ShiftColor;
  /** Wall-clock start `HH:mm`; required for work and training. */
  start: string | null;
  /** Wall-clock end `HH:mm`; an end at or before the start means the shift ends next day. */
  end: string | null;
  /** Unpaid break in minutes, subtracted from paid hours. */
  breakMinutes: number;
  sortOrder: number;
  /** Archived codes stay attached to past days but are hidden from pickers. */
  archived: boolean;
}

/** One shift (or off/leave marker) on one day. A day holds up to 3, ordered by `slot`. */
export interface RosterEntry {
  date: ISODate;
  slot: number;
  codeId: string;
  note: string | null;
}

export const MAX_SHIFTS_PER_DAY = 3;

export type ThemePreference = 'system' | 'light' | 'dark';

export interface Settings {
  displayName: string;
  weekStartsOn: 0 | 1;
  theme: ThemePreference;
  /** Usual door-to-ward travel time, used for "leave by" times. */
  travelMinutes: number;
  onboardingDone: boolean;
  haptics: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  displayName: '',
  weekStartsOn: 1,
  theme: 'system',
  travelMinutes: 30,
  onboardingDone: false,
  haptics: true,
};

/** Entries grouped by date, each list sorted by slot. */
export type RosterMap = Record<ISODate, RosterEntry[]>;

/** One day's before/after state; the unit of saving and of undo. */
export interface DayChange {
  date: ISODate;
  before: RosterEntry[];
  after: RosterEntry[];
}
