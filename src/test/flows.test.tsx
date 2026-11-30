import { userEvent } from '@testing-library/react-native';
import { act, fireEvent, screen, waitFor } from 'expo-router/testing-library';
import { Alert } from 'react-native';

import { addDays, makeISODate, toISODate } from '@/domain/dates';
import { activeCodes } from '@/domain/shiftCodes';

import { makeStore, renderApp } from './renderApp';

const codeId = (store: Awaited<ReturnType<typeof makeStore>>['store'], label: string) =>
  activeCodes(store.getState().codes).find((c) => c.label === label)!.id;

describe('first launch', () => {
  it('sends a new user through onboarding to the empty Today screen', async () => {
    const { store } = await makeStore({ onboarded: false });
    const user = userEvent.setup();
    await renderApp(store);

    expect(await screen.findByTestId('screen-welcome')).toBeOnTheScreen();
    await user.press(screen.getByTestId('welcome-start'));

    await user.type(await screen.findByTestId('name-input'), 'Aisyah');
    await user.press(screen.getByTestId('name-continue'));

    await user.press(await screen.findByTestId('preset-ampm'));
    await user.press(screen.getByTestId('codes-continue'));

    await user.press(await screen.findByTestId('roster-later'));

    expect(await screen.findByTestId('today-empty')).toBeOnTheScreen();
    expect(screen.getByTestId('greeting')).toHaveTextContent(/Aisyah/);
    expect(store.getState().settings.onboardingDone).toBe(true);
    expect(activeCodes(store.getState().codes).map((c) => c.label)).toEqual(['AM', 'PM', 'ND', 'OFF', 'AL', 'T']);
  });

  it('"Tap days on a calendar" opens the roster already painting', async () => {
    const { store } = await makeStore({ onboarded: false });
    await store.getState().choosePreset('den');
    const user = userEvent.setup();
    await renderApp(store, '/onboarding/roster');
    await user.press(await screen.findByTestId('roster-paint'));
    expect(await screen.findByTestId('screen-roster')).toBeOnTheScreen();
    expect(screen.getByTestId('paint-hint')).toHaveTextContent(/Setting days to Day/);
  });
});

describe('roster', () => {
  it('paints days with a brush, then undoes them from the toast', async () => {
    const { store, repo } = await makeStore({ onboarded: true });
    const user = userEvent.setup();
    await renderApp(store, '/roster');
    const today = toISODate(new Date());
    const tomorrow = addDays(today, 1);
    // Paint today and tomorrow only if both are in this month's grid (always true for today).
    await user.press(await screen.findByTestId('brush-N'));
    await user.press(screen.getByTestId(`day-${today}`));
    if (screen.queryByTestId(`day-${tomorrow}`)) await user.press(screen.getByTestId(`day-${tomorrow}`));

    expect(store.getState().roster[today]?.[0]?.codeId).toBe(codeId(store, 'N'));
    expect(repo.entries.has(today)).toBe(true);
    expect(await screen.findByTestId('toast')).toHaveTextContent(/Changed \d days?/);

    await user.press(screen.getByTestId('toast-undo'));
    expect(store.getState().roster).toEqual({});
    expect(repo.entries.size).toBe(0);
  });

  it('opens the day sheet when not painting, and saves two shifts with a note', async () => {
    const { store } = await makeStore({ onboarded: true });
    const user = userEvent.setup();
    const date = makeISODate(new Date().getFullYear(), new Date().getMonth() + 1, 5);
    await renderApp(store, '/roster');
    await user.press(await screen.findByTestId(`day-${date}`));

    await user.press(await screen.findByTestId('pick-O'));
    await user.press(screen.getByTestId('day-add'));
    await user.press(screen.getByTestId('pick-T'));
    await user.type(screen.getByTestId('day-note'), 'BLS refresher');
    await user.press(screen.getByTestId('day-done'));

    await waitFor(() => expect(store.getState().roster[date]).toHaveLength(2));
    expect(store.getState().roster[date]![0]!.note).toBe('BLS refresher');
  });

  it('moves between months', async () => {
    const { store } = await makeStore({ onboarded: true });
    const user = userEvent.setup();
    await renderApp(store, '/roster');
    const title = (await screen.findByTestId('month-title')).props.children as string;
    await user.press(screen.getByTestId('month-next'));
    expect(screen.getByTestId('month-title')).not.toHaveTextContent(title);
    await user.press(screen.getByTestId('month-today'));
    expect(screen.getByTestId('month-title')).toHaveTextContent(title);
  });
});

