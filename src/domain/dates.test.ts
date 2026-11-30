import {
  addDays,
  addMonths,
  dateRange,
  daysInMonth,
  diffDays,
  endOfMonth,
  formatDuration,
  formatHHMM,
  formatHours,
  isHHMM,
  isISODate,
  localDateTime,
  monthGrid,
  parseHHMM,
  startOfMonth,
  toISODate,
  weekday,
  weekdayOrder,
} from './dates';

describe('ISO dates', () => {
  it('validates real calendar dates only', () => {
    expect(isISODate('2026-12-31')).toBe(true);
    expect(isISODate('2028-02-29')).toBe(true); // leap year
    expect(isISODate('2027-02-29')).toBe(false);
    expect(isISODate('2026-13-01')).toBe(false);
    expect(isISODate('2026-1-01')).toBe(false);
  });

  it('adds days across months, years and DST boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
    expect(addDays('2026-10-24', 1)).toBe('2026-10-25'); // UK clocks go back
    expect(addDays('2027-03-27', 2)).toBe('2027-03-29'); // UK clocks go forward
  });

  it('counts days between dates', () => {
    expect(diffDays('2026-11-29', '2026-12-01')).toBe(2);
    expect(diffDays('2026-12-01', '2026-11-29')).toBe(-2);
  });

  it('knows weekdays and month lengths', () => {
    expect(weekday('2026-11-29')).toBe(0); // Sunday
    expect(weekday('2026-12-01')).toBe(2); // Tuesday
    expect(daysInMonth(2028, 2)).toBe(29);
    expect(startOfMonth('2026-12-17')).toBe('2026-12-01');
    expect(endOfMonth('2026-02-03')).toBe('2026-02-28');
  });

  it('adds months and clamps the day', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
    expect(addMonths('2026-12-15', 1)).toBe('2027-01-15');
    expect(addMonths('2026-01-15', -1)).toBe('2025-12-15');
  });

  it('lists inclusive ranges', () => {
    expect(dateRange('2026-12-30', '2027-01-02')).toEqual(['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02']);
    expect(dateRange('2026-12-02', '2026-12-01')).toEqual([]);
  });

  it('reads the local calendar date of an instant', () => {
    expect(toISODate(new Date(2026, 10, 29, 23, 59))).toBe('2026-11-29');
  });
});

describe('month grid', () => {
  it('starts on Monday and covers December 2026 in 5 rows', () => {
    const grid = monthGrid('2026-12-10', 1);
    expect(grid).toHaveLength(35);
    expect(grid[0]).toBe('2026-11-30');
    expect(grid[34]).toBe('2027-01-03');
  });

  it('starts on Sunday when asked', () => {
    const grid = monthGrid('2026-12-10', 0);
    expect(grid[0]).toBe('2026-11-29');
    expect(weekday(grid[0]!)).toBe(0);
  });

  it('uses 6 rows when the month needs them', () => {
    // August 2026 starts on a Saturday and has 31 days.
    expect(monthGrid('2026-08-01', 1)).toHaveLength(42);
  });

  it('orders weekday headings', () => {
    expect(weekdayOrder(1)).toEqual([1, 2, 3, 4, 5, 6, 0]);
    expect(weekdayOrder(0)).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });
});

describe('times of day', () => {
  it('parses and formats HH:mm', () => {
    expect(isHHMM('07:30')).toBe(true);
    expect(isHHMM('24:00')).toBe(false);
    expect(isHHMM('7:30')).toBe(false);
    expect(parseHHMM('21:00')).toBe(1260);
    expect(formatHHMM(1260)).toBe('21:00');
    expect(formatHHMM(1500)).toBe('01:00');
  });

  it('builds local instants', () => {
    const d = localDateTime('2026-12-01', '21:15');
    expect(d.getFullYear()).toBe(2026);
    expect(d.getMonth()).toBe(11);
    expect(d.getDate()).toBe(1);
    expect(d.getHours()).toBe(21);
    expect(d.getMinutes()).toBe(15);
  });

  it('formats durations and hours', () => {
    expect(formatDuration(450)).toBe('7h 30m');
    expect(formatDuration(45)).toBe('45m');
    expect(formatDuration(720)).toBe('12h');
    expect(formatHours(9870)).toBe('164.5');
    expect(formatHours(600)).toBe('10');
  });
});
