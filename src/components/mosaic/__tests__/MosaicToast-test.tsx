import type { ReactElement } from 'react';
import {
  act,
  fireEvent,
  render as renderWithLibrary,
  screen,
} from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import {
  DEFAULT_TOAST_DURATION,
  MosaicToast,
  MosaicToastHost,
} from '../MosaicToast';

/**
 * The host reads safe-area insets for its top offset and the app always has a
 * provider (expo-router installs one at the root), so mirror that here —
 * `useSafeAreaInsets` throws without it.
 */
function render(ui: ReactElement) {
  return renderWithLibrary(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 411, height: 914 },
        insets: { top: 24, left: 0, right: 0, bottom: 24 },
      }}
    >
      {ui}
    </SafeAreaProvider>,
  );
}

afterEach(() => {
  // The slot is module state: clear it so tests cannot see each other's toasts.
  MosaicToast.hide();
  jest.useRealTimers();
});

describe('MosaicToastHost', () => {
  it('renders nothing until a toast is raised', async () => {
    await render(<MosaicToastHost />);

    expect(screen.queryByTestId('mosaic-toast')).toBeNull();
  });

  it('shows the message raised through MosaicToast.show', async () => {
    await render(<MosaicToastHost />);

    await act(() => {
      MosaicToast.show({ message: 'Saved', tone: 'success' });
    });

    expect(screen.getByTestId('mosaic-toast')).toBeTruthy();
    expect(screen.getByText('Saved')).toBeTruthy();
  });

  it('auto-dismisses after the default duration', async () => {
    jest.useFakeTimers();
    await render(<MosaicToastHost />);

    await act(() => {
      MosaicToast.show({ message: 'Saved' });
    });
    await act(() => {
      jest.advanceTimersByTime(DEFAULT_TOAST_DURATION);
    });

    expect(screen.queryByTestId('mosaic-toast')).toBeNull();
  });

  it('stays up when duration is 0', async () => {
    jest.useFakeTimers();
    await render(<MosaicToastHost />);

    await act(() => {
      MosaicToast.show({ message: 'Still here', duration: 0 });
    });
    await act(() => {
      jest.advanceTimersByTime(DEFAULT_TOAST_DURATION * 4);
    });

    expect(screen.getByText('Still here')).toBeTruthy();
  });

  it('replaces the visible toast when a new one arrives', async () => {
    await render(<MosaicToastHost />);

    await act(() => {
      MosaicToast.show({ message: 'First' });
    });
    await act(() => {
      MosaicToast.show({ message: 'Second' });
    });

    expect(screen.queryByText('First')).toBeNull();
    expect(screen.getByText('Second')).toBeTruthy();
  });

  it('ignores a stale hide for a toast it already replaced', async () => {
    await render(<MosaicToastHost />);

    let staleId = 0;
    await act(() => {
      staleId = MosaicToast.show({ message: 'First' });
    });
    await act(() => {
      MosaicToast.show({ message: 'Second' });
    });
    await act(() => {
      MosaicToast.hide(staleId);
    });

    expect(screen.getByText('Second')).toBeTruthy();
  });

  it('runs the action and then hides the toast', async () => {
    const onPress = jest.fn();
    await render(<MosaicToastHost />);

    await act(() => {
      MosaicToast.show({
        message: 'Deleted',
        action: { label: 'Undo', onPress },
      });
    });

    await act(() => {
      fireEvent.press(screen.getByText('Undo'));
    });

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('mosaic-toast')).toBeNull();
  });

  it('honours a custom testID', async () => {
    await render(<MosaicToastHost />);

    await act(() => {
      MosaicToast.show({ message: 'Saved', testID: 'save-toast' });
    });

    expect(screen.getByTestId('save-toast')).toBeTruthy();
  });
});
