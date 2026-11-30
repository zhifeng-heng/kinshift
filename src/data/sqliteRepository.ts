import * as SQLite from 'expo-sqlite';

import type { DayChange, RosterEntry, Settings, ShiftCode } from '@/domain/types';

import type { Repository, Snapshot } from './repository';

/**
 * Schema migrations, applied in order. `PRAGMA user_version` records how many have run.
 * Never edit a shipped migration; append a new one.
 */
const MIGRATIONS: string[] = [
  `
  CREATE TABLE shift_codes (
    id TEXT PRIMARY KEY NOT NULL,
    label TEXT NOT NULL,
    name TEXT NOT NULL,
    kind TEXT NOT NULL CHECK (kind IN ('work','off','leave','training')),
    color TEXT NOT NULL,
    start_time TEXT,
    end_time TEXT,
    break_minutes INTEGER NOT NULL DEFAULT 0,
    sort_order INTEGER NOT NULL DEFAULT 0,
    archived INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE roster_entries (
    date TEXT NOT NULL,
    slot INTEGER NOT NULL,
    code_id TEXT NOT NULL REFERENCES shift_codes(id),
    note TEXT,
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (date, slot)
  );
  CREATE TABLE settings (
    key TEXT PRIMARY KEY NOT NULL,
    value TEXT NOT NULL
  );
  `,
];

interface CodeRow {
  id: string;
  label: string;
  name: string;
  kind: ShiftCode['kind'];
  color: ShiftCode['color'];
  start_time: string | null;
  end_time: string | null;
  break_minutes: number;
  sort_order: number;
  archived: number;
}

interface EntryRow {
  date: string;
  slot: number;
  code_id: string;
  note: string | null;
}

export async function migrate(db: SQLite.SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let version = row?.user_version ?? 0;
  while (version < MIGRATIONS.length) {
    const sql = MIGRATIONS[version]!;
    const next = version + 1;
    await db.withExclusiveTransactionAsync(async (txn) => {
      await txn.execAsync(sql);
      await txn.execAsync(`PRAGMA user_version = ${next}`);
    });
    version = next;
  }
}

export class SQLiteRepository implements Repository {
  private constructor(private db: SQLite.SQLiteDatabase) {}

  static async open(name = 'kinshift.db'): Promise<SQLiteRepository> {
    const db = await SQLite.openDatabaseAsync(name);
    await migrate(db);
    return new SQLiteRepository(db);
  }

  async load(): Promise<Snapshot> {
    const codeRows = await this.db.getAllAsync<CodeRow>('SELECT * FROM shift_codes');
    const entryRows = await this.db.getAllAsync<EntryRow>(
      'SELECT date, slot, code_id, note FROM roster_entries ORDER BY date, slot',
    );
    const settingRows = await this.db.getAllAsync<{ key: string; value: string }>('SELECT key, value FROM settings');
    const settings: Record<string, unknown> = {};
    for (const s of settingRows) {
      try {
        settings[s.key] = JSON.parse(s.value);
      } catch {
        // A corrupt value falls back to the default rather than crashing the app.
      }
    }
    return {
      codes: codeRows.map((r) => ({
        id: r.id,
        label: r.label,
        name: r.name,
        kind: r.kind,
        color: r.color,
        start: r.start_time,
        end: r.end_time,
        breakMinutes: r.break_minutes,
        sortOrder: r.sort_order,
        archived: r.archived === 1,
      })),
      entries: entryRows.map<RosterEntry>((r) => ({ date: r.date, slot: r.slot, codeId: r.code_id, note: r.note })),
      settings: settings as Partial<Settings>,
    };
  }

  async saveCodes(codes: ShiftCode[]): Promise<void> {
    await this.db.withExclusiveTransactionAsync(async (txn) => {
      for (const c of codes) {
        await txn.runAsync(
          `INSERT INTO shift_codes (id, label, name, kind, color, start_time, end_time, break_minutes, sort_order, archived)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET label=excluded.label, name=excluded.name, kind=excluded.kind,
             color=excluded.color, start_time=excluded.start_time, end_time=excluded.end_time,
             break_minutes=excluded.break_minutes, sort_order=excluded.sort_order, archived=excluded.archived`,
          c.id,
          c.label,
          c.name,
          c.kind,
          c.color,
          c.start,
          c.end,
          c.breakMinutes,
          c.sortOrder,
          c.archived ? 1 : 0,
        );
      }
    });
  }

  async saveDays(changes: DayChange[]): Promise<void> {
    if (changes.length === 0) return;
    const now = Date.now();
    await this.db.withExclusiveTransactionAsync(async (txn) => {
      for (const c of changes) {
        await txn.runAsync('DELETE FROM roster_entries WHERE date = ?', c.date);
        for (const e of c.after) {
          await txn.runAsync(
            'INSERT INTO roster_entries (date, slot, code_id, note, updated_at) VALUES (?, ?, ?, ?, ?)',
            e.date,
            e.slot,
            e.codeId,
            e.note,
            now,
          );
        }
      }
    });
  }

  async saveSettings(settings: Partial<Settings>): Promise<void> {
    await this.db.withExclusiveTransactionAsync(async (txn) => {
      for (const [key, value] of Object.entries(settings)) {
        await txn.runAsync(
          'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
          key,
          JSON.stringify(value),
        );
      }
    });
  }

  async eraseAll(): Promise<void> {
    await this.db.withExclusiveTransactionAsync(async (txn) => {
      await txn.execAsync('DELETE FROM roster_entries; DELETE FROM shift_codes; DELETE FROM settings;');
    });
  }
}
