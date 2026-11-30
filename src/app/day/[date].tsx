import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { formatDuration, isISODate } from '@/domain/dates';
import { activeCodes, paidMinutes } from '@/domain/shiftCodes';
import { MAX_SHIFTS_PER_DAY } from '@/domain/types';
import { t } from '@/i18n/en';
import { useApp } from '@/state/StoreProvider';
import { longDate } from '@/ui/format';
import { Icon } from '@/ui/Icon';
import { AppText, Button, ShiftChip, TextField } from '@/ui/primitives';
import { radius, space } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';
import { goBack } from '@/ui/nav';

interface Draft {
  codeId: string;
}

/** Edit one day: up to 3 shifts and a private note. Changes save on "Done" and can be undone. */
export default function DaySheet() {
  const c = useTheme();
  const { date } = useLocalSearchParams<{ date: string }>();
  const valid = typeof date === 'string' && isISODate(date);
  const existing = useApp((s) => (valid ? s.roster[date] : undefined));
  const allCodes = useApp((s) => s.codes);
  const setDay = useApp((s) => s.setDay);

  const [items, setItems] = useState<Draft[]>(() => (existing ?? []).map((e) => ({ codeId: e.codeId })));
  const [note, setNote] = useState(existing?.[0]?.note ?? '');
  const [picking, setPicking] = useState((existing ?? []).length === 0);
  const codes = useMemo(() => activeCodes(allCodes), [allCodes]);
  const byId = useMemo(() => new Map(allCodes.map((x) => [x.id, x])), [allCodes]);

  if (!valid) return null;

  const save = async () => {
    const trimmed = note.trim() || null;
    await setDay(date, items.map((it, i) => ({ codeId: it.codeId, note: i === 0 ? trimmed : null })));
    goBack('/roster');
  };

  const add = (codeId: string) => {
    if (items.length >= MAX_SHIFTS_PER_DAY) return;
    setItems([...items, { codeId }]);
    setPicking(false);
  };

  return (
    <ScrollView style={{ backgroundColor: c.ground }} contentContainerStyle={styles.content} testID="screen-day" keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
      <AppText variant="title" accessibilityRole="header" testID="day-title">
        {longDate(date)}
      </AppText>

      {items.length === 0 && !picking ? (
        <AppText variant="body" tone="muted">
          {t.day.empty}
        </AppText>
      ) : null}

      <View style={{ gap: space.sm }}>
        {items.map((it, i) => {
          const code = byId.get(it.codeId);
          if (!code) return null;
          const paid = paidMinutes(code, date);
          return (
            <View key={`${it.codeId}-${i}`} style={[styles.item, { backgroundColor: c.surface, borderColor: c.line }]} testID={`day-item-${i}`}>
              <ShiftChip code={code} size="lg" />
              <View style={{ flex: 1 }}>
                <AppText variant="bodyStrong">{code.name}</AppText>
                <AppText variant="caption" tone="muted">
                  {code.start && code.end ? `${code.start}–${code.end} · ${formatDuration(paid)} paid` : code.kind === 'leave' ? 'Leave' : 'Day off'}
                </AppText>
              </View>
              <Pressable
                testID={`day-remove-${i}`}
                accessibilityRole="button"
                accessibilityLabel={t.day.remove(code.name)}
                onPress={() => setItems(items.filter((_, j) => j !== i))}
                hitSlop={8}
                style={styles.remove}
              >
                <Icon name="close" size={20} color={c.muted} />
              </Pressable>
            </View>
          );
        })}
      </View>

      {picking ? (
        <View style={{ gap: space.sm }}>
          <AppText variant="label" tone="muted">
            {t.day.choose}
          </AppText>
          <View style={styles.grid}>
            {codes.map((code) => (
              <Pressable
                key={code.id}
                testID={`pick-${code.label}`}
                accessibilityRole="button"
                accessibilityLabel={`${code.name}${code.start ? `, ${code.start} to ${code.end}` : ''}`}
                onPress={() => add(code.id)}
                style={({ pressed }) => [styles.pick, { backgroundColor: pressed ? c.primaryWash : c.surface, borderColor: c.line }]}
              >
                <ShiftChip code={code} />
                <AppText variant="label" numberOfLines={1} style={{ flexShrink: 1 }}>
                  {code.name}
                </AppText>
              </Pressable>
            ))}
          </View>
        </View>
      ) : items.length < MAX_SHIFTS_PER_DAY ? (
        <Button title={t.day.addShift} variant="secondary" icon="plus" onPress={() => setPicking(true)} testID="day-add" compact />
      ) : (
        <AppText variant="caption" tone="muted">
          {t.day.maxReached}
        </AppText>
      )}

      <TextField
        testID="day-note"
        label={t.day.note}
        placeholder={t.day.notePlaceholder}
        value={note}
        onChangeText={setNote}
        maxLength={200}
        multiline
      />

      <Button title={t.common.done} onPress={save} testID="day-done" />
      {items.length > 0 ? (
        <Button title={t.day.clearDay} variant="ghost" onPress={() => setItems([])} testID="day-clear" compact />
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: space.xl, gap: space.lg, paddingBottom: space.xxl * 2 },
  item: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, borderRadius: radius.md, borderWidth: 1 },
  remove: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  pick: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.md, minHeight: 52, borderRadius: radius.md, borderWidth: 1, width: '48%' },
});
