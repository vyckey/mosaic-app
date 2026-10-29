import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { MosaicMasterDetailView } from '@/components/mosaic';

import { SettingsScreen } from '../SettingsScreen';

/** Route the menu reads its selection from; reset per test */
let mockPathname = '/settings';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() },
  // The page shell reads the route depth for its split back-button rule;
  // this suite always renders the menu itself (depth 1)
  useSegments: jest.fn(() => ['settings']),
  // The menu highlights the entry the detail pane is showing
  usePathname: jest.fn(() => mockPathname),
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
  mockPathname = '/settings';
});

/** The MosaicListRow that owns a menu label (walks up to its button) */
function menuRow(label: string) {
  // `| null` so the walk up the parents type-checks; RNTL's instance type
  // is not exported, so it is inferred from the query instead of imported
  let node = screen.getByText(label) as
    | ReturnType<typeof screen.getByText>
    | null;
  while (node && node.props.accessibilityRole !== 'button') {
    node = node.parent;
  }
  if (!node) {
    throw new Error(`no menu row found for "${label}"`);
  }
  return node;
}

function isSelected(label: string): boolean | undefined {
  return menuRow(label).props.accessibilityState?.selected;
}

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
      <MosaicMasterDetailView master={<SettingsScreen />} detail={<View />} />,
    );

    await fireEvent.press(screen.getByText('settings.sections.appearance'));

    expect(router.replace).toHaveBeenCalledTimes(1);
    expect(router.replace).toHaveBeenCalledWith('/settings/appearance');
    expect(router.push).not.toHaveBeenCalled();
  });
});

/**
 * In the split the menu stays on screen next to the detail pane, so it must
 * say which entry that pane is showing: tinted row + filled leading icon
 * (`MosaicListRow selected`), following the current route (alias routes map
 * flat subpages to their real owner).
 */
describe('SettingsScreen selection highlight', () => {
  it('marks the entry of the current route inside a split', async () => {
    mockPathname = '/settings/notifications/dnd';

    await renderInApp(
      <MosaicMasterDetailView master={<SettingsScreen />} detail={<View />} />,
    );

    // Prefix match: the dnd subpage belongs to the notifications entry
    expect(isSelected('settings.sections.notifications')).toBe(true);
    expect(isSelected('settings.sections.appearance')).toBeUndefined();
    expect(isSelected('settings.sections.about')).toBeUndefined();
  });

  it('marks the owner entry of a flat route pushed from another page', async () => {
    mockPathname = '/settings/language';

    await renderInApp(
      <MosaicMasterDetailView master={<SettingsScreen />} detail={<View />} />,
    );

    // Language is opened from appearance, not from its own menu entry
    expect(isSelected('settings.sections.appearance')).toBe(true);
    expect(isSelected('settings.sections.about')).toBeUndefined();
  });

  it('marks the first entry when the split sits on the index route', async () => {
    mockPathname = '/settings';

    await renderInApp(
      <MosaicMasterDetailView master={<SettingsScreen />} detail={<View />} />,
    );

    // The index opens the account page in the detail pane
    expect(isSelected('settings.account.profile')).toBe(true);
  });

  it('marks nothing outside a split — the detail covers the menu', async () => {
    mockPathname = '/settings/appearance';

    await renderInApp(<SettingsScreen />);

    expect(isSelected('settings.sections.appearance')).toBeUndefined();
  });
});
