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
}

/**
 * Page scroll view for screens with a floating `MosaicScreenHeader`.
 *
 * The scroll content starts below the measured header height while still
 * being able to scroll underneath the translucent header. Callers can still
 * pass `contentContainerClassName` and `contentContainerStyle`; an explicit
 * `paddingTop` in `contentContainerStyle` overrides the automatic offset.
 */
export const MosaicScrollView = forwardRef<
  ScrollViewInstance,
  MosaicScrollViewProps
>(function MosaicScrollView(
  { contentContainerStyle, headerSpacing = 8, ...props },
  ref,
) {
  const headerHeight = useScreenHeaderHeight();

  return (
    <ScrollView
      ref={ref}
      {...props}
      contentContainerStyle={[
        { paddingTop: headerHeight + headerSpacing },
        contentContainerStyle,
      ]}
    />
  );
});
