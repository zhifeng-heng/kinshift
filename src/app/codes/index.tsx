import { router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { activeCodes } from '@/domain/shiftCodes';
import { t } from '@/i18n/en';
import { useApp } from '@/state/StoreProvider';
import { Icon } from '@/ui/Icon';
import { AppText, Button, Screen, ShiftChip } from '@/ui/primitives';
import { radius, space } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

export default function CodesList() {
  const c = useTheme();
  const all = useApp((s) => s.codes);
  const codes = useMemo(() => activeCodes(all), [all]);

  return (
    <Screen
      testID="screen-codes"
      edges={['bottom']}
      footer={<Button title={t.codes.add} icon="plus" onPress={() => router.push({ pathname: '/codes/[id]', params: { id: 'new' } })} testID="codes-add" />}
    >
      <View style={{ gap: space.sm }}>
        {codes.map((code) => (
          <Pressable
            key={code.id}
            testID={`code-${code.label}`}
            accessibilityRole="button"
            accessibilityLabel={`${code.name}, code ${code.label}${code.start ? `, ${code.start} to ${code.end}` : ''}`}
            accessibilityHint="Double tap to edit"
            onPress={() => router.push({ pathname: '/codes/[id]', params: { id: code.id } })}
            style={({ pressed }) => [styles.row, { backgroundColor: pressed ? c.primaryWash : c.surface, borderColor: c.line }]}
          >
            <ShiftChip code={code} size="lg" />
            <View style={{ flex: 1 }}>
              <AppText variant="bodyStrong">{code.name}</AppText>
              <AppText variant="caption" tone="muted">
                {code.start && code.end ? `${code.start}–${code.end}${code.breakMinutes ? ` · ${code.breakMinutes} min break` : ''}` : t.codes.kinds[code.kind]}
              </AppText>
            </View>
            <Icon name="chevronRight" size={18} color={c.muted} />
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, borderRadius: radius.md, borderWidth: 1, minHeight: 68 },
});
