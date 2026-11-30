# Kinshift — development plan

Kinshift is a free, ad-free shift-roster app for nurses (iOS + Android), built with
Expo SDK 58 / React Native 0.88 and TypeScript. Product plan and designs:

- Plan: https://claude.ai/artifact/VwFzKn99vfQayCPFvcYesj
- Designs: https://claude.ai/artifact/JR9sgsPwND2TAytJYqcfUC

## Principles that shape every phase

1. **Offline-first.** Every change is written to SQLite on the phone before anything else.
   The app is fully usable with no network and no account.
2. **Dummy-proof.** One obvious next step on every screen, plain words, big targets
   (44 pt minimum), undo instead of "are you sure?", and an empty state that says what to do.
3. **Private by default.** No analytics or ad SDKs. Nothing leaves the phone in Phases 0–2.
4. **Accessible.** Shift codes are always letter + colour, every control has a screen-reader
   label, text scales with the system font size (capped only inside the dense calendar grid).
5. **Correct time maths.** Dates are stored as `YYYY-MM-DD` strings; shift times as `HH:mm`
   wall-clock times. Durations are computed in the device time zone so overnight shifts and
   daylight-saving changes are right. The domain tests run in four time zones.
6. **A feature is done only when its automated tests pass** (see Definition of done).

## Phases

| Phase | Scope | Status |
| --- | --- | --- |
| 0. Foundations | Project, TypeScript strict, lint, design tokens (light/dark), fonts, navigation shell, i18n strings, Jest + Testing Library, Maestro E2E, CI | Done |
| 1. Offline roster core | Onboarding, shift-code presets and editor, month roster with tap-to-paint and undo, day editor (up to 3 shifts a day), repeating-pattern builder, Today screen (next shift, week strip, month totals), CSV/ICS export, CSV import, settings, delete-all | Done (hardening items below) |
| 2. Calendar and alerts | One-calendar / separate modes (expo-calendar, dedicated "Kinshift shifts" calendar), personal events shown in-app, shift and leave-by reminders, iOS widgets + Live Activity, Android Glance widget, on-shift night mode | Planned |
| 3. Backup and sharing | Supabase backend, anonymous backup, Sign in with Apple / Google / passkeys, family web link, circles, off-together finder, account deletion | Planned |
| 4. Roster scan | On-device OCR, row crop + blur, `parse-roster` edge function calling Claude Opus 5.5, review screen with flagged days | Planned |
| 5. Care and work | Night-run sleep plan, rested check-in, hours vs rostered, pay estimate, leave balances, ward swap board | Planned |
| 6. Hardening and release | Device-lab runs, accessibility audit, performance profiling, store listings, privacy labels, Google closed test (12+ testers, 14 days), TestFlight | Planned |

## Definition of done (every feature)

- `npm run verify` passes: typecheck, lint, unit + component tests, domain tests in 4 time zones.
- The feature's Maestro flow passes on the iOS simulator **and** the Android emulator.
- Every interactive element has an `accessibilityLabel`/role and a `testID`.
- Works at the largest system font size and on a 360 dp-wide Android screen.
- No new network calls, permissions or third-party SDKs without a note in this file.

## Testing strategy

| Layer | Tool | What it covers | Where |
| --- | --- | --- | --- |
| Domain unit tests | Jest | Dates, overnight shifts, DST, patterns, totals, next shift, CSV/ICS | `src/domain/*.test.ts` |
| Store tests | Jest + in-memory repository | Paint, undo, patterns, import, onboarding state | `src/state/*.test.ts` |
| Component tests | Jest + React Native Testing Library | Screens render the right state and respond to taps | `src/**/*.test.tsx` |
| End-to-end | Maestro on simulator/emulator | Real app on iOS and Android, user journeys | `e2e/flows/*.yaml` |
| Device coverage | Firebase Test Lab / BrowserStack (Phase 6) | Samsung, Xiaomi, Oppo, Pixel, older Android 10–16 | CI job, Phase 6 |

## Android device coverage

- `minSdkVersion` follows Expo SDK 58 defaults; tested on Android 12 (Pixel 3a, small screen)
  and Android 14 (Pixel 5) emulators locally, plus a device lab in Phase 6.
- Edge-to-edge layout with safe-area insets (gesture and 3-button navigation).
- No exact-alarm or background-service features until Phase 2; then OEM battery-saver guidance
  (Xiaomi, Samsung, Oppo, Huawei) is shown in-app when reminders are switched on.
- Text uses system font scaling; the month grid caps scaling at 1.3x so dates never clip.

## What we need from the product owner, by phase

| Phase | Needed |
| --- | --- |
| 2 | An iPhone and one or two Android phones (ideally Samsung + Xiaomi) for device testing; Apple Developer account for widgets on a real device |
| 3 | Supabase account, a domain for share links and the privacy policy, Google Play + Apple accounts |
| 4 | Anthropic API key; 20+ consented, anonymised roster photos to build the scan test set |
| 6 | 12+ closed-test testers on Android, TestFlight testers on iOS |

## Status at 30 Nov 2026

Verified on the code at this date:

| Check | Result |
| --- | --- |
| `npm run verify` (typecheck, lint, 76 unit + component tests, domain tests in London, New York, Singapore, Sydney) | Pass |
| Coverage | 86% lines overall, 95% for `src/domain` |
| Maestro E2E, iOS 27 simulator (iPhone 17, release build) | 7/7 flows pass |
| Maestro E2E, Android 14 emulator (Pixel 5 profile, release build) | 7/7 flows pass |
| Maestro E2E, Android 14 at 360 dp width + 130% system text | 7/7 flows pass |

Bugs found by the automated runs and fixed: undo toast covering the paint bar; iOS modals with
no Cancel; screens opened from a link had nowhere to go back to; "Day" shown instead of "Off" in
the type picker; Android header crowding; key actions and the pattern preview pushed off-screen on
small phones with large text; keyboard hiding the Continue button on iOS; no way out of a stuck
splash screen (now a retry after 12 s).

### Phase 1 hardening still open

- [ ] On a real iPhone, confirm Save/Done work with one tap while the keyboard is open.
- [ ] Unit-test `SQLiteRepository` and its migrations against a real SQLite (today only E2E covers it).
- [ ] E2E for CSV import through the system file picker and for the share sheet (needs device fixtures).
- [ ] Manual VoiceOver and TalkBack pass on every screen.
- [ ] Android 8–11 (API 26–30) and OEM skins (Samsung One UI, Xiaomi HyperOS) in a device lab.
- [ ] Final app icon review by a designer; store screenshots.
