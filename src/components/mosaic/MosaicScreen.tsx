import { forwardRef, type ComponentRef, type ReactNode } from 'react';
import { View } from 'react-native';

import { CONTENT_MAX_WIDTH } from '@/theme/breakpoints';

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
 * content actually starts: MosaicScreenHeader carries it for fixed headers,
 * and each scroller (page ScrollView, RecordsStream's FlashList) puts it on
 * its content container so content can scroll under the status bar.
 */
export const MosaicScreen = forwardRef<
  ComponentRef<typeof View>,
  MosaicScreenProps
>(function MosaicScreen({ children, contained = false, className }, ref) {
  return (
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
  );
});
