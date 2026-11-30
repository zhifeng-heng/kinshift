import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { addDays, addMonths, endOfMonth, toISODate, type ISODate } from '@/domain/dates';
import { MAX_PATTERN_LENGTH, patternChanges, type PatternStep } from '@/domain/roster';
import { activeCodes } from '@/domain/shiftCodes';
import { t } from '@/i18n/en';
import { useApp } from '@/state/StoreProvider';
import { shortDate } from '@/ui/format';
import { DateField } from '@/ui/pickers';
import { AppText, Button, Card, Screen, ShiftChip, SwitchRow } from '@/ui/primitives';
import { radius, space } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';
import { goBack } from '@/ui/nav';

/** Build a repeating cycle by tapping codes in order, preview it, then fill a date range. */
export default function PatternScreen() {
  const c = useTheme();
  const allCodes = useApp((s) => s.codes);
  const roster = useApp((s) => s.roster);
  const applyPattern = useApp((s) => s.applyPattern);
  const codes = useMemo(() => activeCodes(allCodes), [allCodes]);
  const byId = useMemo(() => new Map(allCodes.map((x) => [x.id, x])), [allCodes]);

  const today = toISODate(new Date());
  const [steps, setSteps] = useState<PatternStep[]>([]);
  const [start, setStart] = useState<ISODate>(today);
  const [end, setEnd] = useState<ISODate>(endOfMonth(addMonths(today, 2)));
  const [overwrite, setOverwrite] = useState(false);
  const [busy, setBusy] = useState(false);

  const safeEnd = end < start ? start : end;
  const changes = useMemo(
    () => patternChanges(roster, { steps, start, end: safeEnd, overwrite }),
    [roster, steps, start, safeEnd, overwrite],
  );
  const preview = steps.length ? Array.from({ length: 14 }, (_, i) => ({ date: addDays(start, i), step: steps[i % steps.length] ?? null })) : [];

  const apply = async () => {
    setBusy(true);
    await applyPattern({ steps, start, end: safeEnd, overwrite });
    setBusy(false);
    goBack('/roster');
  };

  return (
    <Screen
      testID="screen-pattern"
      edges={['bottom']}
      footer={
        <Button
          title={steps.length ? t.pattern.apply(changes.length) : t.pattern.nothingToApply}
          onPress={apply}
          disabled={changes.length === 0}
          loading={busy}
          testID="pattern-apply"
        />
      }
    >
      <View style={{ gap: space.xs }}>
        <AppText variant="heading">{t.pattern.stepsTitle}</AppText>
        <AppText variant="body" tone="muted">
          {t.pattern.stepsBody}
        </AppText>
      </View>

      <View style={styles.palette}>
        {codes.map((code) => (
          <Pressable
            key={code.id}
            testID={`step-add-${code.label}`}
            accessibilityRole="button"
            accessibilityLabel={`Add ${code.name} to the cycle`}
            disabled={steps.length >= MAX_PATTERN_LENGTH}
            onPress={() => setSteps([...steps, code.id])}
            style={({ pressed }) => [styles.add, { backgroundColor: c.shift[code.color].bg, opacity: pressed ? 0.7 : 1 }]}
          >
            <AppText variant="heading" color={c.shift[code.color].fg} maxFontSizeMultiplier={1.2}>
              {code.label}
            </AppText>
          </Pressable>
        ))}
        <Pressable
          testID="step-add-blank"
          accessibilityRole="button"
          accessibilityLabel="Add a blank day to the cycle"
          onPress={() => setSteps([...steps, null])}
          style={[styles.add, { backgroundColor: c.surfaceAlt, paddingHorizontal: 12 }]}
        >
          <AppText variant="label" tone="soft">
            {t.pattern.blank}
          </AppText>
        </Pressable>
      </View>

      <Card testID="pattern-cycle">
        <AppText variant="label" tone="muted" accessibilityLiveRegion="polite">
          {steps.length ? t.pattern.cycleLength(steps.length) : t.pattern.nothingToApply}
        </AppText>
        <View style={styles.cycle}>
          {steps.map((s, i) => {
            const code = s ? byId.get(s) : null;
            return code ? (
              <ShiftChip key={i} code={code} size="md" />
            ) : (
              <View key={i} style={[styles.blank, { borderColor: c.line }]} />
            );
          })}
        </View>
        {steps.length ? (
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <View style={{ flex: 1 }}>
              <Button title={t.pattern.removeLast} variant="secondary" compact onPress={() => setSteps(steps.slice(0, -1))} testID="step-remove" />
            </View>
            <View style={{ flex: 1 }}>
              <Button title={t.pattern.clear} variant="ghost" compact onPress={() => setSteps([])} testID="step-clear" />
            </View>
          </View>
        ) : null}
      </Card>

      {preview.length ? (
        <View style={{ gap: space.sm }}>
          <AppText variant="heading">{t.pattern.preview}</AppText>
          <View style={styles.preview} testID="pattern-preview">
            {preview.map(({ date, step }) => {
              const code = step ? byId.get(step) : null;
              return (
                <View key={date} style={[styles.previewDay, { backgroundColor: c.surface, borderColor: c.line }]}>
                  <AppText variant="caption" tone="muted" maxFontSizeMultiplier={1.2} numberOfLines={1}>
                    {shortDate(date)}
                  </AppText>
                  {code ? <ShiftChip code={code} size="sm" /> : <View style={{ height: 22 }} />}
                </View>
              );
            })}
          </View>
        </View>
      ) : null}
      <View style={{ flexDirection: 'row', gap: space.md }}>
        <DateField label={t.pattern.from} value={start} onChange={setStart} testID="pattern-start" />
        <DateField label={t.pattern.until} value={safeEnd} onChange={setEnd} minimum={start} testID="pattern-end" />
      </View>

      <Card>
        <SwitchRow title={t.pattern.overwrite} value={overwrite} onChange={setOverwrite} testID="pattern-overwrite" last />
      </Card>

    </Screen>
  );
}

const styles = StyleSheet.create({
  palette: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  add: { minWidth: 56, height: 52, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  cycle: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  blank: { minWidth: 36, height: 28, borderRadius: 8, borderWidth: 1.5, borderStyle: 'dashed' },
  preview: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  previewDay: { width: '13%', minWidth: 44, borderRadius: 10, borderWidth: StyleSheet.hairlineWidth, paddingVertical: 6, alignItems: 'center', gap: 4 },
});
