import { resolveTabChrome } from '../tabChrome';

/** Notched-phone style insets */
const insets = { top: 47, left: 59, right: 59, bottom: 34 };

/** Create button width, must match CreateButton's size="xl" (h-16 w-16) */
const FAB_SIZE = 64;

/**
 * The capsule geometry is pure math (docs/responsive.md §5): narrow windows
 * keep the original edge-to-edge pill, wide windows get a centered dock that
 * scales with the window without ever reaching the create FAB.
 */
describe('resolveTabChrome', () => {
  it('keeps the original edge-to-edge capsule on narrow windows', () => {
    const { barStyle } = resolveTabChrome(390, insets);

    expect(barStyle).toMatchObject({
      position: 'absolute',
      left: 16,
      // Right margin clears the FAB: margin + button + gap
      right: 16 + 64 + 12,
      bottom: 34 + 12,
      height: 64,
      borderRadius: 32,
    });
    // Stretches instead of using a fixed dock width
    expect(barStyle.width).toBeUndefined();
  });

  it('turns into a centered dock scaling with the window when wide', () => {
    // 768 → 30% of the window (230.4 → 230)
    expect(resolveTabChrome(768, insets).barStyle).toMatchObject({
      width: 230,
      left: (768 - 230) / 2,
      bottom: 34 + 12,
      height: 64,
      borderRadius: 32,
    });

    // 1024 → 307 (30% = 307.2, rounded), still centered
    expect(resolveTabChrome(1024, insets).barStyle).toMatchObject({
      width: 307,
      left: Math.round((1024 - 307) / 2),
    });

    // Very wide windows cap at 560 so the dock stays compact
    expect(resolveTabChrome(2000, insets).barStyle).toMatchObject({
      width: 560,
      left: (2000 - 560) / 2,
    });
  });

  it('never lets the dock overlap the create FAB', () => {
    for (const windowWidth of [768, 840, 1024, 1366, 1600, 2000]) {
      const { barStyle, fabStyle } = resolveTabChrome(windowWidth, insets);
      const dockRight =
        (barStyle.left as number) + (barStyle.width as number);
      const fabLeft =
        windowWidth - (fabStyle.right as number) - FAB_SIZE;

      expect(dockRight).toBeLessThan(fabLeft);
    }
  });

  it('parks the create FAB bottom-right in both forms', () => {
    const narrow = resolveTabChrome(390, insets);
    const wide = resolveTabChrome(1600, insets);

    expect(wide.fabStyle).toEqual(narrow.fabStyle);
    expect(narrow.fabStyle).toMatchObject({
      position: 'absolute',
      right: 16,
      bottom: 34 + 12,
    });
  });
});
