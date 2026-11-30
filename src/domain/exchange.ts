/**
 * Moving rosters in and out of Kinshift: CSV (spreadsheets) and ICS (calendar apps).
 * Pure functions, so they are fully unit-tested and never touch the file system.
 */
import { isISODate, makeISODate, type ISODate } from './dates';
import { shiftWindow } from './shiftCodes';
import type { RosterMap, ShiftCode } from './types';

// ---------------------------------------------------------------------------
// CSV export
// ---------------------------------------------------------------------------

function csvCell(value: string): string {
  return /[",;\t\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

export function rosterToCSV(map: RosterMap, codes: ShiftCode[]): string {
  const byId = new Map(codes.map((c) => [c.id, c]));
  const rows = [['date', 'code', 'name', 'start', 'end', 'note']];
  for (const date of Object.keys(map).sort()) {
    for (const e of map[date]!) {
      const c = byId.get(e.codeId);
      if (!c) continue;
      rows.push([date, c.label, c.name, c.start ?? '', c.end ?? '', e.note ?? '']);
    }
  }
  return rows.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
}

// ---------------------------------------------------------------------------
// CSV import
// ---------------------------------------------------------------------------

/** RFC 4180-style parser: quoted fields, escaped quotes, CRLF or LF line ends. */
export function parseCSV(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  const src = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < src.length; i++) {
    const ch = src[i]!;
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i++;
        } else quoted = false;
      } else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',' || ch === ';' || ch === '\t') {
      row.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else field += ch;
  }
  if (field !== '' || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ''));
}

/** Accepts 2026-12-01, 2026/12/01, 01/12/2026 and 1-12-2026 (day first, as in most of the world). */
export function parseFlexibleDate(raw: string): ISODate | null {
  const s = raw.trim();
  let m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(s);
  if (m) {
    const iso = makeISODate(Number(m[1]), Number(m[2]), Number(m[3]));
    return isISODate(iso) ? iso : null;
  }
  m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(s);
  if (m) {
    const iso = makeISODate(Number(m[3]), Number(m[2]), Number(m[1]));
    return isISODate(iso) ? iso : null;
  }
  return null;
}

export interface ImportRow {
  date: ISODate;
  label: string;
  note: string | null;
}

export interface ImportResult {
  rows: ImportRow[];
  /** Labels in the file that match none of the user's codes. */
  unknownLabels: string[];
  /** 1-based line numbers that could not be read. */
  badLines: number[];
}

/**
 * Reads a roster CSV. Needs a date column and a code column; finds them by header name
 * (date/day, code/shift/duty) or, without a header, assumes column 1 = date, 2 = code.
 */
export function importCSV(text: string, codes: ShiftCode[]): ImportResult {
  const table = parseCSV(text);
  const known = new Set(codes.filter((c) => !c.archived).map((c) => c.label.trim().toUpperCase()));
  const result: ImportResult = { rows: [], unknownLabels: [], badLines: [] };
  if (table.length === 0) return result;

  const header = table[0]!.map((h) => h.trim().toLowerCase());
  const dateCol = header.findIndex((h) => h === 'date' || h === 'day');
  const codeCol = header.findIndex((h) => ['code', 'shift', 'duty'].includes(h));
  const noteCol = header.findIndex((h) => h === 'note' || h === 'notes');
  const hasHeader = dateCol >= 0 && codeCol >= 0;
  const dc = hasHeader ? dateCol : 0;
  const cc = hasHeader ? codeCol : 1;
  const unknown = new Set<string>();

  table.forEach((r, idx) => {
    if (hasHeader && idx === 0) return;
    const date = parseFlexibleDate(r[dc] ?? '');
    const label = (r[cc] ?? '').trim();
    if (!date || !label) {
      result.badLines.push(idx + 1);
      return;
    }
    if (!known.has(label.toUpperCase())) unknown.add(label);
    const note = noteCol >= 0 ? (r[noteCol] ?? '').trim() || null : null;
    result.rows.push({ date, label, note });
  });
  result.unknownLabels = [...unknown].sort();
  return result;
}

// ---------------------------------------------------------------------------
// ICS export
// ---------------------------------------------------------------------------

function icsEscape(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

/** Folds lines longer than 75 octets as RFC 5545 requires. */
function fold(line: string): string {
  const bytes = new TextEncoder().encode(line);
  if (bytes.length <= 75) return line;
  const parts: string[] = [];
  let current = '';
  let size = 0;
  for (const ch of line) {
    const n = new TextEncoder().encode(ch).length;
    const limit = parts.length === 0 ? 75 : 74;
    if (size + n > limit) {
      parts.push(current);
      current = '';
      size = 0;
    }
    current += ch;
    size += n;
  }
  parts.push(current);
  return parts.join('\r\n ');
}

function utcStamp(d: Date): string {
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

export interface ICSOptions {
  includeOffDays: boolean;
  now?: Date;
}

/** A calendar file: work and training shifts as timed events, leave (and optionally off) as all-day. */
export function rosterToICS(map: RosterMap, codes: ShiftCode[], opts: ICSOptions): string {
  const byId = new Map(codes.map((c) => [c.id, c]));
  const stamp = utcStamp(opts.now ?? new Date());
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Gratia//Kinshift//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Kinshift shifts'];
  for (const date of Object.keys(map).sort()) {
    for (const e of map[date]!) {
      const code = byId.get(e.codeId);
      if (!code) continue;
      if (code.kind === 'off' && !opts.includeOffDays) continue;
      const w = shiftWindow(code, date);
      lines.push('BEGIN:VEVENT', `UID:${date}-${e.slot}@kinshift.app`, `DTSTAMP:${stamp}`);
      if (w) {
        lines.push(`DTSTART:${utcStamp(w.start)}`, `DTEND:${utcStamp(w.end)}`);
      } else {
        const next = new Date(Date.UTC(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10)) + 1));
        const nextIso = next.toISOString().slice(0, 10);
        lines.push(`DTSTART;VALUE=DATE:${date.replace(/-/g, '')}`, `DTEND;VALUE=DATE:${nextIso.replace(/-/g, '')}`);
      }
      lines.push(`SUMMARY:${icsEscape(`${code.name} (${code.label})`)}`);
      if (e.note) lines.push(`DESCRIPTION:${icsEscape(e.note)}`);
      lines.push(`TRANSP:${code.kind === 'work' || code.kind === 'training' ? 'OPAQUE' : 'TRANSPARENT'}`, 'END:VEVENT');
    }
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}
