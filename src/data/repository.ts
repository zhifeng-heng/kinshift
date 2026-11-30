import type { DayChange, RosterEntry, Settings, ShiftCode } from '@/domain/types';

export interface Snapshot {
  codes: ShiftCode[];
  entries: RosterEntry[];
  settings: Partial<Settings>;
}

/**
 * Everything the app persists goes through this interface. The SQLite version runs on
 * devices; the in-memory version backs unit and component tests.
 */
export interface Repository {
  load(): Promise<Snapshot>;
  saveCodes(codes: ShiftCode[]): Promise<void>;
  /** Writes a batch of day changes atomically. */
  saveDays(changes: DayChange[]): Promise<void>;
  saveSettings(settings: Partial<Settings>): Promise<void>;
  /** Deletes every roster entry, code and setting. */
  eraseAll(): Promise<void>;
}

export class MemoryRepository implements Repository {
  codes = new Map<string, ShiftCode>();
  entries = new Map<string, RosterEntry[]>();
  settings: Partial<Settings> = {};
  /** Set to make the next write fail, to test error handling. */
  failNextWrite = false;

  private check() {
    if (this.failNextWrite) {
      this.failNextWrite = false;
      throw new Error('Simulated write failure');
    }
  }

  async load(): Promise<Snapshot> {
    return {
      codes: [...this.codes.values()],
      entries: [...this.entries.values()].flat(),
      settings: { ...this.settings },
    };
  }

  async saveCodes(codes: ShiftCode[]) {
    this.check();
    for (const c of codes) this.codes.set(c.id, { ...c });
  }

  async saveDays(changes: DayChange[]) {
    this.check();
    for (const c of changes) {
      if (c.after.length === 0) this.entries.delete(c.date);
      else this.entries.set(c.date, c.after.map((e) => ({ ...e })));
    }
  }

  async saveSettings(settings: Partial<Settings>) {
    this.check();
    this.settings = { ...this.settings, ...settings };
  }

  async eraseAll() {
    this.check();
    this.codes.clear();
    this.entries.clear();
    this.settings = {};
  }
}
