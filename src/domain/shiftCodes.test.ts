import { PRESETS, activeCodes, paidMinutes, presetCodes, shiftWindow, validateCode } from './shiftCodes';
import { denCodes } from './testFixtures';

const codes = denCodes();
const day = codes.find((c) => c.id === 'd')!;
const night = codes.find((c) => c.id === 'n')!;
const off = codes.find((c) => c.id === 'o')!;

describe('presets', () => {
  it('every preset produces valid, uniquely labelled codes', () => {
    for (const p of PRESETS) {
      let n = 0;
      const made = presetCodes(p.id, () => `id${n++}`);
      for (const c of made) expect(validateCode(c, made)).toEqual([]);
      expect(new Set(made.map((c) => c.label)).size).toBe(made.length);
      expect(made.some((c) => c.kind === 'off')).toBe(true);
    }
  });
});

describe('validateCode', () => {
  it('rejects empty, long and duplicate labels', () => {
    expect(validateCode({ ...day, label: '' }, codes)).toContain('labelRequired');
    expect(validateCode({ ...day, label: 'LONGX' }, codes)).toContain('labelTooLong');
    expect(validateCode({ ...day, id: 'new', label: 'n' }, codes)).toContain('labelTaken');
  });

  it('allows reusing a label from an archived code', () => {
    const archived = codes.map((c) => (c.id === 'n' ? { ...c, archived: true } : c));
    expect(validateCode({ ...day, id: 'new', label: 'N' }, archived)).toEqual([]);
  });

  it('requires times for work shifts but not for off days', () => {
    expect(validateCode({ ...day, start: null }, codes)).toContain('timesRequired');
    expect(validateCode({ ...day, start: '7:00' }, codes)).toContain('timeInvalid');
    expect(validateCode(off, codes)).toEqual([]);
  });

  it('rejects silly breaks', () => {
    expect(validateCode({ ...day, breakMinutes: -5 }, codes)).toContain('breakInvalid');
    expect(validateCode({ ...day, breakMinutes: 500 }, codes)).toContain('breakInvalid');
  });
});

describe('shift windows', () => {
  it('a day shift starts and ends the same day', () => {
    const w = shiftWindow(day, '2026-12-04')!;
    expect(w.overnight).toBe(false);
    expect(w.start.getDate()).toBe(4);
    expect(w.end.getHours()).toBe(15);
  });

  it('a night shift ends the next morning', () => {
    const w = shiftWindow(night, '2026-12-31')!;
    expect(w.overnight).toBe(true);
    expect(w.end.getFullYear()).toBe(2027);
    expect(w.end.getDate()).toBe(1);
    expect(w.end.getHours()).toBe(7);
  });

  it('off days have no window and no paid time', () => {
    expect(shiftWindow(off, '2026-12-04')).toBeNull();
    expect(paidMinutes(off, '2026-12-04')).toBe(0);
  });

  it('pays elapsed time minus the break on an ordinary night', () => {
    // 21:00 -> 07:30 is 10h30m, minus a 30m break.
    expect(paidMinutes(night, '2026-12-01')).toBe(600);
    expect(paidMinutes(day, '2026-12-04')).toBe(480);
  });
});

/**
 * Nights that span a daylight-saving change. `npm run test:tz` reruns this file in
 * London, New York, Singapore and Sydney; each zone checks its own clock changes.
 */
describe(`daylight saving (TZ=${process.env.TZ ?? 'unset'})`, () => {
  const cases: Record<string, { fallBack?: string; springForward?: string }> = {
    'Europe/London': { fallBack: '2026-10-24', springForward: '2027-03-27' },
    'America/New_York': { fallBack: '2026-10-31', springForward: '2027-03-13' },
    'Australia/Sydney': { fallBack: '2027-04-03', springForward: '2026-10-03' },
  };
  const zone = cases[process.env.TZ ?? ''];

  (zone?.fallBack ? it : it.skip)('a night when clocks go back is paid one hour more', () => {
    expect(paidMinutes(night, zone!.fallBack!)).toBe(660);
  });

  (zone?.springForward ? it : it.skip)('a night when clocks go forward is paid one hour less', () => {
    expect(paidMinutes(night, zone!.springForward!)).toBe(540);
  });

  (process.env.TZ === 'Asia/Singapore' ? it : it.skip)('Singapore has no clock changes', () => {
    expect(paidMinutes(night, '2026-10-24')).toBe(600);
    expect(paidMinutes(night, '2027-03-27')).toBe(600);
  });
});

describe('activeCodes', () => {
  it('hides archived codes and keeps sort order', () => {
    const list = activeCodes(codes.map((c) => (c.id === 'e' ? { ...c, archived: true } : c)));
    expect(list.map((c) => c.label)).toEqual(['D', 'N', 'O', 'AL', 'T']);
  });
});
