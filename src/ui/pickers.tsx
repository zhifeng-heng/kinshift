import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { formatHHMM, localDateTime, toISODate, type ISODate } from '@/domain/dates';

import { Icon } from './Icon';
import { longDate } from './format';
import { AppText } from './primitives';
import { radius, space } from './theme';
import { useTheme } from './ThemeProvider';

/**
 * Time and date fields that open the platform's own picker, so nobody has to type
 * "07:00" by hand. iOS shows the compact inline picker; Android opens its dialog.
 */

function FieldShell({ label, value, onPress, testID, icon }: { label: string; value: string; onPress: () => void; testID?: string; icon: 'clock' | 'calendar' }) {
  const c = useTheme();
  return (
    <View style={{ gap: space.xs, flex: 1 }}>
      <AppText variant="label">{label}</AppText>
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${value}`}
        accessibilityHint="Opens a picker"
        onPress={onPress}
        style={({ pressed }) => [styles.field, { borderColor: c.line, backgroundColor: pressed ? c.primaryWash : c.surface }]}
      >
        <AppText variant="bodyStrong" style={{ flex: 1 }}>
          {value}
        </AppText>
        <Icon name={icon} size={20} color={c.primary} />
      </Pressable>
    </View>
  );
}

export function TimeField({ label, value, onChange, testID }: { label: string; value: string; onChange: (hhmm: string) => void; testID?: string }) {
  const c = useTheme();
  const asDate = localDateTime('2026-01-01', value);
  const commit = (d: Date) => onChange(formatHHMM(d.getHours() * 60 + d.getMinutes()));

  if (Platform.OS === 'ios') {
    return (
      <View style={{ gap: space.xs, flex: 1 }}>
        <AppText variant="label">{label}</AppText>
        <View style={[styles.field, { borderColor: c.line, backgroundColor: c.surface }]}>
          <DateTimePicker
            testID={testID}
            accessibilityLabel={label}
            value={asDate}
            mode="time"
            display="compact"
            locale="en_GB"
            themeVariant={c.scheme}
            accentColor={c.primary}
            onValueChange={(_e, d) => commit(d)}
          />
        </View>
      </View>
    );
  }
  return (
    <FieldShell
      label={label}
      value={value}
      icon="clock"
      testID={testID}
      onPress={() =>
        DateTimePickerAndroid.open({ value: asDate, mode: 'time', is24Hour: true, onValueChange: (_e, d) => commit(d) })
      }
    />
  );
}

export function DateField({ label, value, onChange, minimum, testID }: { label: string; value: ISODate; onChange: (iso: ISODate) => void; minimum?: ISODate; testID?: string }) {
  const c = useTheme();
  const asDate = localDateTime(value, '12:00');
  const min = minimum ? localDateTime(minimum, '00:00') : undefined;

  if (Platform.OS === 'ios') {
    return (
      <View style={{ gap: space.xs, flex: 1 }}>
        <AppText variant="label">{label}</AppText>
        <View style={[styles.field, { borderColor: c.line, backgroundColor: c.surface }]}>
          <DateTimePicker
            testID={testID}
            accessibilityLabel={label}
            value={asDate}
            mode="date"
            display="compact"
            minimumDate={min}
            themeVariant={c.scheme}
            accentColor={c.primary}
            onValueChange={(_e, d) => onChange(toISODate(d))}
          />
        </View>
      </View>
    );
  }
  return (
    <FieldShell
      label={label}
      value={longDate(value)}
      icon="calendar"
      testID={testID}
      onPress={() =>
        DateTimePickerAndroid.open({ value: asDate, mode: 'date', minimumDate: min, onValueChange: (_e, d) => onChange(toISODate(d)) })
      }
    />
  );
}

/** Minutes stepper with big +/- buttons (breaks, travel time). */
export function MinutesStepper({ label, value, onChange, step = 5, min = 0, max = 240, testID }: { label: string; value: number; onChange: (v: number) => void; step?: number; min?: number; max?: number; testID?: string }) {
  const c = useTheme();
  const btn = (delta: number, text: string, a11y: string) => (
    <Pressable
      testID={testID ? `${testID}-${delta > 0 ? 'more' : 'less'}` : undefined}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      onPress={() => onChange(Math.min(max, Math.max(min, value + delta)))}
      style={({ pressed }) => [styles.stepBtn, { backgroundColor: pressed ? c.primaryWash : c.surfaceAlt }]}
    >
      <AppText variant="heading" tone="primary">
        {text}
      </AppText>
    </Pressable>
  );
  return (
    <View style={{ gap: space.xs }}>
      <AppText variant="label">{label}</AppText>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        accessibilityValue={{ text: `${value} minutes` }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => onChange(Math.min(max, Math.max(min, value + (e.nativeEvent.actionName === 'increment' ? step : -step))))}
        style={[styles.stepper, { borderColor: c.line, backgroundColor: c.surface }]}
      >
        {btn(-step, '−', `${step} minutes less`)}
        <AppText testID={testID} variant="heading" center style={{ flex: 1 }}>
          {`${value} min`}
        </AppText>
        {btn(step, '+', `${step} minutes more`)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { minHeight: 52, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: space.lg, flexDirection: 'row', alignItems: 'center', gap: space.sm },
  stepper: { minHeight: 56, borderWidth: 1, borderRadius: radius.md, padding: 4, flexDirection: 'row', alignItems: 'center' },
  stepBtn: { width: 56, height: 48, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
});
