import type { ReactElement } from 'react';
import {
  fireEvent,
  render as renderWithLibrary,
  screen,
} from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import {
  MosaicActionSheet,
  actionSheetOptionTestID,
  type MosaicActionSheetOption,
} from '../MosaicActionSheet';

const options: MosaicActionSheetOption[] = [
  { value: 'share', label: 'Share' },
  { value: 'edit', label: 'Edit' },
  { value: 'delete', label: 'Delete', destructive: true },
  { value: 'archive', label: 'Archive', disabled: true },
];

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

describe('MosaicActionSheet', () => {
  it('renders nothing while hidden', async () => {
    const { toJSON } = await render(
      <MosaicActionSheet visible={false} options={options} />,
    );

    // Only the test's SafeAreaProvider is in the tree — the sheet itself must
    // not contribute a single node.
    expect(toJSON()?.children ?? []).toHaveLength(0);
  });

  it('renders the header and every option when visible', async () => {
    await render(
      <MosaicActionSheet
        visible
        title="Actions"
        message="Pick one"
        options={options}
        onClose={jest.fn()}
      />,
    );

    expect(screen.getByText('Actions')).toBeTruthy();
    expect(screen.getByText('Pick one')).toBeTruthy();
    for (const option of options) {
      expect(screen.getByText(option.label)).toBeTruthy();
    }
  });

  it('paints destructive labels in danger and keeps normal labels neutral', async () => {
    await render(
      <MosaicActionSheet visible options={options} onClose={jest.fn()} />,
    );

    expect(String(screen.getByText('Delete').props.className)).toContain(
      'text-danger',
    );
    expect(String(screen.getByText('Share').props.className)).toContain(
      'text-text',
    );
  });

  describe('single mode', () => {
    it('reports the tapped option and dismisses itself', async () => {
      const onSelect = jest.fn();
      const onClose = jest.fn();
      await render(
        <MosaicActionSheet
          visible
          options={options}
          onSelect={onSelect}
          onClose={onClose}
        />,
      );

      await fireEvent.press(screen.getByTestId(actionSheetOptionTestID('edit')));

      expect(onSelect).toHaveBeenCalledWith('edit');
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('marks the current value as selected', async () => {
      await render(
        <MosaicActionSheet
          visible
          options={options}
          value="edit"
          onClose={jest.fn()}
        />,
      );

      expect(
        screen.getByTestId(actionSheetOptionTestID('edit')).props
          .accessibilityState,
      ).toEqual(expect.objectContaining({ selected: true }));
      expect(
        screen.getByTestId(actionSheetOptionTestID('share')).props
          .accessibilityState,
      ).toEqual(expect.objectContaining({ selected: false }));
    });

    it('ignores presses on disabled options', async () => {
      const onSelect = jest.fn();
      await render(
        <MosaicActionSheet
          visible
          options={options}
          onSelect={onSelect}
          onClose={jest.fn()}
        />,
      );

      const archive = screen.getByTestId(actionSheetOptionTestID('archive'));
      expect(archive.props.accessibilityState).toEqual(
        expect.objectContaining({ disabled: true }),
      );

      await fireEvent.press(archive);
      expect(onSelect).not.toHaveBeenCalled();
    });
  });

  describe('multi mode', () => {
    it('toggles values and stays open', async () => {
      const onValuesChange = jest.fn();
      const onClose = jest.fn();
      await render(
        <MosaicActionSheet
          visible
          mode="multi"
          options={options}
          values={['edit']}
          onValuesChange={onValuesChange}
          onClose={onClose}
        />,
      );

      await fireEvent.press(screen.getByTestId(actionSheetOptionTestID('share')));
      expect(onValuesChange).toHaveBeenLastCalledWith(['edit', 'share']);

      await fireEvent.press(screen.getByTestId(actionSheetOptionTestID('edit')));
      expect(onValuesChange).toHaveBeenLastCalledWith([]);

      expect(onClose).not.toHaveBeenCalled();
    });

    it('adds a Confirm button next to Cancel when onConfirm is set', async () => {
      const onConfirm = jest.fn();
      await render(
        <MosaicActionSheet
          visible
          mode="multi"
          options={options}
          onConfirm={onConfirm}
          onClose={jest.fn()}
        />,
      );

      expect(screen.getByTestId('action-sheet-cancel')).toBeTruthy();

      await fireEvent.press(screen.getByTestId('action-sheet-confirm'));
      expect(onConfirm).toHaveBeenCalledTimes(1);
    });
  });

  it('closes on a backdrop press', async () => {
    const onClose = jest.fn();
    await render(
      <MosaicActionSheet visible options={options} onClose={onClose} />,
    );

    await fireEvent.press(screen.getByTestId('action-sheet-backdrop'));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('drops the default footer when `footer` is null', async () => {
    await render(
      <MosaicActionSheet
        visible
        options={options}
        footer={null}
        onClose={jest.fn()}
      />,
    );

    expect(screen.queryByTestId('action-sheet-cancel')).toBeNull();
  });
});
