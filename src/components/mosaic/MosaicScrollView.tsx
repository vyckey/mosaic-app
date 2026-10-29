import { forwardRef } from 'react';
import {
  ScrollView,
  type ScrollViewInstance,
  type ScrollViewProps,
} from 'react-native';

import { useScreenHeaderHeight } from './MosaicScreen';

export interface MosaicScrollViewProps extends ScrollViewProps {
  /**
   * Extra space between the floating header and the initial content, in pt.
   * Defaults to 8pt to preserve the standard page's `pt-2` top spacing.
   */
  headerSpacing?: number;
  /**
   * Reserve the floating header's height above the initial content.
   * Defaults to true. Pass false in a headerless pane (such as the split
   * book contents): no automatic content offset is then applied, and the
   * caller owns any top safe-area spacing.
   */
  headerInset?: boolean;
}

/**
 * Page scroll view for screens with (or without) a floating
 * `MosaicScreenHeader`.
 *
 * The scroll content starts below the measured header height while still
 * being able to scroll underneath the translucent header. Callers can still
 * pass `contentContainerClassName` and `contentContainerStyle`; an explicit
 * `paddingTop` in `contentContainerStyle` overrides the automatic content
 * offset. Headerless panes pass `headerInset={false}` and decide their own
 * safe-area treatment — scroll-under-status-bar or a clipped frame.
 *
 * `scrollEventThrottle` defaults to 16ms so scroll-driven chrome (such as a
 * header hidden via `useHideHeaderOnScroll`) receives per-frame scroll events
 * without every caller having to pass it.
 */
export const MosaicScrollView = forwardRef<
  ScrollViewInstance,
  MosaicScrollViewProps
>(function MosaicScrollView(
  {
    contentContainerStyle,
    headerSpacing = 8,
    headerInset = true,
    scrollEventThrottle = 16,
    ...props
  },
  ref,
) {
  const headerHeight = useScreenHeaderHeight();
  const paddingTop = headerInset ? headerHeight + headerSpacing : 0;

  return (
    <ScrollView
      ref={ref}
      {...props}
      scrollEventThrottle={scrollEventThrottle}
      contentContainerStyle={[
        { paddingTop },
        contentContainerStyle,
      ]}
    />
  );
});
