import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { MosaicSplitView } from '@/components/mosaic';

import { SettingsScreen } from '../SettingsScreen';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() },
  // The page shell reads the route depth for its split back-button rule;
  // this suite always renders the menu itself (depth 1)
  useSegments: jest.fn(() => ['settings']),
}));

jest.mock('@/i18n/useI18n', () => ({
  useI18n: () => ({ t: (key: string) => key }),
}));

/** Settings pages read safe-area insets through their header */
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

/**
 * The menu must not know about breakpoints — only whether it sits inside a
 * split. Outside: classic push (phone path unchanged). Inside: replace, so
 * the stack depth stays 1 while flipping settings pages
 * (docs/responsive.md §3.2).
 */
describe('SettingsScreen selection', () => {
  it('pushes the subpage in a full-screen menu', async () => {
    await renderInApp(<SettingsScreen />);

    await fireEvent.press(screen.getByText('settings.sections.appearance'));

    expect(router.push).toHaveBeenCalledTimes(1);
    expect(router.push).toHaveBeenCalledWith('/settings/appearance');
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('replaces the subpage inside a split (stack depth stays 1)', async () => {
    await renderInApp(
      <MosaicSplitView master={<SettingsScreen />} detail={<View />} />,
    );

    await fireEvent.press(screen.getByText('settings.sections.appearance'));

    expect(router.replace).toHaveBeenCalledTimes(1);
    expect(router.replace).toHaveBeenCalledWith('/settings/appearance');
    expect(router.push).not.toHaveBeenCalled();
  });
});
