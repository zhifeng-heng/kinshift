import { router } from 'expo-router';
import { View } from 'react-native';

import { t } from '@/i18n/en';
import { Icon } from '@/ui/Icon';
import { BrandMark } from '@/ui/onboarding';
import { AppText, Button, Screen } from '@/ui/primitives';
import { space } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

export default function Welcome() {
  const c = useTheme();
  return (
    <Screen
      testID="screen-welcome"
      edges={['top', 'bottom']}
      footer={<Button title={t.onboarding.start} onPress={() => router.push('/onboarding/name')} testID="welcome-start" />}
    >
      <View style={{ alignItems: 'center', gap: space.xl, paddingTop: space.xxl * 2 }}>
        <BrandMark size={96} />
        <AppText variant="display" center accessibilityRole="header">
          {t.onboarding.welcomeTitle}
        </AppText>
        <AppText variant="body" tone="muted" center>
          {t.onboarding.welcomeBody}
        </AppText>
      </View>
      <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'flex-start', marginTop: space.xl, paddingHorizontal: space.sm }}>
        <Icon name="shield" size={20} color={c.primary} />
        <AppText variant="caption" tone="muted" style={{ flex: 1 }}>
          {t.onboarding.welcomePrivacy}
        </AppText>
      </View>
    </Screen>
  );
}
