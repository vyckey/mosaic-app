import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { MosaicMasterDetailView } from '@/components/mosaic';

import { mockMosaicRecords } from '../../mock';
import { RecordEntry } from '../entry/RecordEntry';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn() },
}));

jest.mock('@/i18n/useI18n', () => ({
  useI18n: () => ({ t: (key: string) => key }),
}));

const momentRecord = mockMosaicRecords.find((record) => record.type === 'moment');

if (!momentRecord) {
  throw new Error('mock data must contain a moment record for this test');
}

const momentHref = {
  pathname: '/records/moment/[recordId]',
  params: { recordId: momentRecord.id },
};

/** The entry body renders MosaicImagePreview, which reads safe-area insets */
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
 * The component must not know about breakpoints — only whether it sits
 * inside a split. Outside: classic push. Inside: replace, so the stack
 * depth stays 1 while flipping between master rows (docs/responsive.md §3.2).
 */
describe('RecordEntry selection', () => {
  it('pushes the detail route in a full-screen list', async () => {
    await renderInApp(<RecordEntry record={momentRecord} />);

    // [0] = the entry's outer pressable (the row also has a "more" button)
    await fireEvent.press(screen.getAllByRole('button')[0]);

    expect(router.push).toHaveBeenCalledTimes(1);
    expect(router.push).toHaveBeenCalledWith(momentHref);
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('replaces the detail route inside a split (stack depth stays 1)', async () => {
    await renderInApp(
      <MosaicMasterDetailView
        master={<RecordEntry record={momentRecord} />}
        detail={<RecordEntry record={momentRecord} />}
      />,
    );

    // Both panes render an entry; press the master's (first) one
    await fireEvent.press(screen.getAllByRole('button')[0]);

    expect(router.replace).toHaveBeenCalledTimes(1);
    expect(router.replace).toHaveBeenCalledWith(momentHref);
    expect(router.push).not.toHaveBeenCalled();
  });
});
