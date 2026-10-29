import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { WelcomeScreen } from '../WelcomeScreen';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() },
}));

jest.mock('@/i18n/useI18n', () => ({
  // `locale` is what MosaicWordmark picks its variant with; the mock stays
  // on the English mark.
  useI18n: () => ({ t: (key: string) => key, locale: 'en' }),
}));

/** The page boundary reads safe-area insets through MosaicScreen */
function renderInApp(ui: ReactNode) {
  return render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 47, left: 0, right: 0, bottom: 34 },
      }}
    >
      {ui}
    </SafeAreaProvider>,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe('WelcomeScreen', () => {
  it('shows the brand wordmark with the enter arrow underneath', async () => {
    await renderInApp(<WelcomeScreen />);

    // The lockup renders as an image mark, so the brand name arrives as the
    // accessibility label rather than as a text node (the mark and its
    // wrapper both carry the label).
    expect(screen.getAllByLabelText('Mosaic').length).toBeGreaterThan(0);
    // `t` is stubbed to echo the key, so the label doubles as the i18n check
    expect(screen.getByLabelText('welcome.enter')).toBeTruthy();
  });

  it('replaces itself with the home tab when the arrow is pressed', async () => {
    await renderInApp(<WelcomeScreen />);

    await fireEvent.press(screen.getByLabelText('welcome.enter'));

    // replace, not push: the welcome page must not stay in history behind Home
    expect(router.replace).toHaveBeenCalledTimes(1);
    expect(router.replace).toHaveBeenCalledWith('/(tabs)/home');
  });
});
