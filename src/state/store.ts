import { createStore, type StoreApi } from 'zustand/vanilla';

import type { Repository } from '@/data/repository';
import type { ImportRow } from '@/domain/exchange';
import {
  applyChanges,
  buildMap,
  dayChange,
  invertChanges,
  normaliseDay,
  paintChange,
  patternChanges,
  type PatternOptions,
} from '@/domain/roster';
import { presetCodes, type PresetId } from '@/domain/shiftCodes';
import {
  DEFAULT_SETTINGS,
  type DayChange,
  type RosterEntry,
  type RosterMap,
  type Settings,
  type ShiftCode,
} from '@/domain/types';
import { t } from '@/i18n/en';

export interface Toast {
  id: number;
  message: string;
  /** When set, the toast offers an Undo button. */
  canUndo: boolean;
  tone: 'info' | 'error';
}

interface UndoGroup {
  kind: 'paint' | 'other';
  at: number;
  changes: DayChange[];
}

export interface AppState {
  status: 'loading' | 'ready' | 'error';
  codes: ShiftCode[];
  roster: RosterMap;
  settings: Settings;
  /** The code being painted: an id, `null` for the eraser, `undefined` when not painting. */
  brush: string | null | undefined;
  undoStack: UndoGroup[];
  toast: Toast | null;

  init(): Promise<void>;
  updateSettings(patch: Partial<Settings>): Promise<void>;
  choosePreset(id: PresetId): Promise<void>;
  saveCode(code: ShiftCode): Promise<void>;
  newCodeId(): string;
  setBrush(brush: string | null | undefined): void;
  paint(date: string): Promise<void>;
  setDay(date: string, entries: Omit<RosterEntry, 'date' | 'slot'>[]): Promise<void>;
  applyPattern(opts: PatternOptions): Promise<number>;
  importRows(rows: ImportRow[], labelToCodeId: Record<string, string | null>): Promise<number>;
  undo(): Promise<void>;
  dismissToast(): void;
  eraseEverything(): Promise<void>;
}

export interface StoreDeps {
  makeId: () => string;
  now: () => number;
}

const UNDO_LIMIT = 20;
/** Paint taps closer together than this merge into one undo step ("Changed 6 days"). */
const PAINT_MERGE_MS = 15_000;

export type AppStore = StoreApi<AppState>;

export function createAppStore(repo: Repository, deps: StoreDeps): AppStore {
  let toastSeq = 0;

  return createStore<AppState>()((set, get) => {
    const showToast = (message: string, canUndo: boolean, tone: Toast['tone'] = 'info') =>
      set({ toast: { id: ++toastSeq, message, canUndo, tone } });

    /** Optimistically applies changes, saves them, and rolls back if the save fails. */
    async function commit(changes: DayChange[], kind: UndoGroup['kind'], message: (n: number) => string) {
      if (changes.length === 0) return 0;
      const previous = get().roster;
      set({ roster: applyChanges(previous, changes) });
      try {
        await repo.saveDays(changes);
      } catch {
        set({ roster: previous });
        showToast(t.common.somethingWrong, false, 'error');
        return 0;
      }
      const stack = get().undoStack;
      const last = stack[stack.length - 1];
      const now = deps.now();
      let group: UndoGroup;
      if (kind === 'paint' && last?.kind === 'paint' && now - last.at < PAINT_MERGE_MS) {
        group = { kind, at: now, changes: [...last.changes, ...changes] };
        set({ undoStack: [...stack.slice(0, -1), group] });
      } else {
        group = { kind, at: now, changes };
        set({ undoStack: [...stack, group].slice(-UNDO_LIMIT) });
      }
      const days = new Set(group.changes.map((c) => c.date)).size;
      showToast(message(days), true);
      return changes.length;
    }

    return {
      status: 'loading',
      codes: [],
      roster: {},
      settings: DEFAULT_SETTINGS,
      brush: undefined,
      undoStack: [],
      toast: null,

      async init() {
        try {
          const snap = await repo.load();
          set({
            status: 'ready',
            codes: snap.codes,
            roster: buildMap(snap.entries),
            settings: { ...DEFAULT_SETTINGS, ...snap.settings },
          });
        } catch {
          set({ status: 'error' });
        }
      },

      async updateSettings(patch) {
        const previous = get().settings;
        set({ settings: { ...previous, ...patch } });
        try {
          await repo.saveSettings(patch);
        } catch {
          set({ settings: previous });
          showToast(t.common.somethingWrong, false, 'error');
        }
      },

      async choosePreset(id) {
        // Earlier codes are archived, not deleted, so any day already using them keeps its label.
        const next = [...get().codes.map((c) => ({ ...c, archived: true })), ...presetCodes(id, deps.makeId)];
        try {
          await repo.saveCodes(next);
          set({ codes: next });
        } catch {
          showToast(t.common.somethingWrong, false, 'error');
        }
      },

      async saveCode(code) {
        const codes = get().codes;
        const exists = codes.some((c) => c.id === code.id);
        const next = exists ? codes.map((c) => (c.id === code.id ? code : c)) : [...codes, code];
        set({ codes: next });
        try {
          await repo.saveCodes([code]);
        } catch {
          set({ codes });
          showToast(t.common.somethingWrong, false, 'error');
        }
      },

      newCodeId: () => deps.makeId(),

      setBrush(brush) {
        set({ brush });
      },

      async paint(date) {
        const { brush, roster } = get();
        if (brush === undefined) return;
        const change = paintChange(roster, date, brush);
        if (change) await commit([change], 'paint', t.roster.painted);
      },

      async setDay(date, entries) {
        const change = dayChange(get().roster, date, normaliseDay(date, entries));
        if (change) await commit([change], 'other', t.roster.painted);
      },

      async applyPattern(opts) {
        const changes = patternChanges(get().roster, opts);
        await commit(changes, 'other', t.pattern.applied);
        return changes.length;
      },

      async importRows(rows, labelToCodeId) {
        const byLabel = new Map(
          get()
            .codes.filter((c) => !c.archived)
            .map((c) => [c.label.trim().toUpperCase(), c.id]),
        );
        const perDay = new Map<string, Omit<RosterEntry, 'date' | 'slot'>[]>();
        for (const r of rows) {
          const mapped = r.label in labelToCodeId ? labelToCodeId[r.label] : byLabel.get(r.label.trim().toUpperCase());
          if (!mapped) continue;
          const list = perDay.get(r.date) ?? [];
          list.push({ codeId: mapped, note: r.note });
          perDay.set(r.date, list);
        }
        const roster = get().roster;
        const changes = [...perDay.entries()]
          .map(([date, list]) => dayChange(roster, date, normaliseDay(date, list)))
          .filter((c): c is DayChange => c !== null);
        await commit(changes, 'other', t.importer.imported);
        return changes.length;
      },

      async undo() {
        const stack = get().undoStack;
        const last = stack[stack.length - 1];
        if (!last) return;
        const inverse = invertChanges(last.changes);
        const previous = get().roster;
        set({ roster: applyChanges(previous, inverse), undoStack: stack.slice(0, -1), toast: null });
        try {
          await repo.saveDays(inverse);
        } catch {
          set({ roster: previous, undoStack: stack });
          showToast(t.common.somethingWrong, false, 'error');
        }
      },

      dismissToast() {
        set({ toast: null });
      },

      async eraseEverything() {
        await repo.eraseAll();
        set({ codes: [], roster: {}, settings: DEFAULT_SETTINGS, undoStack: [], toast: null, brush: undefined });
      },
    };
  });
}
