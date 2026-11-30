// Shared test setup. Native modules that do real I/O are mocked here so component tests
// run fast and deterministically; the real modules are exercised by the Maestro E2E flows.
jest.mock('expo-haptics', () => ({
  selectionAsync: jest.fn(() => Promise.resolve()),
  impactAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium' },
  NotificationFeedbackType: { Success: 'success', Warning: 'warning' },
}));

jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

jest.mock('expo-localization', () => ({
  getLocales: () => [{ languageTag: 'en-GB', languageCode: 'en', regionCode: 'GB' }],
  getCalendars: () => [{ timeZone: 'Asia/Singapore', uses24hourClock: true, firstWeekday: 2 }],
}));

// The native date/time picker has no JS renderer; a plain view keeps layout tests honest.
jest.mock('@react-native-community/datetimepicker', () => {
  const { View } = require('react-native');
  const Picker = (props: { testID?: string }) => <View testID={props.testID} />;
  return { __esModule: true, default: Picker, DateTimePickerAndroid: { open: jest.fn(), dismiss: jest.fn() } };
});
