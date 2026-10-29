import { render, screen } from '@testing-library/react-native';
import { useSegments } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useSplitScreen } from '@/hooks/use-layout';

import { SettingsPageShell } from '../SettingsPageShell';

jest.mock('expo-router', () => ({
  router: { back: jest.fn() },
  useSegments: jest.fn(),
}));

jest.mock('@/hooks/use-layout', () => ({
  ...jest.requireActual('@/hooks/use-layout'),
  useSplitScreen: jest.fn(),
}));

jest.mock('@/i18n/useI18n', () => ({
  useI18n: () => ({ t: (key: string) => key }),
}));

const mockSplit = useSplitScreen as unknown as jest.Mock;
const mockSegments = useSegments as unknown as jest.Mock;

/** The header's glass back button is labelled `t('common.back')` → the key */
const backButton = () => screen.queryByLabelText('common.back');

function renderShell() {
  return render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 47, left: 0, right: 0, bottom: 34 },
      }}
    >
      <SettingsPageShell title="settings.title">{null}</SettingsPageShell>
    </SafeAreaProvider>,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
});

/**
 * In the wide-window split the left menu owns back/exit, so shallow right
 * pages must not duplicate the button; 3rd-level pages navigate back inside
 * the right pane and keep it. The phone path always shows it
 * (docs/responsive.md §3.2.5).
 */
describe('SettingsPageShell back button', () => {
  it('always shows back on a narrow window (phone path unchanged)', async () => {
    mockSplit.mockReturnValue(false);
    mockSegments.mockReturnValue(['settings', 'appearance']);

    await renderShell();

    expect(backButton()).not.toBeNull();
  });

  it('hides back on 2nd-level pages inside a split', async () => {
    mockSplit.mockReturnValue(true);
    mockSegments.mockReturnValue(['settings', 'appearance']);

    await renderShell();

    expect(backButton()).toBeNull();
  });

  it('keeps back on 3rd-level pages inside a split', async () => {
    mockSplit.mockReturnValue(true);
    mockSegments.mockReturnValue(['settings', 'notifications', 'dnd']);

    await renderShell();

    expect(backButton()).not.toBeNull();
  });

  it('keeps back for the menu pane via alwaysShowBack', async () => {
    mockSplit.mockReturnValue(true);
    mockSegments.mockReturnValue(['settings']);

    await render(
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 390, height: 844 },
          insets: { top: 47, left: 0, right: 0, bottom: 34 },
        }}
      >
        <SettingsPageShell title="settings.title" alwaysShowBack>
          {null}
        </SettingsPageShell>
      </SafeAreaProvider>,
    );

    expect(backButton()).not.toBeNull();
  });
});
