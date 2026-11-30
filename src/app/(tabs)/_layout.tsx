import { Redirect, usePathname } from 'expo-router';
import { Tabs } from 'expo-router/tabs';
import { View } from 'react-native';

import { t } from '@/i18n/en';
import { useApp } from '@/state/StoreProvider';
import { Icon } from '@/ui/Icon';
import { fonts } from '@/ui/theme';
import { PAINT_BAR_HEIGHT, ToastHost } from '@/ui/ToastHost';
import { useTheme } from '@/ui/ThemeProvider';

export default function TabsLayout() {
  const c = useTheme();
  const onboardingDone = useApp((s) => s.settings.onboardingDone);
  const pathname = usePathname();
  if (!onboardingDone) return <Redirect href="/onboarding" />;

  return (
    <View style={{ flex: 1 }}>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: c.primary,
          tabBarInactiveTintColor: c.muted,
          tabBarStyle: { backgroundColor: c.surface, borderTopColor: c.line },
          tabBarLabelStyle: { fontFamily: fonts.bodyStrong, fontSize: 12 },
          tabBarAllowFontScaling: false,
          sceneStyle: { backgroundColor: c.ground },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: t.tabs.today,
            tabBarButtonTestID: 'tab-today',
            tabBarIcon: ({ color }) => <Icon name="sun" color={String(color)} />,
          }}
        />
        <Tabs.Screen
          name="roster"
          options={{
            title: t.tabs.roster,
            tabBarButtonTestID: 'tab-roster',
            tabBarIcon: ({ color }) => <Icon name="calendar" color={String(color)} />,
          }}
        />
        <Tabs.Screen
          name="me"
          options={{
            title: t.tabs.me,
            tabBarButtonTestID: 'tab-me',
            tabBarIcon: ({ color }) => <Icon name="user" color={String(color)} />,
          }}
        />
      </Tabs>
      {/* On Roster the toast sits above the paint bar so it never hides the brushes. */}
      <ToastHost bottomOffset={pathname === '/roster' ? 64 + PAINT_BAR_HEIGHT : 64} />
    </View>
  );
}
