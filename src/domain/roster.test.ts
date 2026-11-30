import {
  applyChanges,
  buildMap,
  dayChange,
  flattenMap,
  invertChanges,
  nextShift,
  normaliseDay,
  paintChange,
  patternChanges,
  primaryCode,
  summarize,
} from './roster';
import { denCodes } from './testFixtures';
import type { RosterMap } from './types';

const codes = denCodes();

function mapOf(days: Record<string, string>): RosterMap {
  return buildMap(Object.entries(days).map(([date, codeId]) => ({ date, slot: 0, codeId, note: null })));
}

describe('painting', () => {
  it('paints an empty day and undoes it', () => {
    const map: RosterMap = {};
    const change = paintChange(map, '2026-12-01', 'n')!;
    const painted = applyChanges(map, [change]);
    expect(painted['2026-12-01']).toEqual([{ date: '2026-12-01', slot: 0, codeId: 'n', note: null }]);
    expect(applyChanges(painted, invertChanges([change]))).toEqual({});
  });

  it('repainting a day with the same code changes nothing', () => {
    const map = mapOf({ '2026-12-01': 'n' });
    expect(paintChange(map, '2026-12-01', 'n')).toBeNull();
  });

  it('replaces several shifts with one, keeping the note', () => {
    const map = buildMap([
      { date: '2026-12-02', slot: 0, codeId: 'd', note: 'Bring badge' },
      { date: '2026-12-02', slot: 1, codeId: 'e', note: null },
    ]);
    const next = applyChanges(map, [paintChange(map, '2026-12-02', 'o')!]);
    expect(next['2026-12-02']).toEqual([{ date: '2026-12-02', slot: 0, codeId: 'o', note: 'Bring badge' }]);
  });

  it('erasing removes the day', () => {
    const map = mapOf({ '2026-12-01': 'n' });
    expect(applyChanges(map, [paintChange(map, '2026-12-01', null)!])).toEqual({});
  });

  it('caps a day at three shifts and renumbers slots', () => {
    const day = normaliseDay('2026-12-03', [
      { codeId: 'd', note: null },
      { codeId: 'e', note: null },
      { codeId: 't', note: null },
      { codeId: 'n', note: null },
    ]);
    expect(day.map((e) => [e.slot, e.codeId])).toEqual([
      [0, 'd'],
      [1, 'e'],
      [2, 't'],
    ]);
    expect(dayChange({}, '2026-12-03', day)?.after).toHaveLength(3);
  });

  it('undoes a batch of changes in reverse order', () => {
    const start = mapOf({ '2026-12-01': 'd' });
    const c1 = paintChange(start, '2026-12-01', 'e')!;
    const mid = applyChanges(start, [c1]);
    const c2 = paintChange(mid, '2026-12-01', 'n')!;
    const end = applyChanges(mid, [c2]);
    expect(applyChanges(end, invertChanges([c1, c2]))).toEqual(start);
  });

  it('flattens back to sorted entries', () => {
    const map = mapOf({ '2026-12-02': 'd', '2026-12-01': 'n' });
    expect(flattenMap(map).map((e) => e.date)).toEqual(['2026-12-01', '2026-12-02']);
  });
});

describe('patterns', () => {
  const steps = ['d', 'd', 'e', 'e', 'n', 'n', 'o', 'o'];

  it('repeats a cycle from the start date', () => {
    const changes = patternChanges({}, { steps, start: '2026-12-01', end: '2026-12-16', overwrite: true });
    const map = applyChanges({}, changes);
    expect(map['2026-12-01']![0]!.codeId).toBe('d');
    expect(map['2026-12-05']![0]!.codeId).toBe('n');
    expect(map['2026-12-09']![0]!.codeId).toBe('d'); // cycle restarts on day 9
    expect(Object.keys(map)).toHaveLength(16);
  });

  it('keeps existing days when not overwriting', () => {
    const existing = mapOf({ '2026-12-02': 'al' });
    const map = applyChanges(existing, patternChanges(existing, { steps, start: '2026-12-01', end: '2026-12-03', overwrite: false }));
    expect(map['2026-12-02']![0]!.codeId).toBe('al');
    expect(map['2026-12-03']![0]!.codeId).toBe('e');
  });

  it('blank steps clear days only when overwriting', () => {
    const existing = mapOf({ '2026-12-02': 'd' });
    const blank = ['n', null];
    const kept = applyChanges(existing, patternChanges(existing, { steps: blank, start: '2026-12-01', end: '2026-12-02', overwrite: false }));
    expect(kept['2026-12-02']).toBeDefined();
    const cleared = applyChanges(existing, patternChanges(existing, { steps: blank, start: '2026-12-01', end: '2026-12-02', overwrite: true }));
    expect(cleared['2026-12-02']).toBeUndefined();
  });

  it('refuses empty, huge or backwards patterns', () => {
    expect(patternChanges({}, { steps: [], start: '2026-12-01', end: '2026-12-31', overwrite: true })).toEqual([]);
    expect(patternChanges({}, { steps, start: '2026-12-31', end: '2026-12-01', overwrite: true })).toEqual([]);
    expect(patternChanges({}, { steps, start: '2026-01-01', end: '2028-01-01', overwrite: true })).toEqual([]);
  });
});

describe('summaries', () => {
  it('totals December 2026 like the wireframe', () => {
    const dec = ['n','o','o','d','d','o','e','e','o','d','d','n','n','o','o','t','d','e','e','o','al','al','al','al','o','d','d','n','n','n','o'];
    const map = mapOf(Object.fromEntries(dec.map((c, i) => [`2026-12-${String(i + 1).padStart(2, '0')}`, c])));
    const s = summarize(map, codes, '2026-12-01', '2026-12-31');
    expect(s.shifts).toBe(18);
    expect(s.nights).toBe(6);
    expect(s.leaveDays).toBe(4);
    expect(s.offDays).toBe(9);
    // 7 day + 4 evening shifts at 8h, 6 nights at 10h, 1 training day at 7.5h.
    expect(s.paidMinutes).toBe(11 * 480 + 6 * 600 + 450);
  });
});

describe('next shift', () => {
  const map = mapOf({ '2026-11-29': 'n', '2026-11-30': 'n', '2026-12-04': 'd' });

  it('finds tonight\'s shift in the afternoon', () => {
    const s = nextShift(map, codes, new Date(2026, 10, 29, 15, 20))!;
    expect(s.date).toBe('2026-11-29');
    expect(s.inProgress).toBe(false);
  });

  it('after midnight the night that began yesterday is still in progress', () => {
    const s = nextShift(map, codes, new Date(2026, 10, 30, 2, 14))!;
    expect(s.date).toBe('2026-11-29');
    expect(s.inProgress).toBe(true);
  });

  it('skips off days and finds the next working day', () => {
    const s = nextShift(map, codes, new Date(2026, 11, 1, 9, 0))!;
    expect(s.date).toBe('2026-12-04');
    expect(s.code.label).toBe('D');
  });

  it('returns null with nothing ahead', () => {
    expect(nextShift({}, codes, new Date(2026, 10, 29))).toBeNull();
  });

  it('shows the working shift as the day\'s main code', () => {
    const both = buildMap([
      { date: '2026-12-05', slot: 0, codeId: 'o', note: null },
      { date: '2026-12-05', slot: 1, codeId: 't', note: null },
    ]);
    expect(primaryCode(both, codes, '2026-12-05')?.label).toBe('T');
  });
});
