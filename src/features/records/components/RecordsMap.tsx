import type { ReactNode } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';

import {
  MosaicScreen,
  MosaicStat,
  MosaicStatGrid,
  MosaicText,
} from '@/components/mosaic';
import { useSplitScreen } from '@/hooks/use-layout';
import { useI18n } from '@/i18n/useI18n';
import { CONTENT_MAX_WIDTH, splitPaneWidth } from '@/theme/breakpoints';

import { mockFeaturedLocationRecords, mockMapData } from '../mock';
import { RecordsPageScroll } from './RecordsPageScroll';
import { RecordsStream } from './RecordsStream';

interface RecordsMapProps {
  /**
   * Page chrome (search bar + view switcher). It rides above the map in
   * the stacked phone layout and moves into the left pane of the
   * wide-window split (docs/responsive.md §3.2.6).
   */
  header?: ReactNode;
}

export function RecordsMap({ header }: RecordsMapProps) {
  const { t } = useI18n();
  // ≥768: header + map/stats left, featured-location list right (left pane
  // width = min(760 content column, 40% of the window) — the list keeps ≥60%)
  const split = useSplitScreen();
  const { width } = useWindowDimensions();
  const paneWidth = splitPaneWidth(width, { ratio: 0.4, max: CONTENT_MAX_WIDTH });
  const featured = mockMapData.locations.find(
    (loc) => loc.id === mockMapData.featuredLocationId,
  );

  // Left half of the split: the map itself plus the footprint stats
  const mapPane = (
    <View className="gap-4">
      <View className="h-[260px] overflow-hidden rounded-lg bg-background-muted">
        {mockMapData.locations.map((location) => (
          <Pressable
            key={location.id}
            onPress={() => {
              // TODO: open location detail
              console.log('location:', location.name);
            }}
            className="absolute rounded-full bg-accent-clay-strong px-2.5 py-1.5"
            style={{
              left: location.left,
              top: location.top,
            }}
          >
            {/* No theme tone for "on clay": raw white wins over the default
                `text-text` tone by utility order */}
            <MosaicText variant="tiny" className="text-white">
              {location.name} · {location.count}
            </MosaicText>
          </Pressable>
        ))}
      </View>

      {/* Flat stats row on the page canvas (no card chrome);
          MosaicStat blocks carry their own muted surface */}
      <View>
        <MosaicStatGrid>
          <MosaicStat
            value={String(mockMapData.cities)}
            label={t('records.cities')}
          />
          <MosaicStat
            value={String(mockMapData.countries)}
            label={t('records.countries')}
          />
          <MosaicStat
            value={String(mockMapData.footprints)}
            label={t('records.footprints')}
          />
        </MosaicStatGrid>
      </View>
    </View>
  );

  // Right half of the split: featured location records (flat section,
  // entries share the page gutter)
  const featuredListPane = (
    <View>
      <MosaicText variant="body" weight="600">
        {featured
          ? t('records.featuredLocation', {
              name: featured.name,
              count: featured.count,
            })
          : ''}
      </MosaicText>

      <View className="mt-3">
        <RecordsStream records={mockFeaturedLocationRecords} inline />
      </View>
    </View>
  );

  if (split) {
    return (
      <MosaicScreen>
        <View className="flex-1 flex-row">
          {/* Left pane: chrome + map, hairline-divided like MosaicSplitView */}
          <View
            style={{ width: paneWidth }}
            className="shrink-0 border-r border-border bg-background"
          >
            <RecordsPageScroll>
              {header}
              <View className="mt-4">{mapPane}</View>
            </RecordsPageScroll>
          </View>
          {/* Right pane: the featured location's records */}
          <View className="min-w-0 flex-1">
            <RecordsPageScroll>
              <View className="mt-4">{featuredListPane}</View>
            </RecordsPageScroll>
          </View>
        </View>
      </MosaicScreen>
    );
  }

  // Phone path: one scroller, stacked exactly as before
  return (
    <MosaicScreen>
      <RecordsPageScroll>
        {header}
        <View className="mt-4">
          <View className="gap-4">
            {mapPane}
            {featuredListPane}
          </View>
        </View>
      </RecordsPageScroll>
    </MosaicScreen>
  );
}
