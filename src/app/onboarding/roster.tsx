import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { t } from '@/i18n/en';
import { useApp } from '@/state/StoreProvider';
import { Icon, type IconName } from '@/ui/Icon';
import { OnboardingStep } from '@/ui/onboarding';
import { AppText, Button } from '@/ui/primitives';
import { radius, space } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

type Choice = 'paint' | 'pattern' | 'import' | 'later';

export default function RosterStep() {
  const c = useTheme();
  const updateSettings = useApp((s) => s.updateSettings);

  const finish = async (choice: Choice) => {
    await updateSettings({ onboardingDone: true });
    if (choice === 'paint') router.replace({ pathname: '/roster', params: { paint: '1' } });
    else if (choice === 'later') router.replace('/');
    else {
      router.replace('/roster');
      router.push(choice === 'pattern' ? '/pattern' : '/import');
    }
  };

  const options: { id: Choice; icon: IconName; title: string; body: string }[] = [
    { id: 'paint', icon: 'paint', title: t.onboarding.optionPaint, body: t.onboarding.optionPaintBody },
    { id: 'pattern', icon: 'repeat', title: t.onboarding.optionPattern, body: t.onboarding.optionPatternBody },
    { id: 'import', icon: 'upload', title: t.onboarding.optionImport, body: t.onboarding.optionImportBody },
  ];

  return (
    <OnboardingStep
      testID="screen-onboarding-roster"
      step={3}
      of={3}
      title={t.onboarding.rosterTitle}
      body={t.onboarding.rosterBody}
      footer={<Button title={t.onboarding.later} variant="ghost" onPress={() => finish('later')} testID="roster-later" />}
    >
      <View style={{ gap: space.md }}>
        {options.map((o) => (
          <Pressable
            key={o.id}
            testID={`roster-${o.id}`}
            accessibilityRole="button"
            accessibilityLabel={o.title}
            accessibilityHint={o.body}
            onPress={() => finish(o.id)}
            style={({ pressed }) => [styles.option, { backgroundColor: pressed ? c.primaryWash : c.surface, borderColor: c.line }]}
          >
            <View style={[styles.icon, { backgroundColor: c.primaryWash }]}>
              <Icon name={o.icon} size={24} color={c.onPrimaryWash} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="bodyStrong">{o.title}</AppText>
              <AppText variant="caption" tone="muted">
                {o.body}
              </AppText>
            </View>
            <Icon name="chevronRight" size={20} color={c.muted} />
          </Pressable>
        ))}
      </View>
    </OnboardingStep>
  );
}

const styles = StyleSheet.create({
  option: { flexDirection: 'row', gap: space.md, padding: space.lg, borderRadius: radius.lg, borderWidth: 1, alignItems: 'center', minHeight: 84 },
  icon: { width: 48, height: 48, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
});
