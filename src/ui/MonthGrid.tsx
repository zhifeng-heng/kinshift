import { memo, useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { isSameMonth, monthGrid, weekdayOrder, type ISODate } from '@/domain/dates';
import { primaryCode } from '@/domain/roster';
import type { RosterMap, ShiftCode } from '@/domain/types';
import { t } from '@/i18n/en';

import { dayOfMonth, longDate, weekdayShort } from './format';
import { fonts } from './theme';
import { useTheme } from './ThemeProvider';

interface Props {
  month: ISODate;
  today: ISODate;
  weekStartsOn: 0 | 1;
  roster: RosterMap;
  codes: ShiftCode[];
  painting: boolean;
  paintName: string | null;
  onPressDay: (date: ISODate) => void;
}

/** The month calendar. Each cell shows the date and the day's main shift code (letter + colour). */
export function MonthGrid({ month, today, weekStartsOn, roster, codes, painting, paintName, onPressDay }: Props) {
  const c = useTheme();
  const days = useMemo(() => monthGrid(month, weekStartsOn), [month, weekStartsOn]);
  const order = useMemo(() => weekdayOrder(weekStartsOn), [weekStartsOn]);
  const byId = useMemo(() => new Map(codes.map((x) => [x.id, x])), [codes]);
  const rows = days.length / 7;

  return (
    <View testID="month-grid" style={{ gap: 6 }}>
      <View style={styles.row} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {order.map((d) => (
          <Text key={d} maxFontSizeMultiplier={1.3} style={[styles.weekday, { color: c.muted }]}>
            {weekdayShort(d)}
          </Text>
        ))}
      </View>
      {Array.from({ length: rows }, (_, r) => (
        <View key={r} style={styles.row}>
          {days.slice(r * 7, r * 7 + 7).map((date) => {
            const code = primaryCode(roster, byId, date);
            const count = roster[date]?.length ?? 0;
            return (
              <DayCell
                key={date}
                date={date}
                inMonth={isSameMonth(date, month)}
                isToday={date === today}
                label={code?.label ?? null}
                color={code?.color ?? null}
                name={code?.name ?? null}
                extra={count > 1 ? count - 1 : 0}
                painting={painting}
                paintName={paintName}
                onPress={onPressDay}
              />
            );
          })}
        </View>
      ))}
    </View>
  );
}

interface CellProps {
  date: ISODate;
  inMonth: boolean;
  isToday: boolean;
  label: string | null;
  color: ShiftCode['color'] | null;
  name: string | null;
  extra: number;
  painting: boolean;
  paintName: string | null;
  onPress: (date: ISODate) => void;
}

/** Memoised so painting one day re-renders one cell, not 42: smooth on low-end Android. */
const DayCell = memo(function DayCell({ date, inMonth, isToday, label, color, name, extra, painting, paintName, onPress }: CellProps) {
  const c = useTheme();
  const tone = color ? c.shift[color] : null;
  const what = name ? (extra > 0 ? `${name} and ${extra} more` : name) : t.roster.nothing;
  const hint = painting ? (paintName ? `Double tap to set to ${paintName}` : 'Double tap to clear') : 'Double tap to see or change this day';
  return (
    <Pressable
      testID={`day-${date}`}
      accessibilityRole="button"
      accessibilityLabel={t.roster.dayA11y(longDate(date), what) + (isToday ? `, ${t.roster.today}` : '')}
      accessibilityHint={hint}
      onPress={() => onPress(date)}
      style={({ pressed }) => [
        styles.cell,
        {
          backgroundColor: pressed ? c.primaryWash : c.surface,
          borderColor: isToday ? c.primary : c.line,
          borderWidth: isToday ? 2 : StyleSheet.hairlineWidth,
          opacity: inMonth ? 1 : 0.45,
        },
      ]}
    >
      <Text maxFontSizeMultiplier={1.3} style={[styles.date, { color: isToday ? c.primary : c.ink }]}>
        {dayOfMonth(date)}
      </Text>
      {tone && label ? (
        <View style={[styles.code, { backgroundColor: tone.bg }]}>
          <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={[styles.codeText, { color: tone.fg }]}>
            {label}
          </Text>
        </View>
      ) : (
        <View style={styles.code} />
      )}
      {extra > 0 ? <View style={[styles.extraDot, { backgroundColor: c.primary }]} /> : null}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 6 },
  weekday: { flex: 1, textAlign: 'center', fontFamily: fonts.bodyStrong, fontSize: 12 },
  cell: { flex: 1, minHeight: 60, borderRadius: 12, alignItems: 'center', justifyContent: 'space-between', paddingTop: 6, paddingBottom: 6 },
  date: { fontFamily: fonts.bodyStrong, fontSize: 13, fontVariant: ['tabular-nums'] },
  code: { minWidth: 30, height: 24, borderRadius: 7, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 },
  codeText: { fontFamily: fonts.display, fontSize: 12 },
  extraDot: { position: 'absolute', top: 6, right: 6, width: 6, height: 6, borderRadius: 3 },
});
