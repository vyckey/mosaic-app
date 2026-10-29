import { forwardRef, type ComponentRef } from 'react';
import type { ImageSourcePropType } from 'react-native';
import { Image, View } from 'react-native';
import { User } from 'lucide-react-native';

import { Icon } from '@/components/ui/icon';

export type MosaicAvatarSize = 'sm' | 'md' | 'lg' | 'xl';

export interface MosaicAvatarProps {
  /**
   * Avatar image. When absent a neutral person glyph is rendered instead —
   * the logged-out state of every profile header.
   */
  source?: ImageSourcePropType | null;
  /** Box / glyph scale; `xl` (96) is the centered Me-page hero */
  size?: MosaicAvatarSize;
  /** Accessible name, e.g. `t('me.avatar')` */
  accessibilityLabel?: string;
  className?: string;
}

/**
 * Disc edge (Tailwind units, static literals so NativeWind can see them)
 * and placeholder-glyph size in points per variant: 40/64/80/96 discs.
 */
const sizeClassName: Record<MosaicAvatarSize, { box: string; glyph: number }> =
  {
    sm: { box: 'h-10 w-10', glyph: 20 },
    md: { box: 'h-16 w-16', glyph: 36 },
    lg: { box: 'h-20 w-20', glyph: 44 },
    xl: { box: 'h-24 w-24', glyph: 56 },
  };

/**
 * Circular avatar disc: a `bg-primary-muted` circle holding either the
 * image (filling the disc) or the placeholder person glyph.
 *
 * Presentational only — press behaviour stays with the caller (wrap in
 * `MosaicPressable` when the avatar is a tappable entry).
 */
export const MosaicAvatar = forwardRef<
  ComponentRef<typeof View>,
  MosaicAvatarProps
>(function MosaicAvatar(
  { source, size = 'md', accessibilityLabel, className },
  ref,
) {
  const { box, glyph } = sizeClassName[size];

  return (
    <View
      ref={ref}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole={accessibilityLabel ? 'image' : undefined}
      className={[
        'items-center justify-center overflow-hidden rounded-full bg-primary-muted',
        box,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {source ? (
        <Image source={source} resizeMode="cover" className="h-full w-full" />
      ) : (
        // Numeric size keeps the glyph deterministic: string sizes resolve
        // through the icon style variants, which a className cannot beat.
        <Icon as={User} size={glyph} className="text-text-muted" />
      )}
    </View>
  );
});
