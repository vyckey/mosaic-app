import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import {
  MosaicMasterDetailView,
  resolveMasterWidth,
  useSplitSelect,
} from '../MosaicMasterDetailView';

jest.mock('expo-router', () => ({
  router: { replace: jest.fn(), push: jest.fn() },
}));

/** Reports whether it lives inside a split and forwards taps to the select */
function SelectConsumer({ testID }: { testID: string }) {
  const select = useSplitSelect();
  return (
    <Pressable
      testID={testID}
      onPress={() =>
        select?.({
          pathname: '/records/moment/[recordId]',
          params: { recordId: 'r1' },
        })
      }
    >
      <Text>{select ? 'in-split' : 'full-screen'}</Text>
    </Pressable>
  );
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe('MosaicMasterDetailView', () => {
  it('renders both panes side by side', async () => {
    await render(
      <MosaicMasterDetailView
        master={<Text testID="master">list</Text>}
        detail={<Text testID="detail">detail</Text>}
      />,
    );

    expect(screen.getByTestId('master')).toBeTruthy();
    expect(screen.getByTestId('detail')).toBeTruthy();
  });

  it('exposes a select that replaces the route (stack depth stays 1)', async () => {
    await render(
      <MosaicMasterDetailView
        master={<SelectConsumer testID="row" />}
        detail={<View />}
      />,
    );

    expect(screen.getByText('in-split')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('row'));
    expect(router.replace).toHaveBeenCalledTimes(1);
    expect(router.replace).toHaveBeenCalledWith({
      pathname: '/records/moment/[recordId]',
      params: { recordId: 'r1' },
    });
    // Replace, never push — pushing per row would grow the stack
    expect(router.push).not.toHaveBeenCalled();
  });
});

describe('outside a split', () => {
  it('returns null select so call sites fall back to push', async () => {
    await render(<SelectConsumer testID="row" />);

    expect(screen.getByText('full-screen')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('row'));
    expect(router.replace).not.toHaveBeenCalled();
    expect(router.push).not.toHaveBeenCalled();
  });
});

describe('resolveMasterWidth', () => {
  it('defaults to clamp(320, 34% of window, 400)', () => {
    expect(resolveMasterWidth(768)).toBe(320); // 34% = 261 → floored at 320
    expect(resolveMasterWidth(1024)).toBe(348); // 34% of 1024
    expect(resolveMasterWidth(1500)).toBe(400); // capped at 400
  });

  it('never takes more than half the window', () => {
    expect(resolveMasterWidth(600, 500)).toBe(300); // explicit width capped
    expect(resolveMasterWidth(768)).toBe(320); // default still < 50%
  });

  it('honors an explicit width below the cap', () => {
    expect(resolveMasterWidth(1024, 280)).toBe(280);
  });
});
