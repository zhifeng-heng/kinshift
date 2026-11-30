import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { rosterToCSV, rosterToICS } from '@/domain/exchange';
import { t } from '@/i18n/en';
import { useApp } from '@/state/StoreProvider';
import { Icon } from '@/ui/Icon';
import { AppText } from '@/ui/primitives';
import { radius, space } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

/** Writes the roster to a temporary file and opens the system share sheet. Nothing is uploaded. */
export default function ExportSheet() {
  const c = useTheme();
  const roster = useApp((s) => s.roster);
  const codes = useApp((s) => s.codes);
  const [message, setMessage] = useState<string | null>(null);

  const share = async (kind: 'csv' | 'ics') => {
    setMessage(null);
    if (!(await Sharing.isAvailableAsync())) {
      setMessage(t.exporter.unavailable);
      return;
    }
    try {
      const name = kind === 'csv' ? 'kinshift-roster.csv' : 'kinshift-roster.ics';
      const file = new File(Paths.cache, name);
      if (file.exists) file.delete();
      file.create();
      await file.write(kind === 'csv' ? rosterToCSV(roster, codes) : rosterToICS(roster, codes, { includeOffDays: false }));
      await Sharing.shareAsync(file.uri, {
        mimeType: kind === 'csv' ? 'text/csv' : 'text/calendar',
        dialogTitle: t.me.exportRoster,
        UTI: kind === 'csv' ? 'public.comma-separated-values-text' : 'public.calendar-event',
      });
    } catch {
      setMessage(t.common.somethingWrong);
    }
  };

  const option = (kind: 'csv' | 'ics', title: string, body: string) => (
    <Pressable
      testID={`export-${kind}`}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={body}
      onPress={() => share(kind)}
      style={({ pressed }) => [styles.option, { backgroundColor: pressed ? c.primaryWash : c.surface, borderColor: c.line }]}
    >
      <Icon name={kind === 'csv' ? 'download' : 'calendar'} size={24} color={c.primary} />
      <View style={{ flex: 1 }}>
        <AppText variant="bodyStrong">{title}</AppText>
        <AppText variant="caption" tone="muted">
          {body}
        </AppText>
      </View>
    </Pressable>
  );

  return (
    <View style={[styles.wrap, { backgroundColor: c.ground }]} testID="screen-export">
      <AppText variant="title" accessibilityRole="header">
        {t.me.exportRoster}
      </AppText>
      {option('csv', t.exporter.csv, t.exporter.csvBody)}
      {option('ics', t.exporter.ics, t.exporter.icsBody)}
      {message ? (
        <AppText variant="body" tone="danger" accessibilityLiveRegion="polite">
          {message}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: space.xl, gap: space.md, paddingBottom: space.xxl * 2 },
  option: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg, borderRadius: radius.lg, borderWidth: 1, minHeight: 72 },
});
