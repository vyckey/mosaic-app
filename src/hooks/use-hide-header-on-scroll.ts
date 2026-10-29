import { useCallback, useRef, useState } from 'react';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

/** Directional travel (pt) required before the header toggles. */
export const DEFAULT_HIDE_HEADER_THRESHOLD = 16;

export interface UseHideHeaderOnScrollOptions {
  /**
   * Directional travel in pt before the header toggles. Opposite-direction
   * jitter discards the accumulated travel, so a resting finger cannot flicker
   * the header. Defaults to {@link DEFAULT_HIDE_HEADER_THRESHOLD} (16pt).
   */
  threshold?: number;
}

export interface UseHideHeaderOnScrollResult {
  /** Pass to `MosaicScreenHeader`'s `visible` prop. */
  headerVisible: boolean;
  /** Pass to `MosaicScrollView`'s `onScroll` prop. */
  scrollHandler: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
  /**
   * Show the header immediately and re-seed the scroll baseline. Call it when
   * the page under the header changes so the new page starts with its bar
   * visible, even if its scroll offset is non-zero.
   */
  showHeader: () => void;
}

/**
 * Fades a floating `MosaicScreenHeader` out while the page scrolls down
 * (content offset grows) and back in while it scrolls up (content offset
 * shrinks). Near the top of the page — including iOS rubber-band overscroll
 * above it — the header is always visible.
 *
 * The hook owns only the direction state: attach `scrollHandler` to the
 * `MosaicScrollView` below the header and feed `headerVisible` back to the
 * header. `MosaicScrollView` already defaults `scrollEventThrottle` to 16ms,
 * so no extra wiring is needed. Call `showHeader` whenever the content under
 * the header changes — e.g. a pager page turn — so the bar is visible again
 * and the next scroll event only seeds the baseline instead of being compared
 * against the old page's offset.
 *
 * @example
 * const { headerVisible, scrollHandler } = useHideHeaderOnScroll();
 * return (
 *   <MosaicScreen>
 *     <MosaicScreenHeader title="Title" visible={headerVisible} />
 *     <MosaicScrollView onScroll={scrollHandler}>...</MosaicScrollView>
 *   </MosaicScreen>
 * );
 */
export function useHideHeaderOnScroll(
  options: UseHideHeaderOnScrollOptions = {},
): UseHideHeaderOnScrollResult {
  const { threshold = DEFAULT_HIDE_HEADER_THRESHOLD } = options;
  const [headerVisible, setHeaderVisible] = useState(true);
  // Mirror the latest state in refs so the scroll callback can stay stable
  // and only trigger a render when the visible state actually flips.
  const visibleRef = useRef(true);
  // `null` after a reset: the next event only seeds the baseline, because the
  // new content may already be scrolled.
  const lastOffsetYRef = useRef<number | null>(0);
  const travelRef = useRef(0);

  const setVisible = useCallback((visible: boolean) => {
    if (visibleRef.current === visible) {
      return;
    }
    visibleRef.current = visible;
    setHeaderVisible(visible);
  }, []);

  const showHeader = useCallback(() => {
    travelRef.current = 0;
    lastOffsetYRef.current = null;
    setVisible(true);
  }, [setVisible]);

  const scrollHandler = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const offsetY = event.nativeEvent.contentOffset.y;
      const lastOffsetY = lastOffsetYRef.current;
      lastOffsetYRef.current = offsetY;

      // At or above the top of the page (including bounce/overscroll), the
      // header is always shown; clear any pending travel.
      if (offsetY <= 0) {
        travelRef.current = 0;
        setVisible(true);
        return;
      }

      // First event after `showHeader` seeds only the new content's offset.
      if (lastOffsetY === null) {
        travelRef.current = 0;
        return;
      }

      const delta = offsetY - lastOffsetY;
      if (delta === 0) {
        return;
      }

      // Reversing direction discards the opposite travel, so tiny back-and-forth
      // jitter at rest cannot accumulate into a toggle.
      if ((delta > 0) !== (travelRef.current > 0)) {
        travelRef.current = 0;
      }
      travelRef.current += delta;

      if (travelRef.current >= threshold) {
        travelRef.current = 0;
        setVisible(false);
      } else if (travelRef.current <= -threshold) {
        travelRef.current = 0;
        setVisible(true);
      }
    },
    [setVisible, threshold],
  );

  return { headerVisible, scrollHandler, showHeader };
}
