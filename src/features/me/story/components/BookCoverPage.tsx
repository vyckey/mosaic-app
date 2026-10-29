import { ChevronRight } from 'lucide-react-native';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  MosaicIcon,
  MosaicImage,
  MosaicPressable,
  MosaicText,
} from '@/components/mosaic';
import { useTheme } from '@/hooks/use-theme';

export interface BookCoverPageProps {
  /** Full-bleed jacket image (never a user photo — doc §2.3) */
  coverUri: string;
  /** Already-localized “点击翻开” guide label */
  openHint: string;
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
 * The whole page is the tap target; a small translucent pill at the foot
 * hints that there is somewhere to go. The pill is not pressable itself —
 * it sits inside the page pressable, which keeps a single gesture surface
 * and avoids the nested-pressable trap where the inner view wins.
 */
export function BookCoverPage({ coverUri, openHint, onOpen }: BookCoverPageProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <MosaicPressable
      onPress={onOpen}
      accessibilityRole="button"
      accessibilityLabel={openHint}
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

      {/* Open-the-book affordance, floating over the jacket's foot */}
      <View
        className="flex-1 items-center justify-end"
        style={{ paddingBottom: insets.bottom + 24 }}
      >
        <View
          className="flex-row items-center gap-1.5 rounded-full px-5 py-2.5"
          // Alpha appended to the token: the pill stays legible over an
          // arbitrary photograph without inventing a fixed color.
          style={{ backgroundColor: `${theme.colors.background}E6` }}
        >
          <MosaicText variant="caption" tone="text-muted">
            {openHint}
          </MosaicText>
          <MosaicIcon as={ChevronRight} size="sm" tone="text-muted" />
        </View>
      </View>
    </MosaicPressable>
  );
}
