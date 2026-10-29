import { ScrollView, View } from 'react-native';

import {
  MosaicCard,
  MosaicImage,
  MosaicText,
} from '@/components/mosaic';
import { useColumns } from '@/hooks/use-layout';

import type { RecommendedFragment } from '../types';

interface DiscoverTabProps {
  fragments: RecommendedFragment[];
  onPress?: (fragment: RecommendedFragment) => void;
}

/** Responsive column count: 2 on phones, 3 on medium windows, 4 on expanded. */
const COLUMN_SPEC = { compact: 2, medium: 3, expanded: 4 } as const;

/**
 * Rough relative height estimate for balancing the two waterfall columns.
 *
 * Only the comparison matters (not the absolute number): photo cards grow with
 * the inverse of their aspect ratio, and longer text adds estimated lines.
 */
function estimateCardHeight(fragment: RecommendedFragment): number {
  const imageHeight = fragment.imageUri
    ? 180 / (fragment.imageAspectRatio ?? 1)
    : 0;
  const lineEstimate = Math.ceil(fragment.content.length / 14);
  const textHeight = 64 + lineEstimate * 24 + (fragment.emoji ? 8 : 0);
  return imageHeight + textHeight;
}

/**
 * Greedy masonry split: walk the ranked fragments in order and append each to
 * whichever column is currently shortest, so card order left-to-right still
 * reflects the recommendation ranking while the columns stay roughly even.
 */
function splitIntoColumns(
  fragments: readonly RecommendedFragment[],
  columnCount: number,
): RecommendedFragment[][] {
  const columns: RecommendedFragment[][] = Array.from(
    { length: columnCount },
    () => [],
  );
  const heights = new Array<number>(columnCount).fill(0);

  for (const fragment of fragments) {
    let shortestIndex = 0;
    for (let index = 1; index < columnCount; index += 1) {
      if (heights[index] < heights[shortestIndex]) {
        shortestIndex = index;
      }
    }
    columns[shortestIndex].push(fragment);
    heights[shortestIndex] += estimateCardHeight(fragment);
  }

  return columns;
}

function WaterfallCard({
  fragment,
  onPress,
}: {
  fragment: RecommendedFragment;
  onPress?: (fragment: RecommendedFragment) => void;
}) {
  return (
    <MosaicCard
      padded="none"
      elevation="flat"
      radius="sm"
      // `padded="none"` gives the card no inner padding, so the photo can sit
      // flush against its border on all sides.
      className="overflow-hidden"
      onPress={onPress ? () => onPress(fragment) : undefined}
      accessibilityLabel={fragment.content}
    >
      {fragment.imageUri && (
        <MosaicImage
          source={{ uri: fragment.imageUri }}
          width="100%"
          aspectRatio={fragment.imageAspectRatio ?? 1}
          radius={0}
        />
      )}

      <View className="gap-1 px-3 pt-2 pb-4">
        <MosaicText variant="caption" weight="500">
          {fragment.content}
        </MosaicText>
        <MosaicText variant="tiny" tone="text-muted" numberOfLines={1}>
          {fragment.emoji ? `${fragment.emoji} ` : ''}
          {fragment.type} · {fragment.time}
        </MosaicText>
      </View>
    </MosaicCard>
  );
}

/**
 * Recommended fragments in a responsive masonry grid (2–4 columns). Cards
 * come in ranked by the recommendation score (never by time) and are balanced
 * across columns by their estimated height so every column ends at roughly the
 * same place. Owns the discover tab's page scroller.
 */
export function DiscoverTab({ fragments, onPress }: DiscoverTabProps) {
  const columnCount = useColumns(COLUMN_SPEC);
  const columns = splitIntoColumns(fragments, columnCount);

  return (
    <ScrollView
      className="flex-1"
      contentContainerClassName="px-3 pb-40"
      showsVerticalScrollIndicator={false}
    >
      <View className="flex-row items-start gap-1.5">
        {columns.map((column, columnIndex) => (
          <View key={columnIndex} className="flex-1 gap-1.5">
            {column.map((fragment) => (
              <WaterfallCard
                key={fragment.id}
                fragment={fragment}
                onPress={onPress}
              />
            ))}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}
