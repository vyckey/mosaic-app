import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { MosaicChipGroup, MosaicScreen } from '@/components/mosaic';
import { MosaicSearchBar } from '@/components/mosaic/MosaicSearchBar';
import { useI18n } from '@/i18n/useI18n';

import { mockCategories, mockMosaicRecords } from '../mock';
import type { RecordsView } from '../types';
import { RecordsCalendar } from './RecordsCalendar';
import { RecordsCategories } from './RecordsCategories';
import { RecordsMap } from './RecordsMap';
import { RecordsPageScroll } from './RecordsPageScroll';
import { RecordsStream } from './RecordsStream';

/**
 * The records list screen (stream / calendar / map / category views).
 *
 * Rendered by the records tab via `RecordsScreen` — a full-bleed page in
 * every window size. The calendar and map views self-arrange: stacked on
 * phones, a 50/50 left (calendar/map) + right (list) split on ≥768 windows,
 * with this header slot handed over to their left pane
 * (docs/responsive.md §3.2.6).
 */
export function RecordsMasterPane() {
  const { t } = useI18n();
  const [view, setView] = useState<RecordsView>('stream');

  const viewSwitcher = (
    <MosaicChipGroup
      options={[
        { value: 'stream', label: t('records.stream') },
        { value: 'calendar', label: t('records.calendar') },
        { value: 'map', label: t('records.map') },
        { value: 'category', label: t('records.category') },
        { value: 'statistics', label: t('records.statistics') },
      ]}
      value={view}
      onChange={(value) => {
        if (value === 'statistics') {
          router.push('/records/statistics');
          return;
        }
        setView(value as RecordsView);
      }}
      scrollable
    />
  );

  if (view === 'stream') {
    // Stream view: the FlashList IS the page scroller (a virtualized list
    // cannot live inside MosaicScreen's ScrollView), so the search bar and
    // view switcher ride in its header instead.
    return (
      <View className="flex-1 bg-background">
        <RecordsStream
          records={mockMosaicRecords}
          header={
            <>
              <MosaicSearchBar
                placeholder={t('search.placeholder')}
                onPress={() => router.push('/search')}
              />
              <View className="mt-3">{viewSwitcher}</View>
            </>
          }
        />
      </View>
    );
  }

  // Page chrome shared by every non-stream view. The calendar/map views
  // receive it as a slot so they can move it into their left split pane on
  // wide windows; the category view keeps it on the page itself.
  const header = (
    <>
      <MosaicSearchBar
        placeholder={t('search.placeholder')}
        onPress={() => router.push('/search')}
      />

      <View className="mt-3">{viewSwitcher}</View>
    </>
  );

  if (view === 'calendar') {
    return <RecordsCalendar header={header} />;
  }

  if (view === 'map') {
    return <RecordsMap header={header} />;
  }

  // Category view (and any future non-split view): plain ScrollView page —
  // the scroller owns the top inset and pb-40 clears the floating capsule.
  return (
    <MosaicScreen>
      <RecordsPageScroll>
        {header}

        <View className="mt-4">
          <RecordsCategories categories={mockCategories} />
        </View>
      </RecordsPageScroll>
    </MosaicScreen>
  );
}
