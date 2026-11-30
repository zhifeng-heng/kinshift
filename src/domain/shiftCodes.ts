import { isHHMM, localDateTime, addDays, type ISODate } from './dates';
import type { ShiftCode, ShiftKind } from './types';

export type PresetId = 'den' | 'ampm' | 'long';

export interface Preset {
  id: PresetId;
  title: string;
  example: string;
  codes: Omit<ShiftCode, 'id' | 'sortOrder' | 'archived'>[];
}

const OFF = { label: 'O', name: 'Off', kind: 'off', color: 'off', start: null, end: null, breakMinutes: 0 } as const;
const LEAVE = { label: 'AL', name: 'Annual leave', kind: 'leave', color: 'leave', start: null, end: null, breakMinutes: 0 } as const;
const TRAINING = { label: 'T', name: 'Training', kind: 'training', color: 'training', start: '09:00', end: '17:00', breakMinutes: 30 } as const;

/** Starter sets; times are editable examples, not assumptions about any hospital. */
export const PRESETS: Preset[] = [
  {
    id: 'den',
    title: 'Day, Evening, Night',
    example: 'D  E  N',
    codes: [
      { label: 'D', name: 'Day', kind: 'work', color: 'day', start: '07:00', end: '15:30', breakMinutes: 30 },
      { label: 'E', name: 'Evening', kind: 'work', color: 'evening', start: '14:00', end: '22:30', breakMinutes: 30 },
      { label: 'N', name: 'Night', kind: 'work', color: 'night', start: '21:00', end: '07:30', breakMinutes: 30 },
      OFF,
      LEAVE,
      TRAINING,
    ],
  },
  {
    id: 'ampm',
    title: 'AM, PM, Night duty',
    example: 'AM  PM  ND',
    codes: [
      { label: 'AM', name: 'Morning', kind: 'work', color: 'day', start: '07:00', end: '15:00', breakMinutes: 30 },
      { label: 'PM', name: 'Afternoon', kind: 'work', color: 'evening', start: '13:30', end: '21:30', breakMinutes: 30 },
      { label: 'ND', name: 'Night duty', kind: 'work', color: 'night', start: '21:00', end: '07:30', breakMinutes: 30 },
      { ...OFF, label: 'OFF' },
      LEAVE,
      TRAINING,
    ],
  },
  {
    id: 'long',
    title: '12-hour days and nights',
    example: 'LD  N',
    codes: [
      { label: 'LD', name: 'Long day', kind: 'work', color: 'day', start: '07:00', end: '19:30', breakMinutes: 60 },
      { label: 'N', name: 'Night', kind: 'work', color: 'night', start: '19:00', end: '07:30', breakMinutes: 60 },
      OFF,
      LEAVE,
      TRAINING,
    ],
  },
];

export function presetCodes(presetId: PresetId, makeId: () => string): ShiftCode[] {
  const preset = PRESETS.find((p) => p.id === presetId);
  if (!preset) throw new Error(`Unknown preset ${presetId}`);
  return preset.codes.map((c, i) => ({ ...c, id: makeId(), sortOrder: i, archived: false }));
}

export function needsTimes(kind: ShiftKind): boolean {
  return kind === 'work' || kind === 'training';
}

export function isWorking(code: ShiftCode): boolean {
  return needsTimes(code.kind);
}

export type CodeError = 'labelRequired' | 'labelTooLong' | 'labelTaken' | 'nameRequired' | 'timesRequired' | 'timeInvalid' | 'breakInvalid';

/** Returns problems with a code, or an empty list when it can be saved. */
export function validateCode(code: ShiftCode, others: ShiftCode[]): CodeError[] {
  const errors: CodeError[] = [];
  const label = code.label.trim();
  if (!label) errors.push('labelRequired');
  if (label.length > 4) errors.push('labelTooLong');
  if (
    label &&
    others.some((o) => o.id !== code.id && !o.archived && o.label.trim().toUpperCase() === label.toUpperCase())
  ) {
    errors.push('labelTaken');
  }
  if (!code.name.trim()) errors.push('nameRequired');
  if (needsTimes(code.kind)) {
    if (!code.start || !code.end) errors.push('timesRequired');
    else if (!isHHMM(code.start) || !isHHMM(code.end)) errors.push('timeInvalid');
  }
  if (!Number.isInteger(code.breakMinutes) || code.breakMinutes < 0 || code.breakMinutes > 240) {
    errors.push('breakInvalid');
  }
  return errors;
}

export interface ShiftWindow {
  start: Date;
  end: Date;
  overnight: boolean;
}

/**
 * Real start and end instants of a shift on a date, in the device time zone.
 * An end at or before the start rolls to the next day (overnight shift).
 */
export function shiftWindow(code: ShiftCode, date: ISODate): ShiftWindow | null {
  if (!needsTimes(code.kind) || !code.start || !code.end) return null;
  const overnight = code.end <= code.start;
  const start = localDateTime(date, code.start);
  const end = localDateTime(overnight ? addDays(date, 1) : date, code.end);
  return { start, end, overnight };
}

/**
 * Paid minutes: real elapsed time minus the unpaid break. Uses instants, so a night
 * shift across a clock change is an hour longer or shorter, as the nurse actually works.
 */
export function paidMinutes(code: ShiftCode, date: ISODate): number {
  const w = shiftWindow(code, date);
  if (!w) return 0;
  const elapsed = Math.round((w.end.getTime() - w.start.getTime()) / 60_000);
  return Math.max(0, elapsed - code.breakMinutes);
}

export function sortCodes(codes: ShiftCode[]): ShiftCode[] {
  return [...codes].sort((a, b) => a.sortOrder - b.sortOrder || a.label.localeCompare(b.label));
}

export function activeCodes(codes: ShiftCode[]): ShiftCode[] {
  return sortCodes(codes.filter((c) => !c.archived));
}
