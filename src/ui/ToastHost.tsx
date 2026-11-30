import { useEffect } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { t } from '@/i18n/en';
import { useApp } from '@/state/StoreProvider';

import { AppText } from './primitives';
import { radius, space } from './theme';
import { useTheme } from './ThemeProvider';

const VISIBLE_MS = 6000;
/** Height of the Roster screen's paint bar (hint + brushes + padding). */
export const PAINT_BAR_HEIGHT = 112;

/** One toast at a time, above the tab bar, announced to screen readers. Undo lives here. */
export function ToastHost({ bottomOffset = 64 }: { bottomOffset?: number }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const toast = useApp((s) => s.toast);
  const dismiss = useApp((s) => s.dismissToast);
  const undo = useApp((s) => s.undo);

  useEffect(() => {
    if (!toast) return;
    AccessibilityInfo.announceForAccessibility(toast.canUndo ? `${toast.message}. ${t.common.undo} available.` : toast.message);
    const id = setTimeout(dismiss, VISIBLE_MS);
    return () => clearTimeout(id);
  }, [toast, dismiss]);

  if (!toast) return null;
  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom: insets.bottom + bottomOffset }]}>
      <View
        testID="toast"
        accessibilityLiveRegion="polite"
        style={[styles.toast, { backgroundColor: toast.tone === 'error' ? c.danger : c.toast }]}
      >
        <AppText testID="toast-message" variant="bodyStrong" color={toast.tone === 'error' ? c.onDanger : c.onToast} style={{ flex: 1 }}>
          {toast.message}
        </AppText>
        {toast.canUndo ? (
          <Pressable testID="toast-undo" accessibilityRole="button" accessibilityLabel={t.common.undo} onPress={undo} hitSlop={12} style={styles.action}>
            <AppText variant="bodyStrong" color={c.scheme === 'light' ? '#9FE0D8' : c.primaryPressed}>
              {t.common.undo}
            </AppText>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: space.lg, right: space.lg },
  toast: {
    minHeight: 56,
    borderRadius: radius.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
  },
  action: { minHeight: 44, minWidth: 64, alignItems: 'center', justifyContent: 'center' },
});
