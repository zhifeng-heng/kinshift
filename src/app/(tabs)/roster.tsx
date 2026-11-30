import * as Haptics from 'expo-haptics';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { addMonths, endOfMonth, formatHours, startOfMonth, toISODate, type ISODate } from '@/domain/dates';
import { summarize } from '@/domain/roster';
import { activeCodes } from '@/domain/shiftCodes';
import { t } from '@/i18n/en';
import { useApp } from '@/state/StoreProvider';
import { monthTitle } from '@/ui/format';
import { Icon } from '@/ui/Icon';
import { MonthGrid } from '@/ui/MonthGrid';
import { AppText, IconButton } from '@/ui/primitives';
import { fonts, radius, space } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

export default function RosterScreen() {
  const c = useTheme();
  const params = useLocalSearchParams<{ paint?: string }>();
  const today = toISODate(new Date());
  const [month, setMonth] = useState<ISODate>(startOfMonth(today));

  const roster = useApp((s) => s.roster);
  const allCodes = useApp((s) => s.codes);
  const weekStartsOn = useApp((s) => s.settings.weekStartsOn);
  const haptics = useApp((s) => s.settings.haptics);
  const brush = useApp((s) => s.brush);
  const setBrush = useApp((s) => s.setBrush);
  const paint = useApp((s) => s.paint);

  const codes = useMemo(() => activeCodes(allCodes), [allCodes]);
  const painting = brush !== undefined;
  const brushCode = codes.find((x) => x.id === brush) ?? null;

  // Arriving from onboarding with "Tap days on a calendar" starts in paint mode on the first work code.
  useEffect(() => {
    if (params.paint === '1' && brush === undefined && codes[0]) setBrush(codes[0].id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.paint]);

  // Leaving the tab stops painting so a later tap never paints by surprise.
  useFocusEffect(useCallback(() => () => setBrush(undefined), [setBrush]));

  const summary = useMemo(() => summarize(roster, allCodes, month, endOfMonth(month)), [roster, allCodes, month]);

  const onPressDay = useCallback(
    (date: ISODate) => {
      if (painting) {
        if (haptics) Haptics.selectionAsync().catch(() => {});
        paint(date);
      } else {
        router.push({ pathname: '/day/[date]', params: { date } });
      }
    },
    [painting, haptics, paint],
  );

  const toggleBrush = (id: string | null) => setBrush(brush === id ? undefined : id);

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: c.ground }} testID="screen-roster">
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <IconButton icon="chevronLeft" label={t.roster.previousMonth} onPress={() => setMonth(addMonths(month, -1))} testID="month-prev" />
          <AppText variant="title" accessibilityRole="header" testID="month-title" style={{ flex: 1 }} center>
            {monthTitle(month)}
          </AppText>
          <IconButton icon="chevronRight" label={t.roster.nextMonth} onPress={() => setMonth(addMonths(month, 1))} testID="month-next" />
        </View>

        <View style={styles.summary}>
          <Pill text={t.today.shifts(summary.shifts)} testID="sum-shifts" />
          <Pill text={t.today.hours(formatHours(summary.paidMinutes))} testID="sum-hours" />
          {summary.nights > 0 ? <Pill text={t.today.nights(summary.nights)} /> : null}
          {summary.leaveDays > 0 ? <Pill text={t.today.leave(summary.leaveDays)} /> : null}
          {month !== startOfMonth(today) ? (
            <Pressable accessibilityRole="button" onPress={() => setMonth(startOfMonth(today))} testID="month-today" style={[styles.pill, { borderColor: c.primary }]}>
              <AppText variant="label" tone="primary">
                {t.roster.goToday}
              </AppText>
            </Pressable>
          ) : null}
        </View>

        <View style={styles.actions}>
          <Action icon="repeat" label={t.roster.pattern} onPress={() => router.push('/pattern')} testID="action-pattern" />
          <Action icon="upload" label={t.roster.import} onPress={() => router.push('/import')} testID="action-import" />
          <Action icon="download" label={t.roster.export} onPress={() => router.push('/export')} testID="action-export" />
        </View>

        <MonthGrid
          month={month}
          today={today}
          weekStartsOn={weekStartsOn}
          roster={roster}
          codes={allCodes}
          painting={painting}
          paintName={brushCode?.name ?? null}
          onPressDay={onPressDay}
        />

      </ScrollView>

      {/* Paint bar: pick a shift, then tap days. Tap the same shift again to stop. */}
      <View style={[styles.paintBar, { backgroundColor: c.surface, borderTopColor: c.line }]}>
        <AppText variant="label" tone={painting ? 'primary' : 'muted'} accessibilityLiveRegion="polite" testID="paint-hint">
          {painting ? (brushCode ? t.roster.paintingWith(brushCode.name, brushCode.label) : t.roster.clearing) : t.roster.paintHint}
        </AppText>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
          {codes.map((code) => {
            const selected = brush === code.id;
            const tone = c.shift[code.color];
            return (
              <Pressable
                key={code.id}
                testID={`brush-${code.label}`}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                accessibilityLabel={`Paint ${code.name}`}
                accessibilityHint={selected ? 'Double tap to stop painting' : 'Then tap days to set them'}
                onPress={() => toggleBrush(code.id)}
                style={[styles.brush, { backgroundColor: tone.bg, borderColor: selected ? c.ink : 'transparent' }]}
              >
                <AppText variant="heading" color={tone.fg} maxFontSizeMultiplier={1.2} style={{ fontFamily: fonts.display }}>
                  {code.label}
                </AppText>
              </Pressable>
            );
          })}
          <Pressable
            testID="brush-clear"
            accessibilityRole="button"
            accessibilityState={{ selected: brush === null }}
            accessibilityLabel={t.roster.eraserA11y}
            onPress={() => toggleBrush(null)}
            style={[styles.brush, { backgroundColor: c.surfaceAlt, borderColor: brush === null ? c.ink : 'transparent', flexDirection: 'row', gap: 4, paddingHorizontal: 12 }]}
          >
            <Icon name="eraser" size={18} color={c.inkSoft} />
            <AppText variant="label" tone="soft">
              {t.roster.eraser}
            </AppText>
          </Pressable>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

function Pill({ text, testID }: { text: string; testID?: string }) {
  const c = useTheme();
  return (
    <View style={[styles.pill, { backgroundColor: c.surface, borderColor: c.line }]}>
      <AppText testID={testID} variant="label" maxFontSizeMultiplier={1.5}>
        {text}
      </AppText>
    </View>
  );
}

function Action({ icon, label, onPress, testID }: { icon: 'repeat' | 'upload' | 'download'; label: string; onPress: () => void; testID: string }) {
  const c = useTheme();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.action, { backgroundColor: pressed ? c.primaryWash : c.surface, borderColor: c.line }]}
    >
      <Icon name={icon} size={20} color={c.primary} />
      <AppText variant="label" tone="primary" maxFontSizeMultiplier={1.4}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: space.lg, paddingTop: space.sm, paddingBottom: space.xxl, gap: space.md },
  header: { flexDirection: 'row', alignItems: 'center' },
  summary: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  pill: { borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: space.md, minHeight: 32, justifyContent: 'center' },
  actions: { flexDirection: 'row', gap: space.sm },
  action: { flex: 1, minHeight: 52, borderRadius: radius.md, borderWidth: 1, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6 },
  paintBar: { borderTopWidth: StyleSheet.hairlineWidth, paddingHorizontal: space.lg, paddingTop: space.md, paddingBottom: space.md, gap: space.sm },
  brush: { minWidth: 52, height: 48, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', borderWidth: 2 },
});
