import { type ReactNode } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import type { ShiftCode } from '@/domain/types';

import { Icon, type IconName } from './Icon';
import { fonts, MIN_TOUCH, radius, space } from './theme';
import { useTheme } from './ThemeProvider';

// ---------------------------------------------------------------------------
// Text
// ---------------------------------------------------------------------------

type Variant = 'display' | 'title' | 'heading' | 'body' | 'bodyStrong' | 'label' | 'caption';

const variants: Record<Variant, { fontFamily: string; fontSize: number; lineHeight: number; letterSpacing?: number }> = {
  display: { fontFamily: fonts.display, fontSize: 30, lineHeight: 36, letterSpacing: -0.4 },
  title: { fontFamily: fonts.display, fontSize: 24, lineHeight: 30, letterSpacing: -0.3 },
  heading: { fontFamily: fonts.heading, fontSize: 18, lineHeight: 24 },
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24 },
  bodyStrong: { fontFamily: fonts.bodyStrong, fontSize: 16, lineHeight: 24 },
  label: { fontFamily: fonts.bodyStrong, fontSize: 14, lineHeight: 20 },
  caption: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18 },
};

export interface AppTextProps extends TextProps {
  variant?: Variant;
  tone?: 'ink' | 'soft' | 'muted' | 'primary' | 'danger' | 'onPrimary';
  color?: string;
  center?: boolean;
}

export function AppText({ variant = 'body', tone = 'ink', color, center, style, maxFontSizeMultiplier = 2, ...rest }: AppTextProps) {
  const c = useTheme();
  const toneColor = { ink: c.ink, soft: c.inkSoft, muted: c.muted, primary: c.primary, danger: c.danger, onPrimary: c.onPrimary }[tone];
  return (
    <Text
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      style={[variants[variant], { color: color ?? toneColor }, center && { textAlign: 'center' }, style]}
      {...rest}
    />
  );
}

// ---------------------------------------------------------------------------
// Layout
// ---------------------------------------------------------------------------

export function Screen({
  children,
  scroll = true,
  edges = ['top'],
  testID,
  footer,
}: {
  children: ReactNode;
  scroll?: boolean;
  edges?: Edge[];
  testID?: string;
  footer?: ReactNode;
}) {
  const c = useTheme();
  return (
    <SafeAreaView edges={edges} style={{ flex: 1, backgroundColor: c.ground }} testID={testID}>
      {/* Keeps the bottom button above the keyboard on iOS; Android resizes the window itself. */}
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {scroll ? (
          <ScrollView contentContainerStyle={styles.screenContent} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
            {children}
          </ScrollView>
        ) : (
          <View style={[styles.screenContent, { flex: 1 }]}>{children}</View>
        )}
        {footer ? <View style={[styles.footer, { borderTopColor: c.line, backgroundColor: c.ground }]}>{footer}</View> : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function Card({ children, style, testID }: { children: ReactNode; style?: StyleProp<ViewStyle>; testID?: string }) {
  const c = useTheme();
  return (
    <View testID={testID} style={[styles.card, { backgroundColor: c.surface, borderColor: c.line }, style]}>
      {children}
    </View>
  );
}

export function SectionTitle({ children }: { children: string }) {
  return (
    <AppText variant="label" tone="muted" accessibilityRole="header" style={{ textTransform: 'uppercase', letterSpacing: 0.6, marginTop: space.sm }}>
      {children}
    </AppText>
  );
}

// ---------------------------------------------------------------------------
// Buttons
// ---------------------------------------------------------------------------

export interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  icon?: IconName;
  disabled?: boolean;
  loading?: boolean;
  testID?: string;
  accessibilityHint?: string;
  compact?: boolean;
}

export function Button({ title, onPress, variant = 'primary', icon, disabled, loading, testID, accessibilityHint, compact }: ButtonProps) {
  const c = useTheme();
  const look = {
    primary: { bg: c.primary, pressed: c.primaryPressed, fg: c.onPrimary, border: c.primary },
    secondary: { bg: c.surface, pressed: c.primaryWash, fg: c.primary, border: c.primary },
    ghost: { bg: 'transparent', pressed: c.primaryWash, fg: c.primary, border: 'transparent' },
    danger: { bg: c.danger, pressed: c.danger, fg: c.onDanger, border: c.danger },
  }[variant];
  const isDisabled = disabled || loading;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!isDisabled, busy: !!loading }}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        compact && styles.buttonCompact,
        { backgroundColor: pressed ? look.pressed : look.bg, borderColor: look.border, opacity: isDisabled ? 0.45 : 1 },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={look.fg} />
      ) : (
        <>
          {icon ? <Icon name={icon} size={20} color={look.fg} /> : null}
          <AppText variant="bodyStrong" color={look.fg} maxFontSizeMultiplier={1.6} numberOfLines={2} center>
            {title}
          </AppText>
        </>
      )}
    </Pressable>
  );
}

export function IconButton({ icon, label, onPress, testID, size = 22 }: { icon: IconName; label: string; onPress: () => void; testID?: string; size?: number }) {
  const c = useTheme();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [styles.iconButton, { backgroundColor: pressed ? c.primaryWash : 'transparent' }]}
    >
      <Icon name={icon} size={size} color={c.ink} />
    </Pressable>
  );
}

