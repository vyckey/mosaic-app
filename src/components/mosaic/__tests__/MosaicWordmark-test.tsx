import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { colors } from '@/design/colors';

import {
  MosaicWordmark,
  MosaicWordmarkEn,
  MosaicWordmarkZh,
} from '../MosaicWordmark';

const mockUseColorScheme = jest.fn<'light' | 'dark', []>(() => 'light');
const mockLocale = jest.fn<string, []>(() => 'en');

jest.mock('@/hooks/use-color-scheme', () => ({
  useColorScheme: () => mockUseColorScheme(),
}));

jest.mock('@/i18n/useI18n', () => ({
  useI18n: () => ({ locale: mockLocale() }),
}));

/** react-native-svg stores colors as packed ARGB integers in the test tree. */
const argb = (hex: string) => (0xff000000 | parseInt(hex.slice(1), 16)) >>> 0;

describe('MosaicWordmarkZh', () => {
  beforeEach(() => {
    mockUseColorScheme.mockReturnValue('light');
  });

  it('renders the Chinese mark with ink and clay accent colors', async () => {
    const { toJSON } = await render(<MosaicWordmarkZh />);

    const text = screen.getByText('拼图');
    expect(StyleSheet.flatten(text.props.style).color).toBe(colors.moss[900]);
    expect(JSON.stringify(toJSON())).toContain(colors.clay[500]);
    expect(screen.getByLabelText('拼图')).toBeTruthy();
  });

  it('uses the dark ink and honors an explicit scheme override', async () => {
    mockUseColorScheme.mockReturnValue('dark');

    await render(<MosaicWordmarkZh />);
    expect(StyleSheet.flatten(screen.getByText('拼图').props.style).color).toBe(
      colors.moss[200],
    );

    await render(<MosaicWordmarkZh scheme="light" />);
    expect(StyleSheet.flatten(screen.getByText('拼图').props.style).color).toBe(
      colors.moss[900],
    );
  });
});

describe('MosaicWordmarkEn', () => {
  beforeEach(() => {
    mockUseColorScheme.mockReturnValue('light');
  });

  it('renders the lowercase mark with the mini grid in its light palette', async () => {
    const { toJSON } = await render(<MosaicWordmarkEn />);

    expect(screen.getByText('m')).toBeTruthy();
    expect(screen.getByText('saic')).toBeTruthy();
    expect(screen.getByLabelText('Mosaic')).toBeTruthy();

    const tree = JSON.stringify(toJSON());
    for (const fill of [
      colors.sage[300],
      colors.sage[500],
      colors.sage[600],
      colors.clay[500],
    ]) {
      expect(tree).toContain(`"payload":${argb(fill)}`);
    }
  });

  it('switches the mini grid and text to the dark palette', async () => {
    mockUseColorScheme.mockReturnValue('dark');

    const { toJSON } = await render(<MosaicWordmarkEn />);

    const tree = JSON.stringify(toJSON());
    for (const fill of [
      colors.sage[700],
      colors.sage[500],
      colors.sage[350],
      colors.clay[400],
    ]) {
      expect(tree).toContain(`"payload":${argb(fill)}`);
    }
    expect(StyleSheet.flatten(screen.getByText('m').props.style).color).toBe(
      colors.moss[200],
    );
  });

  it('honors an explicit scheme override and custom label', async () => {
    mockUseColorScheme.mockReturnValue('light');

    const { toJSON } = await render(
      <MosaicWordmarkEn scheme="dark" accessibilityLabel="My brand" />,
    );

    expect(screen.getByLabelText('My brand')).toBeTruthy();
    expect(JSON.stringify(toJSON())).toContain(
      `"payload":${argb(colors.sage[700])}`,
    );
  });
});

describe('MosaicWordmark', () => {
  beforeEach(() => {
    mockUseColorScheme.mockReturnValue('light');
    mockLocale.mockReturnValue('en');
  });

  it('renders the English mark outside Chinese locales', async () => {
    mockLocale.mockReturnValue('en');

    await render(<MosaicWordmark />);

    expect(screen.getByLabelText('Mosaic')).toBeTruthy();
    expect(screen.getByText('saic')).toBeTruthy();
  });

  it('renders the Chinese mark for zh locales', async () => {
    mockLocale.mockReturnValue('zh-CN');

    await render(<MosaicWordmark />);

    expect(screen.getByLabelText('拼图')).toBeTruthy();
    expect(screen.getByText('拼图')).toBeTruthy();
  });

  it('forwards scheme overrides to the resolved mark', async () => {
    mockLocale.mockReturnValue('zh-CN');

    await render(<MosaicWordmark scheme="dark" />);

    expect(StyleSheet.flatten(screen.getByText('拼图').props.style).color).toBe(
      colors.moss[200],
    );
  });
});
