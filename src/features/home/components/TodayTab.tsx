import { router } from 'expo-router';
import { ScrollView } from 'react-native';

import { DailyQuestion } from './DailyQuestion';
import { MemoryOfToday } from './MemoryOfToday';
import { TodayFragments } from './TodayFragments';
import { TodayInsight } from './TodayInsight';
import type { TodayData } from '../types';

export interface TodayTabProps {
  today: TodayData;
  onMomentPress: (recordId: string) => void;
}

/**
 * "Today" tab of the home screen: memories from this day, today's fragments,
 * the daily question and the AI insight in one continuous page scroll.
 */
export function TodayTab({ today, onMomentPress }: TodayTabProps) {
  return (
    <ScrollView
      className="flex-1"
      contentContainerClassName="gap-8 px-page pb-40"
      showsVerticalScrollIndicator={false}
    >
      {/* Continuous page layout: every module flows on the page background
          and its large heading marks the boundary — no module dividers. Only
          the daily question and the AI insight keep a card surface. */}
      {today.memoryOfToday && (
        <MemoryOfToday
          memory={today.memoryOfToday}
          onPress={(record) => onMomentPress(record.id)}
          onViewAll={() => {
            // TODO: open the dedicated "on this day" archive
            router.push('/records');
          }}
        />
      )}

      <TodayFragments
        fragments={today.fragments}
        onPress={(fragment) => onMomentPress(fragment.id)}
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
  );
}
