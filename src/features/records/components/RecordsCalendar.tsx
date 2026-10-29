import { useMemo, useState, type ReactNode } from 'react';
import { useWindowDimensions, View } from 'react-native';

import { MosaicChipGroup, MosaicScreen, MosaicText } from '@/components/mosaic';
import { useSplitScreen } from '@/hooks/use-layout';
import { useI18n } from '@/i18n/useI18n';
import { CONTENT_MAX_WIDTH, splitPaneWidth } from '@/theme/breakpoints';

import { currentMonth, mockCalendarRecords } from '../mock';
import type { CalendarPhotoShape } from './PhotoCalendar';
import { PhotoCalendar } from './PhotoCalendar';
import { RecordsPageScroll } from './RecordsPageScroll';
import { RecordsStream } from './RecordsStream';

interface RecordsCalendarProps {
  /**
   * Page chrome (search bar + view switcher). It rides above the calendar
   * in the stacked phone layout and moves into the left pane of the
   * wide-window split (docs/responsive.md §3.2.6).
   */
  header?: ReactNode;
}

export function RecordsCalendar({ header }: RecordsCalendarProps) {
  const { t } = useI18n();
  const [selectedDate, setSelectedDate] = useState<Date>(
    new Date(currentMonth.year, currentMonth.month - 1, 30),
  );
  const [photoShape, setPhotoShape] = useState<CalendarPhotoShape>('rounded');
  // ≥768: header + calendar left, selected-day list right (left pane width
  // = min(760 content column, 40% of the window) — the list keeps ≥60%)
  const split = useSplitScreen();
  const { width } = useWindowDimensions();
  const paneWidth = splitPaneWidth(width, { ratio: 0.4, max: CONTENT_MAX_WIDTH });

  const selectedDay = selectedDate.getDate();
  const selectedRecords = mockCalendarRecords[selectedDay] ?? [];

  // Day of month -> first photo of that day's records. Days without a photo
  // keep their plain date number in the calendar (a photo wall, not a dot
  // marker grid). Mock data lives in one month, so the map is month-agnostic.
  const photosByDay = useMemo(() => {
    const map: Record<number, string> = {};

    Object.entries(mockCalendarRecords).forEach(([day, records]) => {
      const image = records
        .flatMap((record) =>
          record.type === 'moment' ? (record.media ?? []) : [],
        )
        .find((item) => item.kind === 'image');

      if (image) {
        map[Number(day)] = image.url;
      }
    });

    return map;
  }, []);

  // Single source of truth: a day press and a month arrow both arrive as a
  // new value, so the visible month always follows the selection
  const handleDateChange = (date: Date) => {
    setSelectedDate(date);
  };

  // Left half of the split: photo shape switcher + photo-wall calendar
  const calendarPane = (
    <View className="gap-3">
      {/* Photo shape switcher, above the calendar */}
      <View className="items-end">
        <MosaicChipGroup
          options={[
            { value: 'rounded', label: t('records.photoShape.rounded') },
            { value: 'stamp', label: t('records.photoShape.stamp') },
          ]}
          value={photoShape}
          onChange={(shape) => setPhotoShape(shape as CalendarPhotoShape)}
        />
      </View>

      <PhotoCalendar
        value={selectedDate}
        onValueChange={handleDateChange}
        photos={photosByDay}
        photoShape={photoShape}
      />
    </View>
  );

  // Right half of the split: selected-day records (flat section, entries
  // share the page gutter)
  const dayListPane = (
    <View className="mt-4 gap-3">
      <MosaicText variant="body" tone="text" weight="600">
        {t('records.dateFormat', {
          month: selectedDate.getMonth() + 1,
          day: selectedDay,
          count: selectedRecords.length,
        })}
      </MosaicText>

      <View className="mt-3">
        {selectedRecords.length > 0 ? (
          <RecordsStream records={selectedRecords} inline />
        ) : (
          <MosaicText variant="caption" tone="text-muted">
            {t('records.noRecords')}
          </MosaicText>
        )}
      </View>
    </View>
  );

  if (split) {
    return (
      <MosaicScreen>
        <View className="flex-1 flex-row">
          {/* Left pane: chrome + calendar, hairline-divided like MosaicSplitView */}
          <View
            style={{ width: paneWidth }}
            className="shrink-0 border-r border-border bg-background"
          >
            <RecordsPageScroll>
              {header}
              <View className="mt-4">{calendarPane}</View>
            </RecordsPageScroll>
          </View>
          {/* Right pane: the selected day's records */}
          <View className="min-w-0 flex-1">
            <RecordsPageScroll>{dayListPane}</RecordsPageScroll>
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
            {calendarPane}
            {dayListPane}
          </View>
        </View>
      </RecordsPageScroll>
    </MosaicScreen>
  );
}
