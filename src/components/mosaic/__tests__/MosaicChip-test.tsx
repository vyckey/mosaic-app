import { render, screen } from '@testing-library/react-native';

import { MosaicChip } from '../MosaicChip';
import { MosaicChipGroup } from '../MosaicChipGroup';

/** Colour classes competing on one element — only one may be present. */
const colourClasses = (node: { props: { className?: unknown } }) => {
  const tokens = String(node.props.className ?? '').split(/\s+/);
  return {
    white: tokens.includes('text-primary-foreground'),
    dark: tokens.includes('text-text'),
  };
};

describe('MosaicChip', () => {
  it('paints the selected label white, never dark', async () => {
    await render(<MosaicChip label="Recent" active onPress={() => {}} />);

    // The selected pill is sage600, so its label must be the white tone —
    // a dark `text-text` on it would lose the contrast (and looked wrong)
    expect(colourClasses(screen.getByText('Recent'))).toEqual({
      white: true,
      dark: false,
    });
  });

  it('keeps the idle label dark', async () => {
    await render(<MosaicChip label="All" onPress={() => {}} />);

    expect(colourClasses(screen.getByText('All'))).toEqual({
      white: false,
      dark: true,
    });
  });

  it('paints the emoji glyph white when selected', async () => {
    await render(<MosaicChip label="Fire" emoji="🔥" active onPress={() => {}} />);

    expect(colourClasses(screen.getByText('🔥'))).toEqual({
      white: true,
      dark: false,
    });
  });
});

describe('MosaicChipGroup', () => {
  const options = [
    { value: '30d', label: 'Last 30 days' },
    { value: '1y', label: 'Last year' },
  ];

  it('renders the active option with a white label', async () => {
    await render(<MosaicChipGroup options={options} value="1y" />);

    expect(colourClasses(screen.getByText('Last year'))).toEqual({
      white: true,
      dark: false,
    });
    expect(colourClasses(screen.getByText('Last 30 days'))).toEqual({
      white: false,
      dark: true,
    });
  });
});
