import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MosaicImage, MosaicPressable, MosaicText } from '@/components/mosaic';

export interface BookCoverPageProps {
  /** Full-bleed jacket image (never a user photo — doc §2.3) */
  coverUri: string;
  /** Already-localized cover title */
  title: string;
  /** Already-localized cover subtitle */
  subtitle: string;
  /** Already-localized “已记录 N 个生活片段” stat line */
  recordsLabel: string;
  /** Already-localized “N 个章节” stat line */
  chaptersLabel: string;
  /** Already-localized “点击翻开” guide label; omit to hide the affordance */
  openHint?: string;
  /** Turn the cover and land on the preface page */
  onOpen: () => void;
}

/**
 * Page 1 of the book: the jacket, full bleed, chromeless.
 *
 * The image runs edge to edge — under the status bar, no gutter, no rounded
 * corners, and with **no header**: this is the one page in the book that
 * shows nothing but the cover, exactly like holding a closed book up. The
 * header returns as soon as the reader turns past it (the parent unmounts
 * `MosaicScreenHeader` while this page is on screen).
 *
 * Composition, top to bottom:
 * - the title block is centered directly on the jacket — no plate, no
 *   border, nothing between the type and the photograph;
 * - the footer is one `justify-between` row: stat lines (records ·
 *   chapters) on the left, the “点击翻开” affordance on the right — when a
 *   hint is passed — sitting at the very bottom of the page.
 *
 * The whole page is the tap target; neither the title nor the footer row
 * is pressable itself — they sit inside the page pressable, which keeps a
 * single gesture surface and avoids the nested-pressable trap where the
 * inner view wins.
 */
export function BookCoverPage({
  coverUri,
  title,
  subtitle,
  recordsLabel,
  chaptersLabel,
  openHint,
  onOpen,
}: BookCoverPageProps) {
  const insets = useSafeAreaInsets();

  // The cover is deliberately chromeless — no header, no button — so the
  // open affordance is the only thing that says "this page is tappable".
  // A slow side-to-side drift (a dozen pixels, yoyo, forever) reads as "go
  // in" without competing with the jacket; it is a pure transform, so
  // nothing reflows while it runs.
  const hintPulse = useSharedValue(0);

  useEffect(() => {
    // Nothing to animate when the affordance is hidden — skip the loop
    // instead of spinning a shared value no view consumes.
    if (!openHint) return;

    hintPulse.value = withRepeat(
      withTiming(1, { duration: 900, easing: Easing.inOut(Easing.quad) }),
      -1, // loop for as long as the cover stays mounted
      true, // yoyo: ease back instead of snapping to the start
    );
    return () => cancelAnimation(hintPulse);
  }, [hintPulse, openHint]);

  // Map the 0→1 progress onto −6…+6 pt so the hint starts centered and
  // sways an equal distance both ways; opacity rides the same progress in
  // the opposite sense — dimmest at the left extreme, fully bright as it
  // drifts right, toward the direction the tap sends you.
  const hintPulseStyle = useAnimatedStyle(() => ({
    opacity: 0.55 + hintPulse.value * 0.45,
    transform: [{ translateX: (hintPulse.value - 0.5) * 12 }],
  }));

  return (
    <MosaicPressable
      onPress={onOpen}
      accessibilityRole="button"
      accessibilityLabel={title}
      className="flex-1"
    >
      {/* Full-bleed jacket: zero radius, zero gutter — the image *is* the
          page. `radius={0}` because MosaicImage's default token rounds it. */}
      <View className="absolute inset-0">
        <MosaicImage
          source={{ uri: coverUri }}
          width="100%"
          height="100%"
          radius={0}
          contentFit="cover"
        />
      </View>

      {/* Title, centered directly on the jacket — absolutely positioned so
          the footer below never nudges it off the screen's true center.
          White, not a theme tone: the jacket art is arbitrary and often
          dark, and the theme has no "text over image" token — the same
          `text-white` call `RecordsMap` and `MemoryOfToday` make (raw
          white wins over any tone by utility order). */}
      <View className="absolute inset-0 items-center justify-center px-page">
        <MosaicText
          variant="headline"
          weight="700"
          className="text-center text-white"
          style={{ fontSize: 34, lineHeight: 42 }}
        >
          {title}
        </MosaicText>
        <MosaicText
          variant="body"
          className="mt-2 text-center text-white"
          style={{ lineHeight: 24 }}
        >
          {subtitle}
        </MosaicText>
      </View>

      {/* Foot of the page: stats left, open affordance right */}
      <View
        className="flex-1 items-center justify-end px-page"
        style={{ paddingBottom: insets.bottom + 24 }}
      >
        <View className="w-full flex-row items-center justify-between gap-3">
          <View className="flex-row flex-wrap items-center gap-x-4 gap-y-1">
            <MosaicText variant="caption" className="text-white">
              {recordsLabel} · {chaptersLabel}
            </MosaicText>
          </View>

          {/* Tap anywhere turns the page; this only says so — drifting
              side to side (and breathing in opacity) so it still reads as
              an affordance over a static jacket. Hidden entirely when no
              `openHint` is passed. */}
          {openHint && (
            <Animated.View style={hintPulseStyle}>
              <View className="flex-row items-center gap-1.5">
                <MosaicText variant="body" className="text-white">
                  {openHint}
                </MosaicText>
                {/* Plain ASCII arrow, not a chevron glyph: it reads as
                    "go in" the way a terminal prompt does */}
                <MosaicText variant="body" className="text-white">
                  {'→'}
                </MosaicText>
              </View>
            </Animated.View>
          )}
        </View>
      </View>
    </MosaicPressable>
  );
}
