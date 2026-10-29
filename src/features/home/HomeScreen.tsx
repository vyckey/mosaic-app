import { router } from 'expo-router';
import { ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MosaicScreen } from '@/components/mosaic';
import { useI18n } from '@/i18n/useI18n';

import {
  DailyQuestion,
  MemoryOfToday,
  TodayFragments,
  TodayHeader,
  TodayInsight,
} from './components';
import { mockToday } from './mock';

export function HomeScreen() {
  const today = mockToday;
  const { t } = useI18n();

  // The header always renders the real calendar day (mock data only supplies
  // weather and content). `common.weekdays` is Monday-first, so Sunday
  // (getDay() 0) maps to index 6.
  const now = new Date();
  const dateLabel = t('home.headerDate', {
    month: now.getMonth() + 1,
    day: now.getDate(),
  });
  const weekdayLabel = t(`common.weekdays.${(now.getDay() + 6) % 7}`);
  // Tab page: the scroller owns the top inset (content scrolls under the
  // status bar); pb-40 clears the floating tab-bar capsule.
  const insets = useSafeAreaInsets();

  const openMomentDetail = (recordId: string) => {
    router.push({
      pathname: '/records/moment/[recordId]',
      params: { recordId },
    });
  };

  return (
    <MosaicScreen>
      <ScrollView
        className="flex-1"
        contentContainerClassName="gap-8 px-page pb-40"
        contentContainerStyle={{ paddingTop: insets.top }}
        showsVerticalScrollIndicator={false}
      >
        {/* Continuous page layout: every module flows on the page background
            and its large heading marks the boundary — no module dividers. Only
            the daily question and the AI insight keep a card surface. */}
        <TodayHeader
          date={dateLabel}
          weekday={weekdayLabel}
          weather={today.weather}
        />

        {today.memoryOfToday && (
          <MemoryOfToday
            memory={today.memoryOfToday}
            onPress={(record) => openMomentDetail(record.id)}
            onViewAll={() => {
              // TODO: open the dedicated "on this day" archive
              router.push('/records');
            }}
          />
        )}

        <TodayFragments
          fragments={today.fragments}
          onPress={(fragment) => openMomentDetail(fragment.id)}
          onViewAll={() => router.push('/records')}
        />

        <DailyQuestion
          question={today.dailyQuestion}
          onAnswer={() => {
            // TODO: answer the daily question
          }}
          onFavorite={() => {
            // TODO: favorite the question
          }}
        />

        <TodayInsight
          onAccurate={() => {
            // TODO: send feedback
          }}
          onChat={() => {
            // TODO: open AI chat
          }}
        />
      </ScrollView>
    </MosaicScreen>
  );
}
