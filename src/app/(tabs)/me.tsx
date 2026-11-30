import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, View } from 'react-native';

import { t } from '@/i18n/en';
import { useApp } from '@/state/StoreProvider';
import { Icon } from '@/ui/Icon';
import { MinutesStepper } from '@/ui/pickers';
import { AppText, Card, ListRow, Screen, SectionTitle, Segmented, SwitchRow, TextField } from '@/ui/primitives';
import { space } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

export default function MeScreen() {
  const c = useTheme();
  const settings = useApp((s) => s.settings);
  const updateSettings = useApp((s) => s.updateSettings);
  const eraseEverything = useApp((s) => s.eraseEverything);
  const [name, setName] = useState(settings.displayName);

  const confirmErase = () =>
    Alert.alert(t.me.eraseTitle, t.me.eraseBody, [
      { text: t.common.cancel, style: 'cancel' },
      {
        text: t.me.eraseConfirm,
        style: 'destructive',
        onPress: async () => {
          await eraseEverything();
          router.replace('/onboarding');
        },
      },
    ]);

  return (
    <Screen testID="screen-me">
      <AppText variant="title" accessibilityRole="header">
        {t.me.title}
      </AppText>

      <TextField
        testID="me-name"
        label={t.me.yourName}
        value={name}
        onChangeText={setName}
        onEndEditing={() => updateSettings({ displayName: name.trim().slice(0, 40) })}
        placeholder={t.onboarding.namePlaceholder}
        autoCapitalize="words"
        maxLength={40}
      />

      <SectionTitle>Roster</SectionTitle>
      <Card>
        <ListRow title={t.me.shiftCodes} icon="pencil" onPress={() => router.push('/codes')} testID="me-codes" />
        <View style={{ gap: space.sm, paddingVertical: space.sm }}>
          <AppText variant="body">{t.me.weekStarts}</AppText>
          <Segmented
            label={t.me.weekStarts}
            testID="me-week"
            value={settings.weekStartsOn}
            onChange={(v) => updateSettings({ weekStartsOn: v })}
            options={[
              { value: 1, label: t.me.monday },
              { value: 0, label: t.me.sunday },
            ]}
          />
        </View>
        <MinutesStepper
          label={t.me.travel}
          testID="me-travel"
          value={settings.travelMinutes}
          step={5}
          max={180}
          onChange={(v) => updateSettings({ travelMinutes: v })}
        />
      </Card>

      <SectionTitle>{t.me.appearance}</SectionTitle>
      <Card>
        <Segmented
          label={t.me.appearance}
          testID="me-theme"
          value={settings.theme}
          onChange={(v) => updateSettings({ theme: v })}
          options={[
            { value: 'system', label: t.me.system },
            { value: 'light', label: t.me.light },
            { value: 'dark', label: t.me.dark },
          ]}
        />
        <SwitchRow title={t.me.haptics} value={settings.haptics} onChange={(v) => updateSettings({ haptics: v })} testID="me-haptics" last />
      </Card>

      <SectionTitle>{t.me.data}</SectionTitle>
      <Card>
        <ListRow title={t.me.exportRoster} icon="download" onPress={() => router.push('/export')} testID="me-export" />
        <ListRow title={t.me.importRoster} icon="upload" onPress={() => router.push('/import')} testID="me-import" />
        <ListRow title={t.me.eraseAll} icon="trash" destructive onPress={confirmErase} testID="me-erase" last />
      </Card>

      <Card>
        <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'center' }}>
          <Icon name="shield" size={22} color={c.primary} />
          <AppText variant="bodyStrong">{t.me.privacyTitle}</AppText>
        </View>
        <AppText variant="body" tone="muted">
          {t.me.privacyBody}
        </AppText>
      </Card>

      <View style={{ alignItems: 'center', gap: 2, paddingTop: space.sm }}>
        <AppText variant="caption" tone="muted">
          {t.me.about}
        </AppText>
        <AppText variant="caption" tone="muted">
          {t.me.version(Constants.expoConfig?.version ?? '0.1.0')}
        </AppText>
      </View>
    </Screen>
  );
}
