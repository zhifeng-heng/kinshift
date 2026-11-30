import { MemoryRepository } from '@/data/repository';
import { activeCodes } from '@/domain/shiftCodes';

import { createAppStore } from './store';

function setup() {
  const repo = new MemoryRepository();
  let n = 0;
  let clock = 1_000_000;
  const store = createAppStore(repo, { makeId: () => `id${n++}`, now: () => clock });
  const advance = (ms: number) => {
    clock += ms;
  };
  return { repo, store, advance };
}

async function ready() {
  const ctx = setup();
  await ctx.store.getState().init();
  await ctx.store.getState().choosePreset('den');
  return ctx;
}

const code = (store: ReturnType<typeof setup>['store'], label: string) =>
  activeCodes(store.getState().codes).find((c) => c.label === label)!.id;

describe('app store', () => {
  it('loads defaults from an empty phone', async () => {
    const { store } = setup();
    await store.getState().init();
    const s = store.getState();
    expect(s.status).toBe('ready');
    expect(s.settings.onboardingDone).toBe(false);
    expect(s.codes).toEqual([]);
  });

  it('marks the app as errored when storage cannot be read', async () => {
    const { repo, store } = setup();
    repo.load = () => Promise.reject(new Error('disk'));
    await store.getState().init();
    expect(store.getState().status).toBe('error');
  });

  it('creates preset codes and persists them', async () => {
    const { repo, store } = await ready();
    expect(activeCodes(store.getState().codes).map((c) => c.label)).toEqual(['D', 'E', 'N', 'O', 'AL', 'T']);
    expect(repo.codes.size).toBe(6);
  });

  it('switching preset archives the old codes instead of deleting them', async () => {
    const { store } = await ready();
    await store.getState().choosePreset('long');
    const s = store.getState();
    expect(activeCodes(s.codes).map((c) => c.label)).toEqual(['LD', 'N', 'O', 'AL', 'T']);
    expect(s.codes.filter((c) => c.archived)).toHaveLength(6);
  });

  it('paints days, merges quick taps into one undo, and saves to storage', async () => {
    const { repo, store, advance } = await ready();
    store.getState().setBrush(code(store, 'N'));
    await store.getState().paint('2026-12-01');
    advance(1000);
    await store.getState().paint('2026-12-02');
    expect(Object.keys(store.getState().roster)).toEqual(['2026-12-01', '2026-12-02']);
    expect(repo.entries.size).toBe(2);
    expect(store.getState().undoStack).toHaveLength(1);
    expect(store.getState().toast?.message).toBe('Changed 2 days');

    await store.getState().undo();
    expect(store.getState().roster).toEqual({});
    expect(repo.entries.size).toBe(0);
  });

  it('starts a new undo step after a pause', async () => {
    const { store, advance } = await ready();
    store.getState().setBrush(code(store, 'D'));
    await store.getState().paint('2026-12-01');
    advance(60_000);
    await store.getState().paint('2026-12-02');
    expect(store.getState().undoStack).toHaveLength(2);
    await store.getState().undo();
    expect(Object.keys(store.getState().roster)).toEqual(['2026-12-01']);
  });

  it('does nothing when not in paint mode', async () => {
    const { store } = await ready();
    await store.getState().paint('2026-12-01');
    expect(store.getState().roster).toEqual({});
  });

  it('erases with the clear brush', async () => {
    const { store } = await ready();
    store.getState().setBrush(code(store, 'D'));
    await store.getState().paint('2026-12-01');
    store.getState().setBrush(null);
    await store.getState().paint('2026-12-01');
    expect(store.getState().roster).toEqual({});
  });

  it('rolls back and shows an error when saving fails', async () => {
    const { repo, store } = await ready();
    store.getState().setBrush(code(store, 'D'));
    repo.failNextWrite = true;
    await store.getState().paint('2026-12-01');
    expect(store.getState().roster).toEqual({});
    expect(store.getState().toast?.tone).toBe('error');
    expect(store.getState().undoStack).toHaveLength(0);
  });

  it('sets a day with several shifts and a note', async () => {
    const { store } = await ready();
    await store.getState().setDay('2026-12-05', [
      { codeId: code(store, 'O'), note: null },
      { codeId: code(store, 'T'), note: 'Mandatory BLS' },
    ]);
    expect(store.getState().roster['2026-12-05']!.map((e) => e.slot)).toEqual([0, 1]);
  });

  it('applies a pattern as one undoable step', async () => {
    const { store } = await ready();
    const steps = ['D', 'D', 'N', 'N', 'O', 'O'].map((l) => code(store, l));
    const n = await store.getState().applyPattern({ steps, start: '2026-12-01', end: '2026-12-31', overwrite: true });
    expect(n).toBe(31);
    expect(store.getState().toast?.message).toBe('Filled 31 days');
    await store.getState().undo();
    expect(store.getState().roster).toEqual({});
  });

  it('imports rows, mapping unknown labels and skipping others', async () => {
    const { store } = await ready();
    const rows = [
      { date: '2026-12-01', label: 'n', note: null },
      { date: '2026-12-02', label: 'ND', note: null },
      { date: '2026-12-03', label: 'XX', note: null },
    ];
    const n = await store.getState().importRows(rows, { ND: code(store, 'N'), XX: null });
    expect(n).toBe(2);
    expect(Object.keys(store.getState().roster)).toEqual(['2026-12-01', '2026-12-02']);
  });

  it('remembers settings', async () => {
    const { repo, store } = await ready();
    await store.getState().updateSettings({ displayName: 'Aisyah', onboardingDone: true });
    expect(repo.settings).toMatchObject({ displayName: 'Aisyah', onboardingDone: true });
    const again = createAppStore(repo, { makeId: () => 'x', now: () => 0 });
    await again.getState().init();
    expect(again.getState().settings.displayName).toBe('Aisyah');
  });

  it('deletes everything', async () => {
    const { repo, store } = await ready();
    store.getState().setBrush(code(store, 'D'));
    await store.getState().paint('2026-12-01');
    await store.getState().eraseEverything();
    expect(store.getState().roster).toEqual({});
    expect(store.getState().codes).toEqual([]);
    expect(repo.codes.size).toBe(0);
    expect(store.getState().settings.onboardingDone).toBe(false);
  });
});
