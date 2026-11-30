import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { PRESETS, type PresetId } from '@/domain/shiftCodes';
import { t } from '@/i18n/en';
import { useApp } from '@/state/StoreProvider';
import { OnboardingStep } from '@/ui/onboarding';
import { AppText, Button, ShiftChip } from '@/ui/primitives';
import { radius, space } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

export default function CodesStep() {
  const c = useTheme();
  const choosePreset = useApp((s) => s.choosePreset);
  const [picked, setPicked] = useState<PresetId>('den');
  const [busy, setBusy] = useState(false);

  const next = async () => {
    setBusy(true);
    await choosePreset(picked);
    setBusy(false);
    router.push('/onboarding/roster');
  };

  return (
    <OnboardingStep
      testID="screen-onboarding-codes"
      step={2}
      of={3}
      title={t.onboarding.codesTitle}
      body={t.onboarding.codesBody}
      footer={<Button title={t.common.continue} onPress={next} loading={busy} testID="codes-continue" />}
    >
      <View accessibilityRole="radiogroup" style={{ gap: space.md }}>
        {PRESETS.map((p) => {
          const selected = p.id === picked;
          return (
            <Pressable
              key={p.id}
              testID={`preset-${p.id}`}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              accessibilityLabel={`${p.title}: ${p.codes.map((x) => `${x.label} ${x.name}`).join(', ')}`}
              onPress={() => setPicked(p.id)}
              style={[
                styles.option,
                { backgroundColor: c.surface, borderColor: selected ? c.primary : c.line, borderWidth: selected ? 2 : 1 },
              ]}
            >
              <View style={[styles.radio, { borderColor: c.primary }]}>
                {selected ? <View style={[styles.dot, { backgroundColor: c.primary }]} /> : null}
              </View>
              <View style={{ flex: 1, gap: space.sm }}>
                <AppText variant="bodyStrong">{p.title}</AppText>
                <View style={styles.chips}>
                  {p.codes.map((x) => (
                    <ShiftChip key={x.label} code={x} size="sm" />
                  ))}
                </View>
              </View>
            </Pressable>
          );
        })}
      </View>
    </OnboardingStep>
  );
}

const styles = StyleSheet.create({
  option: { flexDirection: 'row', gap: space.md, padding: space.lg, borderRadius: radius.lg, alignItems: 'flex-start' },
  radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
});
