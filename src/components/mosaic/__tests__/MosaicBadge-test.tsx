import { render, screen } from '@testing-library/react-native';

import { MosaicBadge, formatBadgeCount } from '../MosaicBadge';

describe('formatBadgeCount', () => {
  it('shows the exact count on iOS with no upper bound', () => {
    expect(formatBadgeCount(99, 'ios')).toBe('99');
    expect(formatBadgeCount(100, 'ios')).toBe('100');
    expect(formatBadgeCount(12345, 'ios')).toBe('12345');
  });

  it('collapses counts above the cap to `${max}+` on Android', () => {
    expect(formatBadgeCount(99, 'android')).toBe('99');
    expect(formatBadgeCount(100, 'android')).toBe('99+');
    expect(formatBadgeCount(12345, 'android')).toBe('99+');
    expect(formatBadgeCount(20, 'android', 9)).toBe('9+');
  });
});

describe('MosaicBadge', () => {
  it('renders the uncapped count (jest-expo runs the iOS platform)', async () => {
    await render(<MosaicBadge count={1234} />);

    expect(screen.getByText('1234')).toBeTruthy();
  });

  it('ignores `max` on iOS', async () => {
    await render(<MosaicBadge count={120} max={9} />);

    expect(screen.getByText('120')).toBeTruthy();
  });

  it('renders nothing for a missing or zero count', async () => {
    const zero = await render(<MosaicBadge count={0} />);
    expect(zero.toJSON()).toBeNull();

    const missing = await render(<MosaicBadge />);
    expect(missing.toJSON()).toBeNull();
  });

  it('renders a dot with no number', async () => {
    const { toJSON } = await render(<MosaicBadge dot />);
    const tree = toJSON();

    expect(tree).not.toBeNull();
    // No Text node anywhere in the dot tree — a dot never prints a count.
    expect(JSON.stringify(tree)).not.toContain('"Text"');
  });

  it('exposes the rendered label to screen readers', async () => {
    await render(<MosaicBadge count={7} />);

    expect(screen.getByLabelText('7')).toBeTruthy();
  });

  it('paints the tone on the pill (sage600 for white labels)', async () => {
    await render(<MosaicBadge count={3} tone="primary" />);

    const pill = screen.getByLabelText('3');
    expect(String(pill.props.className)).toContain('bg-primary-strong');
  });
});
