import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { useWindowClass } from '@/hooks/use-layout';

import { MosaicText } from '@/components/mosaic';

import { RecordCard } from '../cards/RecordCard';
import type { MosaicMomentRecord, MosaicMoodRecord } from '../../types';

jest.mock('@/hooks/use-layout', () => ({
  ...jest.requireActual('@/hooks/use-layout'),
  useWindowClass: jest.fn(),
}));

jest.mock('@/i18n/useI18n', () => ({
  useI18n: () => ({ t: (key: string) => key }),
}));

const mockWindowClass = useWindowClass as unknown as jest.Mock;

const PHOTO_1 = 'https://example.com/photo-1.jpg';
const PHOTO_2 = 'https://example.com/photo-2.jpg';
const PHOTO_3 = 'https://example.com/photo-3.jpg';
const VIDEO = 'https://example.com/clip.mp4';

const momentRecord: MosaicMomentRecord = {
  id: 'moment-card',
  time: new Date(2026, 9, 1, 12, 0),
  type: 'moment',
  typeLabel: '瞬间',
  emoji: '🌅',
  content: '傍晚的霞光很好看。',
  media: [
    { id: 'photo-1', kind: 'image', url: PHOTO_1 },
    { id: 'photo-2', kind: 'image', url: PHOTO_2 },
    { id: 'photo-3', kind: 'image', url: PHOTO_3 },
  ],
  location: {
    name: '望京 SOHO',
    address: '北京市朝阳区望京街 10 号',
    source: 'gps',
  },
};

const moodRecord: MosaicMoodRecord = {
  id: 'mood-card',
  time: new Date(2026, 9, 2, 8, 30),
  type: 'mood',
  typeLabel: '心情',
  emoji: '☀️',
  content: '早起喝了杯手冲。',
  location: { name: '家', source: 'manual' },
};

beforeEach(() => {
  jest.clearAllMocks();
  mockWindowClass.mockReturnValue('compact');
});

describe('RecordCard', () => {
  it('uses the first photo for a moment with multiple photos', async () => {
    await render(<RecordCard record={momentRecord} />);

    expect(screen.getByText('🌅 傍晚的霞光很好看。')).toBeTruthy();
    expect(
      screen.getByText('2026/10/01 · 北京市朝阳区望京街 10 号'),
    ).toBeTruthy();

    const tree = JSON.stringify(screen.toJSON());
    expect(tree).toContain(PHOTO_1);
    expect(tree).not.toContain(PHOTO_2);
    expect(tree).not.toContain(PHOTO_3);
  });

  it('skips video entries and uses the first actual photo', async () => {
    const record: MosaicMomentRecord = {
      ...momentRecord,
      media: [
        { id: 'clip', kind: 'video', url: VIDEO },
        { id: 'photo-1', kind: 'image', url: PHOTO_1 },
        { id: 'photo-2', kind: 'image', url: PHOTO_2 },
      ],
    };

    await render(
      <RecordCard record={record} imageAccessibilityLabel="Record cover" />,
    );

    expect(screen.getByLabelText('Record cover')).toBeTruthy();
    const tree = JSON.stringify(screen.toJSON());
    expect(tree).toContain(PHOTO_1);
    expect(tree).not.toContain(PHOTO_2);
    expect(tree).not.toContain(VIDEO);
  });

  it('renders a photo-less moment without a media slot and drops a missing location', async () => {
    const record: MosaicMomentRecord = {
      ...momentRecord,
      media: undefined,
      location: undefined,
    };

    await render(
      <RecordCard record={record} imageAccessibilityLabel="Record cover" />,
    );

    expect(screen.queryByLabelText('Record cover')).toBeNull();
    expect(screen.getByText('🌅 傍晚的霞光很好看。')).toBeTruthy();
    expect(screen.getByText('2026/10/01')).toBeTruthy();
  });

  it('renders a mood without media, using emoji + content and the location name fallback', async () => {
    await render(
      <RecordCard record={moodRecord} imageAccessibilityLabel="Record cover" />,
    );

    expect(screen.getByText('☀️ 早起喝了杯手冲。')).toBeTruthy();
    expect(screen.getByText('2026/10/02 · 家')).toBeTruthy();
    expect(screen.queryByLabelText('Record cover')).toBeNull();
  });

  it('renders a wordless mood as just its emoji', async () => {
    const record: MosaicMoodRecord = {
      ...moodRecord,
      emoji: '😴',
      content: undefined,
      location: undefined,
    };

    await render(<RecordCard record={record} />);

    expect(screen.getByText('😴')).toBeTruthy();
    expect(screen.getByText('2026/10/02')).toBeTruthy();
  });

  it('adds a view-record footer by default', async () => {
    await render(<RecordCard record={momentRecord} />);

    const footer = screen.getByText('records.viewRecord');
    expect(footer).toBeTruthy();
    expect(String(footer.props.className)).toContain('text-center');
  });

  it('forwards the footer, radius, testID and wide-screen image side to MosaicMediaCard', async () => {
    mockWindowClass.mockReturnValue('expanded');

    await render(
      <RecordCard
        record={momentRecord}
        imagePosition="right"
        radius="none"
        footer={
          <MosaicText testID="record-card-footer" variant="caption">
            View details
          </MosaicText>
        }
        testID="record-card"
      />,
    );

    expect(
      screen.getByText('View details', { exact: true }),
    ).toBeTruthy();
    expect(screen.getByTestId('record-card-footer')).toBeTruthy();
    expect(screen.queryByText('records.viewRecord')).toBeNull();

    const root = screen.getByTestId('record-card');
    expect(String(root.props.className)).toContain('flex-row-reverse');
    expect(StyleSheet.flatten(root.props.style).borderRadius).toBe(0);
  });

  it('makes the whole card pressable and respects an explicit label', async () => {
    const onPress = jest.fn();

    await render(
      <RecordCard
        record={momentRecord}
        onPress={onPress}
        accessibilityLabel="Open this record"
      />,
    );

    fireEvent.press(screen.getByRole('button', { name: 'Open this record' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
