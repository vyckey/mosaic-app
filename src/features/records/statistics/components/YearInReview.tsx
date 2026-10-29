import { Star } from 'lucide-react-native';
import { View } from 'react-native';

import { MosaicIcon, MosaicImage, MosaicText } from '@/components/mosaic';

export interface YearInReviewProps {
  title: string;
  summary: string;
  records: string;
  recordsLabel: string;
  /** Formatted change caption, e.g. `↑ 12%`. */
  change?: string;
  changeTone?: 'success' | 'danger' | 'text-muted';
  /** Comparison caption, e.g. `vs 2024`. */
  compareLabel?: string;
  photos: readonly string[];
}

/**
 * Year-only cover block: three memories plus the year's record total.
 *
 * Renders plain content with no card frame of its own — it sits at the top
 * of the Records card, which owns the border, padding and shadow (a nested
 * card would double the frame).
 */
export function YearInReview({
  title,
  summary,
  records,
  recordsLabel,
  change,
  changeTone = 'success',
  compareLabel,
  photos,
}: YearInReviewProps) {
  // Fragment, not a wrapper View: the Records card's `gap-5` must space these
  // children directly, the way the other blocks in that card do.
  return (
    <>
      <View className="flex-row items-center gap-2">
        <MosaicIcon as={Star} size="sm" tone="primary" />
        <MosaicText variant="title" tone="text" weight="600">
          {title}
        </MosaicText>
      </View>

      <MosaicText variant="caption" tone="text-muted" className="mt-1">
        {summary}
      </MosaicText>

      <View className="mt-3 flex-row gap-2">
        {photos.slice(0, 3).map((uri, index) => (
          <View key={`${uri}-${index}`} className="flex-1">
            <MosaicImage source={{ uri }} aspectRatio={1} radius="sm" />
          </View>
        ))}

        <View
          className="flex-1 items-center justify-center rounded-md bg-primary-muted px-1"
          style={{ aspectRatio: 1 }}
        >
          <MosaicText
            variant="title"
            tone="text"
            weight="700"
            numberOfLines={1}
          >
            {records}
          </MosaicText>
          <MosaicText
            variant="tiny"
            tone="text-muted"
            className="mt-0.5 text-center"
            numberOfLines={1}
          >
            {recordsLabel}
          </MosaicText>

          {change && (
            <MosaicText
              variant="tiny"
              tone={changeTone}
              weight="600"
              className="mt-1"
            >
              {change}
            </MosaicText>
          )}
          {compareLabel && (
            <MosaicText variant="tiny" tone="text-muted">
              {compareLabel}
            </MosaicText>
          )}
        </View>
      </View>
    </>
  );
}
