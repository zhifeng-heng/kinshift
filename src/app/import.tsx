import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { importCSV, type ImportResult } from '@/domain/exchange';
import { activeCodes } from '@/domain/shiftCodes';
import { t } from '@/i18n/en';
import { useApp } from '@/state/StoreProvider';
import { AppText, Button, Card, Screen, ShiftChip } from '@/ui/primitives';
import { radius, space } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';
import { goBack } from '@/ui/nav';

/** Largest file we read: a year of shifts is ~15 KB, so 1 MB is generous and keeps memory safe. */
const MAX_BYTES = 1_000_000;

export default function ImportScreen() {
  const c = useTheme();
  const allCodes = useApp((s) => s.codes);
  const importRows = useApp((s) => s.importRows);
  const codes = useMemo(() => activeCodes(allCodes), [allCodes]);

  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mapping, setMapping] = useState<Record<string, string | null>>({});
  const [busy, setBusy] = useState(false);

  const choose = async () => {
    setError(null);
    try {
      const picked = await DocumentPicker.getDocumentAsync({
        type: ['text/csv', 'text/comma-separated-values', 'text/plain', 'application/vnd.ms-excel', '*/*'],
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (picked.canceled || !picked.assets[0]) return;
      const asset = picked.assets[0];
      if (asset.size && asset.size > MAX_BYTES) {
        setError(t.importer.readFailed);
        return;
      }
      const text = await new File(asset.uri).text();
      const parsed = importCSV(text, allCodes);
      if (parsed.rows.length === 0) {
        setError(t.importer.nothingFound);
        setResult(null);
        return;
      }
      setResult(parsed);
      setMapping(Object.fromEntries(parsed.unknownLabels.map((l) => [l, null])));
    } catch {
      setError(t.importer.readFailed);
    }
  };

  const usable = result ? result.rows.filter((r) => !(r.label in mapping) || mapping[r.label]) : [];
  const days = new Set(usable.map((r) => r.date)).size;

  const apply = async () => {
    if (!result) return;
    setBusy(true);
    await importRows(result.rows, mapping);
    setBusy(false);
    goBack('/roster');
  };

  return (
    <Screen
      testID="screen-import"
      edges={['bottom']}
      footer={
        result ? (
          <Button title={t.importer.apply(days)} onPress={apply} disabled={days === 0} loading={busy} testID="import-apply" />
        ) : (
          <Button title={t.importer.choose} icon="upload" onPress={choose} testID="import-choose" />
        )
      }
    >
      <AppText variant="body" tone="muted">
        {t.importer.body}
      </AppText>
      <Card>
        <AppText variant="label" tone="muted">
          Example
        </AppText>
        <AppText variant="body" style={{ fontFamily: 'Courier' }} selectable>
          {t.importer.example}
        </AppText>
      </Card>

      {error ? (
        <Card testID="import-error">
          <AppText variant="bodyStrong" tone="danger">
            {error}
          </AppText>
        </Card>
      ) : null}

      {result ? (
        <>
          <AppText variant="heading" testID="import-found">
            {t.importer.found(result.rows.length)}
          </AppText>
          {result.badLines.length ? (
            <AppText variant="body" tone="muted">
              {t.importer.badLines(result.badLines.length)}
            </AppText>
          ) : null}
          {result.unknownLabels.length ? (
            <View style={{ gap: space.md }}>
              <AppText variant="body">{t.importer.unknown}</AppText>
              {result.unknownLabels.map((label) => (
                <Card key={label} testID={`map-${label}`}>
                  <AppText variant="bodyStrong">{`“${label}”`}</AppText>
                  <View style={styles.choices}>
                    {codes.map((code) => {
                      const selected = mapping[label] === code.id;
                      return (
                        <Pressable
                          key={code.id}
                          testID={`map-${label}-${code.label}`}
                          accessibilityRole="radio"
                          accessibilityState={{ selected }}
                          accessibilityLabel={`Treat ${label} as ${code.name}`}
                          onPress={() => setMapping({ ...mapping, [label]: code.id })}
                          style={[styles.choice, { borderColor: selected ? c.primary : c.line, borderWidth: selected ? 2 : 1 }]}
                        >
                          <ShiftChip code={code} size="sm" />
                        </Pressable>
                      );
                    })}
                    <Pressable
                      testID={`map-${label}-skip`}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: mapping[label] === null }}
                      accessibilityLabel={`Skip ${label}`}
                      onPress={() => setMapping({ ...mapping, [label]: null })}
                      style={[styles.choice, { borderColor: mapping[label] === null ? c.primary : c.line, borderWidth: mapping[label] === null ? 2 : 1 }]}
                    >
                      <AppText variant="label" tone="muted">
                        {t.importer.skipCode}
                      </AppText>
                    </Pressable>
                  </View>
                </Card>
              ))}
            </View>
          ) : null}
          <Button title={t.importer.choose} variant="ghost" onPress={choose} compact testID="import-choose-again" />
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  choice: { minWidth: 52, minHeight: 44, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
});
