import { router } from 'expo-router';
import { useState } from 'react';

import { t } from '@/i18n/en';
import { useApp } from '@/state/StoreProvider';
import { OnboardingStep } from '@/ui/onboarding';
import { Button, TextField } from '@/ui/primitives';

export default function NameStep() {
  const saved = useApp((s) => s.settings.displayName);
  const updateSettings = useApp((s) => s.updateSettings);
  const [name, setName] = useState(saved);

  const next = async () => {
    await updateSettings({ displayName: name.trim().slice(0, 40) });
    router.push('/onboarding/codes');
  };

  return (
    <OnboardingStep
      testID="screen-onboarding-name"
      step={1}
      of={3}
      title={t.onboarding.nameTitle}
      body={t.onboarding.nameBody}
      footer={
        <>
          <Button title={t.common.continue} onPress={next} testID="name-continue" />
          <Button title={t.common.skip} variant="ghost" onPress={() => router.push('/onboarding/codes')} testID="name-skip" />
        </>
      }
    >
      <TextField
        testID="name-input"
        label={t.me.yourName}
        placeholder={t.onboarding.namePlaceholder}
        value={name}
        onChangeText={setName}
        autoCapitalize="words"
        autoComplete="given-name"
        textContentType="givenName"
        returnKeyType="next"
        maxLength={40}
        onSubmitEditing={next}
      />
    </OnboardingStep>
  );
}
