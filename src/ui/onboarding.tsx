import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { t } from '@/i18n/en';

import { AppText, IconButton, Screen } from './primitives';
import { space } from './theme';
import { useTheme } from './ThemeProvider';

/** The Kinshift mark: one day split into sun and night. */
export function BrandMark({ size = 88 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 160 160" accessibilityLabel="Kinshift">
      <Rect width={160} height={160} rx={36} fill="#0E6E6A" />
      <Path d="M80 34a46 46 0 0 0 0 92Z" fill="#F6C453" />
      <Path d="M80 34a46 46 0 0 1 0 92Z" fill="#26336E" />
      <Circle cx={98} cy={64} r={5} fill="#F5F7F4" />
      <Circle cx={80} cy={80} r={46} fill="none" stroke="#F5F7F4" strokeWidth={5} />
    </Svg>
  );
}

export function OnboardingStep({
  step,
  of,
  title,
  body,
  children,
  footer,
  testID,
}: {
  step: number;
  of: number;
  title: string;
  body?: string;
  children?: ReactNode;
  footer: ReactNode;
  testID?: string;
}) {
  const c = useTheme();
  return (
    <Screen testID={testID} edges={['top', 'bottom']} footer={footer}>
      <View style={styles.top}>
        <IconButton icon="chevronLeft" label={t.common.back} onPress={() => router.back()} testID="onboarding-back" />
        <AppText variant="label" tone="muted">
          {t.onboarding.step(step, of)}
        </AppText>
        <View style={{ width: 48 }} />
      </View>
      <View style={styles.progress} accessible={false}>
        {Array.from({ length: of }, (_, i) => (
          <View key={i} style={[styles.bar, { backgroundColor: i < step ? c.primary : c.line }]} />
        ))}
      </View>
      <View style={{ gap: space.sm }}>
        <AppText variant="display" accessibilityRole="header">
          {title}
        </AppText>
        {body ? (
          <AppText variant="body" tone="muted">
            {body}
          </AppText>
        ) : null}
      </View>
      {children}
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginLeft: -12 },
  progress: { flexDirection: 'row', gap: 6 },
  bar: { flex: 1, height: 4, borderRadius: 4 },
});
