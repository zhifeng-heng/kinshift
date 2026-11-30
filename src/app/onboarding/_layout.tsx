import { Stack } from 'expo-router';

import { useTheme } from '@/ui/ThemeProvider';

export default function OnboardingLayout() {
  const c = useTheme();
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.ground } }} />;
}
