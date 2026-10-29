import { ChevronRight, Sparkles } from 'lucide-react-native';
import { forwardRef, type ComponentRef, type ReactNode } from 'react';
import { View } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

import { MosaicCard, type MosaicCardTone } from './MosaicCard';
import { MosaicIcon } from './MosaicIcon';
import { MosaicPressable } from './MosaicPressable';
import { MosaicText, type MosaicTextVariant } from './MosaicText';

export interface MosaicAICardProps {
  /** Optional header title, rendered as a `MosaicText` in `titleVariant` */
  title?: string;
  /** Title size — a small caption is the AI-card default */
  titleVariant?: MosaicTextVariant;
  /** Render the Sparkles mark in front of the title — the "AI wrote this" cue */
  sparkles?: boolean;
  /** Body copy: one paragraph, or several when an array is passed */
  content?: string | string[];
  /** Bottom slot (buttons, chips…) pinned under the content */
  footer?: ReactNode;
  /** Card tone; `insight` — the 4px accent bar — is the AI default */
  tone?: MosaicCardTone;
  /** Makes the whole card tappable and shows a chevron in the header */
  onPress?: () => void;
  /** Explicit press label; falls back to the title */
  accessibilityLabel?: string;
  className?: string;
}

/**
 * The app's shared AI card: optional header (Sparkles mark + title), the
 * body copy, and an optional footer pinned at the bottom — one shape for
 * every AI-authored block (home insight, statistics summary, portrait
 * understanding / chat entries).
 *
 * Typography is owned by the card: the title renders in `titleVariant`
 * (default `caption`, weight 600) and the body always as muted `body`
 * copy, both carrying the theme token's line height so multi-line text
 * never collapses. The whole card becomes pressable only when `onPress`
 * is given; the footer keeps its own targets (buttons/chips) and is
 * untouched by the card-level press.
 */
export const MosaicAICard = forwardRef<
  ComponentRef<typeof MosaicCard> | ComponentRef<typeof MosaicPressable>,
  MosaicAICardProps
>(function MosaicAICard(
  {
    title,
    titleVariant = 'caption',
    sparkles = false,
    content,
    footer,
    tone = 'insight',
    onPress,
    accessibilityLabel,
    className,
  },
  ref,
) {
  const theme = useTheme();

  const hasHeader = sparkles || title !== undefined;
  const paragraphs =
    content === undefined ? [] : Array.isArray(content) ? content : [content];

  const card = (
    <MosaicCard
      // Without onPress the card is the root and takes the forwarded ref;
      // with onPress the MosaicPressable wrapper below is the root instead.
      ref={onPress ? undefined : ref}
      tone={tone}
      className={className}
    >
      {hasHeader && (
        <View className="flex-row items-center gap-2">
          {sparkles && <MosaicIcon as={Sparkles} size="sm" tone="primary" />}

          {title !== undefined && (
            // Flex-1 keeps the chevron pinned right when the title wraps
            <View className="min-w-0 flex-1">
              <MosaicText
                variant={titleVariant}
                weight="600"
                style={{
                  lineHeight: theme.typography[titleVariant].lineHeight,
                }}
              >
                {title}
              </MosaicText>
            </View>
          )}

          {onPress && (
            <MosaicIcon as={ChevronRight} size="sm" tone="text-muted" />
          )}
        </View>
      )}

      {paragraphs.length > 0 && (
        <View
          className={[hasHeader && 'mt-2', 'gap-3']
            .filter(Boolean)
            .join(' ')}
        >
          {paragraphs.map((paragraph, index) => (
            <MosaicText
              key={index}
              variant="body"
              tone="text-muted"
              style={{ lineHeight: theme.typography.body.lineHeight }}
            >
              {paragraph}
            </MosaicText>
          ))}
        </View>
      )}

      {footer != null && <View className="mt-4">{footer}</View>}
    </MosaicCard>
  );

  if (!onPress) {
    return card;
  }

  return (
    <MosaicPressable
      ref={ref}
      onPress={onPress}
      accessibilityLabel={accessibilityLabel ?? title}
    >
      {card}
    </MosaicPressable>
  );
});
