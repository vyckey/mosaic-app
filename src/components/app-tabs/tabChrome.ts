import { StyleSheet, type ViewStyle } from 'react-native';
import type { EdgeInsets } from 'react-native-safe-area-context';

import { isSplitWidth } from '@/theme/breakpoints';

/**
 * Geometry of the floating bottom tab capsule (docs/responsive.md §5):
 *
 * - **narrow** (< 768): the original edge-to-edge capsule with the create FAB
 *   parked to its right — the phone design, byte-identical to before;
 * - **wide** (≥ 768, same threshold as the master-detail split): a centered
 *   dock whose width scales with the window (`30% × width`, capped), so a
 *   tablet / desktop window never stretches the bar across the whole screen.
 *
 * Everything positional lives here as a pure function so both forms are unit
 * testable without rendering; the layout only spreads the result into its
 * style props.
 */

/** Floating capsule height; also drives its corner radius (height / 2) */
const BAR_HEIGHT = 64;

/** Gap between the bar / FAB and the screen bottom (excluding safe area) */
const BAR_BOTTOM_GAP = 12;

/** Horizontal margin of the bar and FAB from the screen edges */
const BAR_HORIZONTAL_MARGIN = 16;

/** Gap between the glass capsule and the create button (capsule mode) */
const BAR_GAP = 12;

/** Create button size (h-16 w-16), matched to the capsule height */
const CREATE_BUTTON_SIZE = 64;

/** Dock width = min(window × ratio, DOCK_MAX_WIDTH) on wide windows */
const DOCK_WIDTH_RATIO = 0.3;

/** Upper bound so very wide windows keep a compact dock */
const DOCK_MAX_WIDTH = 560;

/** Shared glass rim + depth for both forms (keep in sync with MosaicGlass) */
const glassChrome = {
  borderWidth: StyleSheet.hairlineWidth,
  borderColor: 'rgba(255,255,255,0.55)',
  // Android elevation shadow (follows borderRadius)
  elevation: 8,
  // iOS shadow (may be clipped under overflow:hidden; iOS 26 native glass
  // brings its own depth)
  shadowColor: '#000',
  shadowOffset: { width: 0, height: 6 },
  shadowOpacity: 0.18,
  shadowRadius: 16,
} satisfies ViewStyle;

export interface TabChrome {
  /** Inline style of the floating glass capsule / dock */
  barStyle: ViewStyle;
  /** Inline style of the create FAB anchor (identical in both forms) */
  fabStyle: ViewStyle;
}

/**
 * Resolve the floating tab chrome for the current window.
 *
 * @param windowWidth window width from `useWindowDimensions()` (recomputed on
 *   rotation / resize, so the dock follows automatically)
 * @param insets safe-area insets; the capsule floats above the home indicator
 */
export function resolveTabChrome(
  windowWidth: number,
  insets: EdgeInsets,
): TabChrome {
  const bottom = insets.bottom + BAR_BOTTOM_GAP;

  // The FAB is independent of the bar form: it stays bottom-right in both
  // (docs/responsive.md §5).
  const fabStyle: ViewStyle = {
    position: 'absolute',
    right: BAR_HORIZONTAL_MARGIN,
    bottom,
  };

  if (isSplitWidth(windowWidth)) {
    const dockWidth = Math.round(
      Math.min(windowWidth * DOCK_WIDTH_RATIO, DOCK_MAX_WIDTH),
    );

    return {
      barStyle: {
        position: 'absolute',
        // Centered like a desktop dock. The formula keeps clear of the FAB by
        // construction: the dock's right edge is ≤ 65% of the window while the
        // FAB starts at window − 80 (equal only below ~229pt, far under the
        // split threshold).
        left: Math.round((windowWidth - dockWidth) / 2),
        bottom,
        width: dockWidth,
        height: BAR_HEIGHT,
        borderRadius: BAR_HEIGHT / 2,
        ...glassChrome,
      },
      fabStyle,
    };
  }

  return {
    barStyle: {
      position: 'absolute',
      left: BAR_HORIZONTAL_MARGIN,
      // Right margin clears the FAB (margin + button + gap)
      right: BAR_HORIZONTAL_MARGIN + CREATE_BUTTON_SIZE + BAR_GAP,
      bottom,
      height: BAR_HEIGHT,
      borderRadius: BAR_HEIGHT / 2,
      ...glassChrome,
    },
    fabStyle,
  };
}
