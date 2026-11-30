import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold } from '@expo-google-fonts/plus-jakarta-sans';
import { randomUUID } from 'expo-crypto';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { SQLiteRepository } from '@/data/sqliteRepository';
import { t } from '@/i18n/en';
import { createAppStore, type AppStore } from '@/state/store';
import { StoreProvider, useApp } from '@/state/StoreProvider';
import { AppText, Button } from '@/ui/primitives';
import { goBack } from '@/ui/nav';
import { useTheme, ThemeProvider } from '@/ui/ThemeProvider';

SplashScreen.preventAutoHideAsync().catch(() => {});

/** Opens the on-phone database (running migrations) and loads everything into memory. */
async function bootstrap(): Promise<AppStore> {
  const repo = await SQLiteRepository.open();
  const store = createAppStore(repo, { makeId: randomUUID, now: Date.now });
  await store.getState().init();
  return store;
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });
  const [store, setStore] = useState<AppStore | null>(null);
  const [openError, setOpenError] = useState(false);
  const [slow, setSlow] = useState(false);

  // Safety net: never leave someone staring at the splash screen. After 12 s, offer a retry.
  useEffect(() => {
    if (store) return;
    const id = setTimeout(() => setSlow(true), 12_000);
    return () => clearTimeout(id);
  }, [store]);

  const open = useCallback(() => {
    bootstrap().then(setStore, () => setOpenError(true));
  }, []);

  useEffect(open, [open]);

  const retry = () => {
    setOpenError(false);
    setSlow(false);
    open();
  };

  // If fonts fail we still start: the system font is a fine fallback.
  const ready = ((fontsLoaded || !!fontError) && (store !== null || openError)) || slow;
  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  if (!ready) return null;

  return (
    <SafeAreaProvider>
      {store ? (
        <StoreProvider store={store}>
          <ThemedApp />
        </StoreProvider>
      ) : (
        <ThemeProvider preference="system">
          <StartupError onRetry={retry} message={openError ? t.common.somethingWrong : t.common.slowStart} />
        </ThemeProvider>
      )}
    </SafeAreaProvider>
  );
}

function ThemedApp() {
  const preference = useApp((s) => s.settings.theme);
  const status = useApp((s) => s.status);
  const init = useApp((s) => s.init);
  return (
    <ThemeProvider preference={preference}>
      {status === 'error' ? <StartupError onRetry={init} /> : <AppStack />}
    </ThemeProvider>
  );
}

function AppStack() {
  const c = useTheme();
  return (
    <>
      <StatusBar style={c.scheme === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: c.ground },
          headerStyle: { backgroundColor: c.ground },
          headerTintColor: c.primary,
          headerTitleStyle: { color: c.ink, fontFamily: 'PlusJakartaSans_700Bold' },
          headerShadowVisible: false,
          headerTitleAlign: 'center',
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="onboarding" options={{ gestureEnabled: false }} />
        <Stack.Screen
          name="day/[date]"
          options={{ presentation: 'formSheet', sheetAllowedDetents: [0.75, 1], sheetGrabberVisible: true, contentStyle: { backgroundColor: c.ground } }}
        />
        <Stack.Screen name="pattern" options={{ presentation: 'modal', headerShown: true, title: t.pattern.title, headerLeft: CloseButton }} />
        <Stack.Screen name="import" options={{ presentation: 'modal', headerShown: true, title: t.importer.title, headerLeft: CloseButton }} />
        <Stack.Screen name="export" options={{ presentation: 'formSheet', sheetAllowedDetents: 'fitToContents', sheetGrabberVisible: true }} />
        <Stack.Screen name="codes/index" options={{ headerShown: true, title: t.codes.title, headerBackTitle: t.common.back }} />
        <Stack.Screen name="codes/[id]" options={{ presentation: 'modal', headerShown: true, title: t.codes.editTitle, headerLeft: CloseButton }} />
      </Stack>
    </>
  );
}

/** Modals get an explicit Cancel: swiping down is not obvious to everyone. */
function CloseButton() {
  const c = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={t.common.cancel} onPress={() => goBack('/roster')} hitSlop={12} testID="modal-cancel" style={{ paddingRight: 16, minHeight: 44, justifyContent: 'center' }}>
      <AppText variant="bodyStrong" color={c.primary}>
        {t.common.cancel}
      </AppText>
    </Pressable>
  );
}

function StartupError({ onRetry, message = t.common.somethingWrong }: { onRetry: () => void; message?: string }) {
  const c = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: c.ground, justifyContent: 'center', padding: 24, gap: 16 }} testID="startup-error">
      <AppText variant="title" center>
        {message}
      </AppText>
      <Button title={t.common.tryAgain} onPress={onRetry} testID="startup-retry" />
    </View>
  );
}