describe('patterns', () => {
  it('builds a cycle and fills the range', async () => {
    const { store } = await makeStore({ onboarded: true });
    const user = userEvent.setup();
    await renderApp(store, '/pattern');
    for (const label of ['D', 'D', 'N', 'N', 'O', 'O']) {
      await user.press(await screen.findByTestId(`step-add-${label}`));
    }
    expect(screen.getByTestId('pattern-cycle')).toHaveTextContent(/6 days per cycle/);
    const apply = screen.getByTestId('pattern-apply');
    expect(apply).toHaveTextContent(/Fill \d+ days/);
    await user.press(apply);
    await waitFor(() => expect(Object.keys(store.getState().roster).length).toBeGreaterThan(30));
    const today = toISODate(new Date());
    expect(store.getState().roster[today]![0]!.codeId).toBe(codeId(store, 'D'));
  });

  it('cannot apply an empty cycle', async () => {
    const { store } = await makeStore({ onboarded: true });
    await renderApp(store, '/pattern');
    expect(await screen.findByTestId('pattern-apply')).toBeDisabled();
  });
});

describe('today', () => {
  it('shows the next shift with a countdown and leave-by time', async () => {
    const { store } = await makeStore({ onboarded: true });
    const tomorrow = addDays(toISODate(new Date()), 1);
    await store.getState().setDay(tomorrow, [{ codeId: codeId(store, 'N'), note: null }]);
    await renderApp(store, '/');
    expect(await screen.findByTestId('next-shift')).toBeOnTheScreen();
    expect(screen.getByTestId('next-shift-time')).toHaveTextContent('Night · 21:00–07:30');
    expect(screen.getByTestId('next-shift-countdown')).toHaveTextContent(/starts in/);
    expect(screen.getByTestId('next-shift')).toHaveTextContent(/Leave by 20:30/);
  });
});

describe('shift codes', () => {
  it('adds a new code and shows validation first', async () => {
    const { store } = await makeStore({ onboarded: true });
    const user = userEvent.setup();
    await renderApp(store, '/codes/new');
    await user.press(await screen.findByTestId('code-save'));
    expect(await screen.findByText('Add a code, like N or AM.')).toBeOnTheScreen();

    await user.type(screen.getByTestId('code-label'), 'n');
    await user.press(screen.getByTestId('code-save'));
    expect(await screen.findByText('You already have a shift with this code.')).toBeOnTheScreen();

    await user.clear(screen.getByTestId('code-label'));
    await user.type(screen.getByTestId('code-label'), 'tw');
    await user.type(screen.getByTestId('code-name'), 'Twilight');
    expect(screen.getByTestId('code-paid')).toHaveTextContent('Paid time: 7h 30m');
    await user.press(screen.getByTestId('code-save'));
    await waitFor(() => expect(activeCodes(store.getState().codes).map((c) => c.label)).toContain('TW'));
  });
});

describe('me', () => {
  it('deletes everything after confirmation and returns to onboarding', async () => {
    const { store, repo } = await makeStore({ onboarded: true });
    await store.getState().setDay(toISODate(new Date()), [{ codeId: codeId(store, 'D'), note: null }]);
    const alert = jest.spyOn(Alert, 'alert');
    const user = userEvent.setup();
    await renderApp(store, '/me');
    await user.press(await screen.findByTestId('me-erase'));
    const buttons = alert.mock.calls[0]![2]!;
    await act(async () => {
      await buttons.find((b) => b.style === 'destructive')!.onPress!();
    });
    expect(repo.codes.size).toBe(0);
    expect(await screen.findByTestId('screen-welcome')).toBeOnTheScreen();
  });

  it('changes the week start', async () => {
    const { store } = await makeStore({ onboarded: true });
    await renderApp(store, '/me');
    fireEvent.press(await screen.findByTestId('me-week-0'));
    expect(store.getState().settings.weekStartsOn).toBe(0);
  });
});
