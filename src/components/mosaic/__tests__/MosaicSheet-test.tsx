import type { ReactElement } from 'react';
import {
  fireEvent,
  render as renderWithLibrary,
  screen,
} from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { MosaicSheet } from '../MosaicSheet';

/**
 * The sheet derives its height budget and its keyboard lift from safe-area
 * insets (its Modal is a full-screen window, so the system bars are part of
 * the space it has). The app always has a provider — expo-router installs one
 * at the root — and `useSafeAreaInsets` throws without it, so mirror that
 * environment here.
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

describe('MosaicSheet', () => {
  it('renders nothing while hidden', async () => {
    const { toJSON } = await render(
      <MosaicSheet visible={false} onClose={jest.fn()}>
        <></>
      </MosaicSheet>,
    );

    // Only the test's SafeAreaProvider is in the tree — the sheet itself must
    // not contribute a single node.
    expect(toJSON()?.children ?? []).toHaveLength(0);
  });

  it('renders the title, the close button and its children when visible', async () => {
    await render(
      <MosaicSheet visible title="Tags" onClose={jest.fn()}>
        <></>
      </MosaicSheet>,
    );

    expect(screen.getByText('Tags')).toBeTruthy();
    expect(screen.getByTestId('sheet-close')).toBeTruthy();
  });

  it('skips the header row when no title is given', async () => {
    await render(
      <MosaicSheet visible onClose={jest.fn()}>
        <></>
      </MosaicSheet>,
    );

    expect(screen.queryByTestId('sheet-close')).toBeNull();
    // The backdrop still offers the only dismiss affordance.
    expect(screen.getByTestId('sheet-scrim')).toBeTruthy();
  });

  it('replaces the close button with a custom headerRight node', async () => {
    await render(
      <MosaicSheet visible title="Tags" headerRight={<></>} onClose={jest.fn()}>
        <></>
      </MosaicSheet>,
    );

    expect(screen.queryByTestId('sheet-close')).toBeNull();
  });

  it('calls onClose from the close button and from the backdrop', async () => {
    const onClose = jest.fn();
    await render(
      <MosaicSheet visible title="Tags" onClose={onClose}>
        <></>
      </MosaicSheet>,
    );

    await fireEvent.press(screen.getByTestId('sheet-close'));
    expect(onClose).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByTestId('sheet-scrim'));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('renders footer actions only when a footer is provided', async () => {
    const { rerender } = await render(
      <MosaicSheet visible title="Tags" onClose={jest.fn()}>
        <></>
      </MosaicSheet>,
    );

    expect(screen.queryByTestId('sheet-footer')).toBeNull();

    await rerender(
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 411, height: 914 },
          insets: { top: 24, left: 0, right: 0, bottom: 24 },
        }}
      >
        <MosaicSheet
          visible
          title="Tags"
          onClose={jest.fn()}
          footer={<></>}
        >
          <></>
        </MosaicSheet>
      </SafeAreaProvider>,
    );

    expect(screen.getByTestId('sheet-footer')).toBeTruthy();
  });

  it('keeps the panel testID on the sliding panel', async () => {
    await render(
      <MosaicSheet visible title="Tags" testID="sheet-panel" onClose={jest.fn()}>
        <></>
      </MosaicSheet>,
    );

    expect(screen.getByTestId('sheet-panel')).toBeTruthy();
  });
});
