import { forwardRef, type ComponentRef, type ReactNode } from 'react';
import { View } from 'react-native';

import { useWindowClass } from '@/hooks/use-layout';
import { useTheme } from '@/hooks/use-theme';

import { MosaicCard, type MosaicCardProps } from './MosaicCard';
import { MosaicImage, type MosaicImageProps } from './MosaicImage';
import { MosaicText } from './MosaicText';

export type MosaicMediaCardPosition = 'top' | 'left' | 'right';

export interface MosaicMediaCardProps {
  /** Optional image source forwarded to `MosaicImage` */
  image?: MosaicImageProps['source'];
  /** Image box ratio (width / height); defaults to 4:3 */
  imageAspectRatio?: number;
  /**
   * Where the image sits in the wide layout; defaults to `left`.
   * `top` stacks it above the copy. Compact windows always stack the image
   * above the copy and ignore this prop.
   */
  imagePosition?: MosaicMediaCardPosition;
  /** Accessible name for the image, e.g. a short description of the photo */
  imageAccessibilityLabel?: string;
  /** The card's paragraph — a single block of copy */
  content: string;
  /**
   * Generic metadata line (for example a caller-composed "date · place").
   * Business details stay out of this presentational component.
   */
  meta?: string;
  /** Optional final slot below the metadata (buttons, chips, links…) */
  footer?: ReactNode;
  /**
   * Card corner radius; defaults to the MosaicCard default, `lg` (16px).
   * The image wrapper follows the same radius so card and image stay aligned.
   */
  radius?: MosaicCardProps['radius'];
  /** Card surface tone; defaults to `default` */
  tone?: MosaicCardProps['tone'];
  /** Card shadow tier; defaults to `raised` */
  elevation?: MosaicCardProps['elevation'];
  /** Makes the whole card tappable */
  onPress?: () => void;
  /** Explicit press label; falls back to `content` */
  accessibilityLabel?: string;
  className?: string;
  testID?: string;
}

/**
 * MosaicMediaCard — an editorial card with an optional image, a paragraph,
 * a generic metadata line and an optional footer.
 *
 * Compact (<600pt):
 * ```
 * ┌──────────────────────┐
 * │        image         │
 * │   paragraph copy     │
 * │        metadata      │
 * │        footer        │
 * └──────────────────────┘
 * ```
 * From the medium window class up (≥600pt), `imagePosition` controls the
 * image: `left` / `right` turn the card into a row (image takes 40% of the
 * card, the copy column fills the rest), while `top` keeps the compact stack.
 * Left/right only flip visual placement; source and reading order stay the
 * same. In a side-image row, the copy + metadata group sits at the top and an
 * optional footer is pushed to the bottom of the copy column. When no image is
 * supplied the media column is skipped entirely:
 * compact and wide cards both show the copy, metadata and footer full-width.
 *
 * Breakpoints come from `useWindowClass` (docs/responsive.md §2), so the card
 * follows window resizes and rotation; it never checks device model or
 * orientation itself.
 */
export const MosaicMediaCard = forwardRef<
  ComponentRef<typeof MosaicCard>,
  MosaicMediaCardProps
>(function MosaicMediaCard(
  {
    image,
    imageAspectRatio = 4 / 3,
    imagePosition = 'left',
    imageAccessibilityLabel,
    content,
    meta,
    footer,
    radius,
    tone = 'default',
    elevation = 'raised',
    onPress,
    accessibilityLabel,
    className,
    testID,
  },
  ref,
) {
  const theme = useTheme();
  const isWide = useWindowClass() !== 'compact';
  const isImageLeft = imagePosition === 'left';
  // Without an image there is no media column to place, so skip the wide row
  // instead of leaving an empty 40% gap.
  const hasImage = image != null;
  // On wide windows, `top` opts back into the stacked compact layout.
  const isRow = isWide && hasImage && imagePosition !== 'top';
  const resolvedRadius = radius ?? 'lg';
  const imageRadius =
    typeof resolvedRadius === 'number'
      ? resolvedRadius
      : resolvedRadius === 'none'
        ? 0
        : theme.radius[resolvedRadius];

  const card = (
    <MosaicCard
      ref={ref}
      testID={testID}
      radius={radius}
      tone={tone}
      elevation={elevation}
      onPress={onPress}
      accessibilityLabel={onPress ? (accessibilityLabel ?? content) : undefined}
      className={[
        'gap-4',
        isRow
          ? isImageLeft
            ? 'flex-row'
            : 'flex-row-reverse'
          : 'flex-col',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {/* The inner wrapper clips the image's corners to the card radius without
          applying `overflow-hidden` to the card itself (which would clip its
          shadow). */}
      {hasImage && (
        <View
          accessible={imageAccessibilityLabel !== undefined}
          accessibilityRole={imageAccessibilityLabel ? 'image' : undefined}
          accessibilityLabel={imageAccessibilityLabel}
          className={[
            'overflow-hidden',
            isRow ? 'w-2/5 shrink-0' : 'w-full',
          ].join(' ')}
          style={{ borderRadius: imageRadius }}
        >
          <MosaicImage
            source={image}
            aspectRatio={imageAspectRatio}
            radius={0}
          />
        </View>
      )}

      <View
        className={[
          'gap-4',
          isRow && 'min-w-0 flex-1 justify-between',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        <View className="gap-3">
          <MosaicText
            variant="body"
            style={{ lineHeight: theme.typography.body.lineHeight }}
          >
            {content}
          </MosaicText>

          {meta ? (
            <MosaicText
              variant="tiny"
              tone="text-muted"
              style={{ lineHeight: theme.typography.tiny.lineHeight }}
            >
              {meta}
            </MosaicText>
          ) : null}
        </View>

        {footer != null && <View>{footer}</View>}
      </View>
    </MosaicCard>
  );

  return card;
});