// ---------------------------------------------------------------------------
// Shift chip: letter + colour, never colour alone
// ---------------------------------------------------------------------------

export function ShiftChip({ code, size = 'md', testID }: { code: Pick<ShiftCode, 'label' | 'color'>; size?: 'sm' | 'md' | 'lg'; testID?: string }) {
  const c = useTheme();
  const tone = c.shift[code.color];
  const dims = { sm: { minWidth: 30, height: 22, font: 12 }, md: { minWidth: 36, height: 28, font: 14 }, lg: { minWidth: 48, height: 40, font: 18 } }[size];
  return (
    <View testID={testID} style={[styles.chip, { backgroundColor: tone.bg, minWidth: dims.minWidth, height: dims.height }]}>
      <Text maxFontSizeMultiplier={1.2} style={{ fontFamily: fonts.display, fontSize: dims.font, color: tone.fg }}>
        {code.label}
      </Text>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Rows and inputs
// ---------------------------------------------------------------------------

export function ListRow({
  title,
  value,
  onPress,
  icon,
  destructive,
  testID,
  accessibilityHint,
  last,
}: {
  title: string;
  value?: string;
  onPress?: () => void;
  icon?: IconName;
  destructive?: boolean;
  testID?: string;
  accessibilityHint?: string;
  last?: boolean;
}) {
  const c = useTheme();
  const color = destructive ? c.danger : c.ink;
  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={value ? `${title}, ${value}` : title}
      accessibilityHint={accessibilityHint}
      style={({ pressed }) => [styles.row, !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.line }, pressed && { opacity: 0.6 }]}
    >
      {icon ? <Icon name={icon} size={20} color={destructive ? c.danger : c.primary} /> : null}
      <AppText variant="body" color={color} style={{ flex: 1 }}>
        {title}
      </AppText>
      {value ? (
        <AppText variant="body" tone="muted" numberOfLines={1} style={{ maxWidth: '50%' }}>
          {value}
        </AppText>
      ) : null}
      {onPress && !destructive ? <Icon name="chevronRight" size={18} color={c.muted} /> : null}
    </Pressable>
  );
}

export function SwitchRow({ title, value, onChange, testID, last }: { title: string; value: boolean; onChange: (v: boolean) => void; testID?: string; last?: boolean }) {
  const c = useTheme();
  return (
    <View style={[styles.row, !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.line }]}>
      <AppText variant="body" style={{ flex: 1 }}>
        {title}
      </AppText>
      <Switch
        testID={testID}
        accessibilityLabel={title}
        value={value}
        onValueChange={onChange}
        trackColor={{ true: c.primary, false: c.line }}
        thumbColor="#FFFFFF"
        ios_backgroundColor={c.line}
      />
    </View>
  );
}

export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  label,
  testID,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
  testID?: string;
}) {
  const c = useTheme();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} testID={testID} style={[styles.segmented, { backgroundColor: c.surfaceAlt }]}>
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={String(o.value)}
            testID={testID ? `${testID}-${o.value}` : undefined}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            accessibilityLabel={o.label}
            onPress={() => onChange(o.value)}
            style={[styles.segment, selected && { backgroundColor: c.surface, borderColor: c.line, borderWidth: StyleSheet.hairlineWidth }]}
          >
            <AppText variant="label" tone={selected ? 'ink' : 'muted'} maxFontSizeMultiplier={1.5} center>
              {o.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

export function TextField({
  label,
  hint,
  error,
  ...props
}: TextInputProps & { label: string; hint?: string; error?: string | null }) {
  const c = useTheme();
  return (
    <View style={{ gap: space.xs }}>
      <AppText variant="label">{label}</AppText>
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={hint}
        placeholderTextColor={c.muted}
        maxFontSizeMultiplier={1.8}
        style={[
          styles.input,
          { color: c.ink, backgroundColor: c.surface, borderColor: error ? c.danger : c.line, fontFamily: fonts.body },
        ]}
        {...props}
      />
      {error ? (
        <AppText variant="caption" tone="danger" accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : hint ? (
        <AppText variant="caption" tone="muted">
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screenContent: { paddingHorizontal: space.xl, paddingTop: space.lg, paddingBottom: space.xxl * 2, gap: space.lg },
  footer: { paddingHorizontal: space.xl, paddingVertical: space.md, borderTopWidth: StyleSheet.hairlineWidth, gap: space.sm },
  card: { borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, padding: space.lg, gap: space.md },
  button: {
    minHeight: 54,
    borderRadius: radius.md,
    borderWidth: 1.5,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
  },
  buttonCompact: { minHeight: MIN_TOUCH, paddingVertical: space.sm },
  iconButton: { width: MIN_TOUCH, height: MIN_TOUCH, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  chip: { borderRadius: 8, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  row: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm },
  segmented: { flexDirection: 'row', borderRadius: radius.md, padding: 4, gap: 4 },
  segment: { flex: 1, minHeight: 44, borderRadius: 11, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.sm },
  input: { minHeight: 52, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: space.lg, fontSize: 16 },
});
