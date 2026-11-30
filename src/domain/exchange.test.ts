import { importCSV, parseCSV, parseFlexibleDate, rosterToCSV, rosterToICS } from './exchange';
import { buildMap } from './roster';
import { denCodes } from './testFixtures';

const codes = denCodes();
const map = buildMap([
  { date: '2026-12-01', slot: 0, codeId: 'n', note: 'Swap with Priya, maybe; "ask"' },
  { date: '2026-12-02', slot: 0, codeId: 'o', note: null },
  { date: '2026-12-21', slot: 0, codeId: 'al', note: null },
]);

describe('CSV', () => {
  it('exports with a header and escapes awkward notes', () => {
    const csv = rosterToCSV(map, codes);
    const lines = csv.trim().split('\r\n');
    expect(lines[0]).toBe('date,code,name,start,end,note');
    expect(lines[1]).toBe('2026-12-01,N,Night,21:00,07:30,"Swap with Priya, maybe; ""ask"""');
  });

  it('round-trips through import', () => {
    const result = importCSV(rosterToCSV(map, codes), codes);
    expect(result.badLines).toEqual([]);
    expect(result.unknownLabels).toEqual([]);
    expect(result.rows).toEqual([
      { date: '2026-12-01', label: 'N', note: 'Swap with Priya, maybe; "ask"' },
      { date: '2026-12-02', label: 'O', note: null },
      { date: '2026-12-21', label: 'AL', note: null },
    ]);
  });

  it('reads files without a header, with semicolons and day-first dates', () => {
    const result = importCSV('01/12/2026;n\n2/12/2026;ND\n', codes);
    expect(result.rows.map((r) => [r.date, r.label])).toEqual([
      ['2026-12-01', 'n'],
      ['2026-12-02', 'ND'],
    ]);
    expect(result.unknownLabels).toEqual(['ND']);
  });

  it('reports lines it cannot read', () => {
    const result = importCSV('date,shift\n2026-12-01,D\nnot a date,N\n2026-02-30,E\n', codes);
    expect(result.rows).toHaveLength(1);
    expect(result.badLines).toEqual([3, 4]);
  });

  it('parses quoted fields with line breaks', () => {
    expect(parseCSV('a,"b\nc",d\r\n1,2,3')).toEqual([
      ['a', 'b\nc', 'd'],
      ['1', '2', '3'],
    ]);
  });

  it('accepts common date formats only when real', () => {
    expect(parseFlexibleDate('2026/12/01')).toBe('2026-12-01');
    expect(parseFlexibleDate('31.12.2026')).toBe('2026-12-31');
    expect(parseFlexibleDate('31/02/2026')).toBeNull();
    expect(parseFlexibleDate('12/31')).toBeNull();
  });
});

describe('ICS', () => {
  const ics = rosterToICS(map, codes, { includeOffDays: false, now: new Date(Date.UTC(2026, 10, 29, 8)) });

  it('is a valid calendar with CRLF line ends', () => {
    expect(ics.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n')).toBe(true);
    expect(ics.trimEnd().endsWith('END:VCALENDAR')).toBe(true);
    expect(ics.split('\r\n').every((l) => l.length <= 75)).toBe(true);
  });

  it('writes the night shift as a timed event ending next day', () => {
    const start = new Date(2026, 11, 1, 21, 0).toISOString().replace(/[-:]/g, '').replace('.000', '');
    const end = new Date(2026, 11, 2, 7, 30).toISOString().replace(/[-:]/g, '').replace('.000', '');
    expect(ics).toContain(`DTSTART:${start}`);
    expect(ics).toContain(`DTEND:${end}`);
    expect(ics).toContain('SUMMARY:Night (N)');
    expect(ics).toContain('DESCRIPTION:Swap with Priya\\, maybe\\; "ask"');
  });

  it('writes leave as an all-day event and skips off days by default', () => {
    expect(ics).toContain('DTSTART;VALUE=DATE:20261221');
    expect(ics).toContain('DTEND;VALUE=DATE:20261222');
    expect(ics).not.toContain('SUMMARY:Off');
    const withOff = rosterToICS(map, codes, { includeOffDays: true });
    expect(withOff).toContain('SUMMARY:Off (O)');
  });

  it('uses stable ids so re-imports update events instead of duplicating', () => {
    expect(ics).toContain('UID:2026-12-01-0@kinshift.app');
  });
});
