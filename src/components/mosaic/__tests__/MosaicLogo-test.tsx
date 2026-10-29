import { render, screen } from '@testing-library/react-native';

import { colors } from '@/design/colors';
import { darkTheme, lightTheme } from '@/theme';

import { MosaicLogo } from '../MosaicLogo';

const mockUseColorScheme = jest.fn<'light' | 'dark', []>(() => 'light');

jest.mock('@/hooks/use-color-scheme', () => ({
  useColorScheme: () => mockUseColorScheme(),
}));

/** react-native-svg stores colors as packed ARGB integers in the test tree. */
const argb = (hex: string) => (0xff000000 | parseInt(hex.slice(1), 16)) >>> 0;

describe('MosaicLogo', () => {
  beforeEach(() => {
    mockUseColorScheme.mockReturnValue('light');
  });

  it('renders palette A in light mode with a border by default', async () => {
    const { toJSON } = await render(<MosaicLogo testID="logo" />);

    expect(screen.getByTestId('logo')).toBeTruthy();

    const tree = JSON.stringify(toJSON());
    for (const fill of [
      colors.sage[300],
      colors.sage[500],
      colors.sage[600],
      colors.clay[500],
    ]) {
      expect(tree).toContain(`"payload":${argb(fill)}`);
    }
    expect(tree).toContain(`"payload":${argb(lightTheme.colors.border)}`);
  });

  it('switches all four palettes to their dark variants', async () => {
    mockUseColorScheme.mockReturnValue('dark');

    const mood = await render(<MosaicLogo palette="mood" />);
    expect(JSON.stringify(mood.toJSON())).toContain(
      `"payload":${argb(colors.lavender[500])}`,
    );

    const clay = await render(<MosaicLogo palette="clay" />);
    expect(JSON.stringify(clay.toJSON())).toContain(
      `"payload":${argb(colors.clay[800])}`,
    );

    const dusk = await render(<MosaicLogo palette="dusk" />);
    expect(JSON.stringify(dusk.toJSON())).toContain(
      `"payload":${argb(colors.lavender[300])}`,
    );
  });

  it('lets an explicit scheme override the active appearance', async () => {
    mockUseColorScheme.mockReturnValue('light');

    const { toJSON } = await render(<MosaicLogo scheme="dark" palette="mood" />);

    const tree = JSON.stringify(toJSON());
    expect(tree).toContain(`"payload":${argb(colors.moss[950])}`);
    expect(tree).toContain(`"payload":${argb(colors.lavender[500])}`);
    expect(tree).toContain(`"payload":${argb(darkTheme.colors.border)}`);
  });

  it('omits the border when showBorder is false', async () => {
    const { toJSON } = await render(<MosaicLogo showBorder={false} />);

    expect(JSON.stringify(toJSON())).not.toContain(
      `"stroke":{"type":0,"payload":${argb(lightTheme.colors.border)}}`,
    );
  });

  it('uses the dark theme border in dark mode', async () => {
    mockUseColorScheme.mockReturnValue('dark');

    const { toJSON } = await render(<MosaicLogo />);

    const tree = JSON.stringify(toJSON());
    expect(tree).toContain(`"payload":${argb(darkTheme.colors.border)}`);
    expect(tree).not.toContain(
      `"payload":${argb(lightTheme.colors.border)}`,
    );
  });
});
