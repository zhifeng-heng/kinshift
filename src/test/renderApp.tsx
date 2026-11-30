import { Stack } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';

import { MemoryRepository } from '@/data/repository';
import { createAppStore, type AppStore } from '@/state/store';
import { StoreProvider } from '@/state/StoreProvider';
import { ThemeProvider } from '@/ui/ThemeProvider';

import TabsLayout from '@/app/(tabs)/_layout';
import TodayScreen from '@/app/(tabs)/index';
import MeScreen from '@/app/(tabs)/me';
import RosterScreen from '@/app/(tabs)/roster';
import CodesList from '@/app/codes/index';
import EditCode from '@/app/codes/[id]';
import DaySheet from '@/app/day/[date]';
import ExportSheet from '@/app/export';
import ImportScreen from '@/app/import';
import OnboardingLayout from '@/app/onboarding/_layout';
import CodesStep from '@/app/onboarding/codes';
import Welcome from '@/app/onboarding/index';
import NameStep from '@/app/onboarding/name';
import RosterStep from '@/app/onboarding/roster';
import PatternScreen from '@/app/pattern';

export interface TestApp {
  store: AppStore;
  repo: MemoryRepository;
}

/** A store backed by memory, optionally already onboarded with the Day/Evening/Night codes. */
export async function makeStore(opts: { onboarded: boolean }): Promise<TestApp> {
  const repo = new MemoryRepository();
  let n = 0;
  const store = createAppStore(repo, { makeId: () => `id${n++}`, now: () => Date.now() });
  await store.getState().init();
  if (opts.onboarded) {
    await store.getState().choosePreset('den');
    await store.getState().updateSettings({ onboardingDone: true, displayName: 'Aisyah' });
  }
  return { store, repo };
}

/**
 * Renders the real screens inside an in-memory router. The root layout here stands in for
 * `src/app/_layout.tsx`, which opens SQLite; everything below it is the production code.
 */
export function renderApp(store: AppStore, initialUrl = '/') {
  const Root = () => (
    <StoreProvider store={store}>
      <ThemeProvider preference="light">
        <Stack screenOptions={{ headerShown: false }} />
      </ThemeProvider>
    </StoreProvider>
  );
  return renderRouter(
    {
      _layout: Root,
      '(tabs)/_layout': TabsLayout,
      '(tabs)/index': TodayScreen,
      '(tabs)/roster': RosterScreen,
      '(tabs)/me': MeScreen,
      'onboarding/_layout': OnboardingLayout,
      'onboarding/index': Welcome,
      'onboarding/name': NameStep,
      'onboarding/codes': CodesStep,
      'onboarding/roster': RosterStep,
      'day/[date]': DaySheet,
      pattern: PatternScreen,
      import: ImportScreen,
      export: ExportSheet,
      'codes/index': CodesList,
      'codes/[id]': EditCode,
    },
    { initialUrl },
  );
}
