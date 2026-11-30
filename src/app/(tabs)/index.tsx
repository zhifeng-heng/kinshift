import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { addDays, endOfMonth, formatDuration, formatHours, startOfMonth, toISODate, weekday } from '@/domain/dates';
import { nextShift, primaryCode, summarize } from '@/domain/roster';
import { t } from '@/i18n/en';
import { useApp } from '@/state/StoreProvider';
import { clockTime, longDate, shortDate, weekdayShort, dayOfMonth } from '@/ui/format';
import { Icon } from '@/ui/Icon';
import { AppText, Button, Card, Screen, ShiftChip } from '@/ui/primitives';
import { radius, space } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

/** Re-render every minute so countdowns stay honest without draining the battery. */
function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

export default function TodayScreen() {
  const c = useTheme();
  const now = useNow();
  const today = toISODate(now);
  const roster = useApp((s) => s.roster);
  const codes = useApp((s) => s.codes);
  const name = useApp((s) => s.settings.displayName);
  const travel = useApp((s) => s.settings.travelMinutes);

  const hasRoster = Object.keys(roster).length > 0;
  const next = useMemo(() => nextShift(roster, codes, now), [roster, codes, now]);
  const todayCode = primaryCode(roster, codes, today);
  const month = useMemo(() => summarize(roster, codes, startOfMonth(today), endOfMonth(today)), [roster, codes, today]);
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i));

  return (
    <Screen testID="screen-today">
      <View style={{ gap: 2 }}>
        <AppText variant="label" tone="muted">
          {longDate(today)}
        </AppText>
        <AppText variant="title" accessibilityRole="header" testID="greeting">
          {t.today.greeting(now.getHours(), name)}
        </AppText>
      </View>

      {!hasRoster ? (
        <Card testID="today-empty">
          <View style={[styles.emptyIcon, { backgroundColor: c.primaryWash }]}>
            <Icon name="calendar" size={28} color={c.onPrimaryWash} />
          </View>
          <AppText variant="heading">{t.today.noShiftsTitle}</AppText>
          <AppText variant="body" tone="muted">
            {t.today.noShiftsBody}
          </AppText>
          <Button title={t.today.addRoster} onPress={() => router.push('/roster')} testID="today-add-roster" />
        </Card>
      ) : (
        <>
          {next ? (
            <NextShiftCard
              label={next.code.label}
              name={next.code.name}
              start={next.start}
              end={next.end}
              date={next.date}
              inProgress={next.inProgress}
              now={now}
              travel={travel}
              today={today}
            />
          ) : (
            <Card testID="today-nothing-ahead">
              <AppText variant="body">{t.today.nothingAhead}</AppText>
            </Card>
          )}

          {todayCode && (todayCode.kind === 'off' || todayCode.kind === 'leave') ? (
            <View style={[styles.offBanner, { backgroundColor: c.shift.off.bg }]} testID="today-off">
              <AppText variant="bodyStrong" color={c.shift.off.fg}>
                {t.today.offToday}
              </AppText>
            </View>
          ) : null}

          <View style={{ gap: space.sm }}>
            <View style={styles.sectionHead}>
              <AppText variant="heading">{t.today.thisWeek}</AppText>
              <Pressable accessibilityRole="link" onPress={() => router.push('/roster')} hitSlop={12} testID="today-full-roster">
                <AppText variant="label" tone="primary">
                  {t.today.fullRoster}
                </AppText>
              </Pressable>
            </View>
            <View style={styles.week} testID="week-strip">
              {week.map((d) => {
                const code = primaryCode(roster, codes, d);
                return (
                  <Pressable
                    key={d}
                    testID={`week-${d}`}
                    accessibilityRole="button"
                    accessibilityLabel={`${longDate(d)}, ${code ? code.name : t.roster.nothing}`}
                    onPress={() => router.push({ pathname: '/day/[date]', params: { date: d } })}
                    style={[styles.weekDay, { backgroundColor: c.surface, borderColor: d === today ? c.primary : c.line, borderWidth: d === today ? 2 : StyleSheet.hairlineWidth }]}
                  >
                    <AppText variant="caption" tone="muted" maxFontSizeMultiplier={1.2}>
                      {weekdayShort(weekday(d))}
                    </AppText>
                    <AppText variant="bodyStrong" maxFontSizeMultiplier={1.2}>
                      {String(dayOfMonth(d))}
                    </AppText>
                    {code ? <ShiftChip code={code} size="sm" /> : <View style={{ height: 22 }} />}
                  </Pressable>
                );
              })}
            </View>
          </View>

          <Card testID="month-summary">
            <AppText variant="heading">{t.today.thisMonth}</AppText>
            <View style={styles.stats}>
              <Stat value={formatHours(month.paidMinutes)} label="hours" />
              <Stat value={String(month.shifts)} label="shifts" />
              <Stat value={String(month.nights)} label="nights" />
              <Stat value={String(month.offDays)} label="days off" />
            </View>
          </Card>
        </>
      )}
    </Screen>
  );
}

