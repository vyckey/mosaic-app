import {
  createContext,
  forwardRef,
  useContext,
  useMemo,
  useState,
  type ComponentRef,
  type ReactNode,
} from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CONTENT_MAX_WIDTH } from '@/theme/breakpoints';

/** Fallback bar height (without the top safe-area inset) before measurement. */
const HEADER_BAR_HEIGHT = 48;

interface MosaicScreenHeaderLayout {
  height: number;
  setHeight: (height: number | null) => void;
}

const MosaicScreenHeaderLayoutContext =
  createContext<MosaicScreenHeaderLayout | null>(null);

/**
 * Height of the screen's floating `MosaicScreenHeader`, including the top
 * safe-area inset. Scrollers use this as their top content padding so content
 * starts below the header while still being able to scroll underneath it.
 */
export function useScreenHeaderHeight(): number {
  const layout = useContext(MosaicScreenHeaderLayoutContext);
  const insets = useSafeAreaInsets();
  return layout?.height ?? insets.top + HEADER_BAR_HEIGHT;
}

/** Internal registration hook used by `MosaicScreenHeader` to report its size. */
export function useSetScreenHeaderHeight():
  | MosaicScreenHeaderLayout['setHeight']
  | undefined {
  return useContext(MosaicScreenHeaderLayoutContext)?.setHeight;
}

export interface MosaicScreenProps {
  children: ReactNode;
  /**
   * Cap the page content (header, scroller, body) at `CONTENT_MAX_WIDTH`
   * (760pt) and center it when the window is wider — long-form pages
   * (detail bodies, settings, story) stay readable instead of stretching a
   * line across a 1200pt tablet, and the header stays aligned with the
   * content it belongs to. The background remains full-bleed. Off by
   * default: lists and grids want the full width.
   */
  contained?: boolean;
  className?: string;
}

/**
 * Outermost page boundary: a full-bleed opaque canvas. Pages compose their own
 * header / scroller / body inside it.
 *
 * Liquid-glass theme: the canvas must stay opaque (`bg-background`) — floating
 * glass layers (tab bar capsule, header buttons) blur-sample this content. A
 * transparent screen would expose the window background and make the glass look
 * invisible/white.
 *
 * The top safe area is NOT the frame's job — each surface owns it where the
 * content actually starts: the floating MosaicScreenHeader carries it, and
 * each scroller offsets its content via `MosaicScrollView` (or
 * `useScreenHeaderHeight` for custom layouts) or by the safe-area inset when
 * the page renders its own header, so content can scroll under the status bar.
 */
export const MosaicScreen = forwardRef<
  ComponentRef<typeof View>,
  MosaicScreenProps
>(function MosaicScreen({ children, contained = false, className }, ref) {
  const insets = useSafeAreaInsets();
  const [headerHeight, setHeaderHeight] = useState<number | null>(null);
  const headerLayout = useMemo<MosaicScreenHeaderLayout>(
    () => ({
      height: headerHeight ?? insets.top + HEADER_BAR_HEIGHT,
      setHeight: setHeaderHeight,
    }),
    [headerHeight, insets.top],
  );

  return (
    <MosaicScreenHeaderLayoutContext.Provider value={headerLayout}>
      <View
        ref={ref}
        className={['flex-1 bg-background', className].filter(Boolean).join(' ')}
      >
        {contained ? (
          // Centered readable column: the outer canvas keeps the full-bleed
          // background, the inner wrapper caps and centers the page content.
          // maxWidth alone is enough — narrower windows are unaffected.
          <View
            style={{
              flex: 1,
              width: '100%',
              maxWidth: CONTENT_MAX_WIDTH,
              alignSelf: 'center',
            }}
          >
            {children}
          </View>
        ) : (
          children
        )}
      </View>
    </MosaicScreenHeaderLayoutContext.Provider>
  );
});
