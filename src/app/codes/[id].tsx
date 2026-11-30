import { Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { formatDuration } from '@/domain/dates';
import { activeCodes, needsTimes, paidMinutes, validateCode } from '@/domain/shiftCodes';
import { SHIFT_COLORS, type ShiftCode, type ShiftKind } from '@/domain/types';
import { t } from '@/i18n/en';
import { useApp } from '@/state/StoreProvider';
import { MinutesStepper, TimeField } from '@/ui/pickers';
import { AppText, Button, Card, Screen, Segmented, ShiftChip, TextField } from '@/ui/primitives';
import { radius, space } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';
import { goBack } from '@/ui/nav';

export default function EditCode() {
  const c = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const codes = useApp((s) => s.codes);
  const saveCode = useApp((s) => s.saveCode);
  const newCodeId = useApp((s) => s.newCodeId);
  const isNew = id === 'new';

  const initial = useMemo<ShiftCode>(() => {
    const found = codes.find((x) => x.id === id);
    if (found) return found;
    return {
      id: newCodeId(),
      label: '',
      name: '',
      kind: 'work',
      color: 'teal',
      start: '08:00',
      end: '16:00',
      breakMinutes: 30,
      sortOrder: activeCodes(codes).length,
      archived: false,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const [draft, setDraft] = useState<ShiftCode>(initial);
  const [touched, setTouched] = useState(false);
  const errors = validateCode(draft, codes);
  const errorText = (e: (typeof errors)[number]) => t.codes.errors[e];
  const set = (patch: Partial<ShiftCode>) => setDraft({ ...draft, ...patch });

  const setKind = (kind: ShiftKind) => {
    const timed = needsTimes(kind);
    set({
      kind,
      start: timed ? (draft.start ?? '08:00') : null,
      end: timed ? (draft.end ?? '16:00') : null,
      breakMinutes: timed ? draft.breakMinutes : 0,
    });
  };

  const save = async () => {
    setTouched(true);
    if (errors.length) return;
    await saveCode({ ...draft, label: draft.label.trim(), name: draft.name.trim() });
    goBack('/codes');
  };

  const archive = () =>
    Alert.alert(t.codes.archive, t.codes.archiveBody, [
      { text: t.common.cancel, style: 'cancel' },
      {
        text: t.codes.archive,
        style: 'destructive',
        onPress: async () => {
          await saveCode({ ...draft, archived: true });
          goBack('/codes');
        },
      },
    ]);

  const timed = needsTimes(draft.kind) && draft.start && draft.end;
  const overnight = timed && draft.end! <= draft.start!;
  const fieldError = (e: (typeof errors)[number]) => (touched && errors.includes(e) ? errorText(e) : null);

  return (
    <Screen
      testID="screen-code-edit"
      edges={['bottom']}
      footer={<Button title={t.common.save} onPress={save} testID="code-save" />}
    >
      <Stack.Screen options={{ title: isNew ? t.codes.newTitle : t.codes.editTitle }} />
      <View style={{ alignItems: 'center' }} accessible={false}>
        <ShiftChip code={{ label: draft.label.trim() || '?', color: draft.color }} size="lg" />
      </View>

      <TextField
        testID="code-label"
        label={t.codes.label}
        hint={t.codes.labelHint}
        value={draft.label}
        onChangeText={(v) => set({ label: v.toUpperCase().slice(0, 4) })}
        autoCapitalize="characters"
        autoCorrect={false}
        maxLength={4}
        error={fieldError('labelRequired') ?? fieldError('labelTooLong') ?? fieldError('labelTaken')}
      />
      <TextField
        testID="code-name"
        label={t.codes.name}
        value={draft.name}
        onChangeText={(v) => set({ name: v.slice(0, 30) })}
        maxLength={30}
        error={fieldError('nameRequired')}
      />

      <View style={{ gap: space.xs }}>
        <AppText variant="label">{t.codes.kind}</AppText>
        <Segmented
          label={t.codes.kind}
          testID="code-kind"
          value={draft.kind}
          onChange={setKind}
          options={(['work', 'off', 'leave', 'training'] as ShiftKind[]).map((k) => ({ value: k, label: t.codes.kindsShort[k] }))}
        />
      </View>

      <View style={{ gap: space.xs }}>
        <AppText variant="label">{t.codes.colour}</AppText>
        <View style={styles.colours} accessibilityRole="radiogroup">
          {SHIFT_COLORS.map((col) => {
            const selected = draft.color === col;
            return (
              <Pressable
                key={col}
                testID={`colour-${col}`}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                accessibilityLabel={`${t.codes.colourNames[col]} colour`}
                onPress={() => set({ color: col })}
                style={[styles.swatch, { backgroundColor: c.shift[col].bg, borderColor: selected ? c.ink : 'transparent' }]}
              >
                <AppText variant="label" color={c.shift[col].fg}>
                  {draft.label.trim() || 'A'}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </View>

      {needsTimes(draft.kind) && draft.start && draft.end ? (
        <Card>
          <View style={{ flexDirection: 'row', gap: space.md }}>
            <TimeField label={t.codes.start} value={draft.start} onChange={(v) => set({ start: v })} testID="code-start" />
            <TimeField label={t.codes.end} value={draft.end} onChange={(v) => set({ end: v })} testID="code-end" />
          </View>
          {overnight ? (
            <AppText variant="caption" tone="primary">
              {t.codes.endsNextDay}
            </AppText>
          ) : null}
          <MinutesStepper label={t.codes.breakLabel} value={draft.breakMinutes} onChange={(v) => set({ breakMinutes: v })} testID="code-break" />
          <AppText variant="bodyStrong" testID="code-paid">
            {t.codes.paid(formatDuration(paidMinutes(draft, '2026-01-15')))}
          </AppText>
          {fieldError('timesRequired') || fieldError('timeInvalid') ? (
            <AppText variant="caption" tone="danger">
              {fieldError('timesRequired') ?? fieldError('timeInvalid')}
            </AppText>
          ) : null}
        </Card>
      ) : null}

      {!isNew ? (
        <View style={{ gap: space.xs }}>
          <Button title={t.codes.archive} variant="ghost" onPress={archive} testID="code-archive" compact />
          <AppText variant="caption" tone="muted" center>
            {t.codes.archiveBody}
          </AppText>
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  colours: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  swatch: { width: 52, height: 48, borderRadius: radius.md, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});