function NextShiftCard({
  label,
  name,
  start,
  end,
  date,
  inProgress,
  now,
  travel,
  today,
}: {
  label: string;
  name: string;
  start: Date;
  end: Date;
  date: string;
  inProgress: boolean;
  now: Date;
  travel: number;
  today: string;
}) {
  const c = useTheme();
  const minutesTo = Math.round(((inProgress ? end : start).getTime() - now.getTime()) / 60_000);
  const leaveBy = new Date(start.getTime() - travel * 60_000);
  const when = date === today ? 'Today' : date === addDays(today, 1) ? 'Tomorrow' : shortDate(date);
  const heading = inProgress ? t.today.onShiftNow : `${t.today.nextShift} · ${when}`;
  const countdown = inProgress ? t.today.endsIn(formatDuration(minutesTo)) : t.today.startsIn(formatDuration(minutesTo));
  return (
    <View
      testID="next-shift"
      accessible
      accessibilityLabel={`${heading}. ${name}, ${clockTime(start)} to ${clockTime(end)}, ${countdown}.${!inProgress ? ` ${t.today.leaveBy(clockTime(leaveBy))}.` : ''}`}
      style={[styles.hero, { backgroundColor: c.hero }]}
    >
      <AppText variant="label" color={c.onHeroSoft} style={{ textTransform: 'uppercase', letterSpacing: 0.6 }}>
        {heading}
      </AppText>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <View style={[styles.heroChip, { backgroundColor: c.heroChip }]}>
          <AppText variant="heading" color={c.onHero}>
            {label}
          </AppText>
        </View>
        <AppText variant="title" color={c.onHero} style={{ flex: 1 }} testID="next-shift-time">
          {`${name} · ${clockTime(start)}–${clockTime(end)}`}
        </AppText>
      </View>
      <AppText variant="bodyStrong" color={c.onHeroSoft} testID="next-shift-countdown">
        {countdown}
      </AppText>
      {!inProgress ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <Icon name="clock" size={18} color={c.onHeroSoft} />
          <AppText variant="body" color={c.onHeroSoft}>
            {t.today.leaveBy(clockTime(leaveBy))}
          </AppText>
        </View>
      ) : null}
    </View>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={{ flex: 1, gap: 2 }} accessible accessibilityLabel={`${value} ${label}`}>
      <AppText variant="title" maxFontSizeMultiplier={1.4}>
        {value}
      </AppText>
      <AppText variant="caption" tone="muted">
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  emptyIcon: { width: 52, height: 52, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  hero: { borderRadius: radius.lg, padding: space.xl, gap: space.md },
  heroChip: { minWidth: 44, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  offBanner: { borderRadius: radius.md, padding: space.lg },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  week: { flexDirection: 'row', gap: 6 },
  weekDay: { flex: 1, borderRadius: 14, paddingVertical: space.sm, alignItems: 'center', gap: 4, minHeight: 88 },
  stats: { flexDirection: 'row', gap: space.md },
});
