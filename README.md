# Kinshift

A free, ad-free shift-roster app for nurses, by Gratia. iOS and Android, built with
Expo SDK 58, React Native 0.88 and TypeScript.

- Product plan: https://claude.ai/artifact/VwFzKn99vfQayCPFvcYesj
- Designs: https://claude.ai/artifact/JR9sgsPwND2TAytJYqcfUC
- Phases and definition of done: [docs/DEVELOPMENT_PLAN.md](docs/DEVELOPMENT_PLAN.md)

## Run it

```bash
npm install
npm run ios        # builds and opens the iOS simulator (first build ~15 min)
npm run android    # builds and opens the Android emulator
```

## Test it

```bash
npm run verify            # typecheck + lint + unit/component tests + time-zone runs
npm test -- --coverage    # coverage report in coverage/

npm run build:e2e:ios     # release build on the simulator (no Metro needed)
npm run e2e:ios           # Maestro end-to-end flows in e2e/flows
npm run build:e2e:android
npm run e2e:android
```

## Where things live

| Path | What |
| --- | --- |
| `src/domain/` | Pure business rules: dates, shift codes, overnight + DST maths, patterns, totals, CSV/ICS. No React, fully unit-tested. |
| `src/data/` | Storage. `SQLiteRepository` on devices (with migrations), `MemoryRepository` in tests. |
| `src/state/` | The app store (Zustand): optimistic saves, rollback on failure, undo. |
| `src/ui/` | Design system: theme tokens, components, month grid, pickers, toast. |
| `src/app/` | Screens (Expo Router). Every file is a route. |
| `src/i18n/en.ts` | Every word the user sees. |
| `src/test/` | Screen-level journey tests on an in-memory router. |
| `e2e/` | Maestro flows that drive the real app on simulators and emulators. |

## Privacy

Phase 1 makes no network calls and ships no analytics or ad SDKs. The roster lives in
SQLite on the phone and is included in the phone's own backup (iCloud / Android Auto Backup).
