import { View } from 'react-native';

import { MosaicChip, MosaicPressable, MosaicText } from '@/components/mosaic';

export interface BookContentsRowProps {
  /** Two-digit chapter number (`01`) — the TOC's structural marker */
  number: string;
  title: string;
  /** One-line summary under the title */
  subtitle: string;
  /** Year range line, already localized (`1998 — 2014` / `2025 — 至今`) */
  range: string;
  /** Localized “正在经历” accent chip; shown only for the ongoing chapter */
  currentLabel?: string;
  /** Marks the row the reader is currently parked on */
  active?: boolean;
  onPress: () => void;
}

/**
 * One row of the book's table of contents.
 *
 * Deliberately slimmer than the old dashboard-style row: number → title →
 * subtitle → year range, nothing else. Keywords and evidence counts moved to
 * the chapter's own opening page, so the contents page reads like a real
 * book contents rather than a stats list.
 */
export function BookContentsRow({
  number,
  title,
  subtitle,
  range,
  currentLabel,
  active = false,
  onPress,
}: BookContentsRowProps) {
  return (
    <MosaicPressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      accessibilityLabel={title}
      className="flex-row items-start gap-4 border-b border-border py-6"
    >
      <MosaicText
        variant="caption"
        tone={active ? 'primary' : 'text-subtle'}
        weight="600"
        className="w-6 pt-0.5"
      >
        {number}
      </MosaicText>

      <View className="min-w-0 flex-1">
        <MosaicText
          variant="title"
          weight="600"
          tone={active ? 'primary' : 'text'}
          style={{ lineHeight: 26 }}
          numberOfLines={1}
        >
          {title}
        </MosaicText>

        <MosaicText
          variant="caption"
          tone="text-muted"
          className="mt-2"
          style={{ lineHeight: 20 }}
          numberOfLines={2}
        >
          {subtitle}
        </MosaicText>

        <View className="mt-6 flex-row flex-wrap items-center gap-2">
          <MosaicText variant="tiny" tone="text-subtle">
            {range}
          </MosaicText>
          {currentLabel && <MosaicChip label={currentLabel} size="sm" />}
        </View>
      </View>

    </MosaicPressable>
  );
}
