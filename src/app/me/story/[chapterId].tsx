import { useLocalSearchParams } from 'expo-router';

import { ChapterDetailScreen } from '@/features/me/story/ChapterDetailScreen';

export default function ChapterDetailRoute() {
  const { chapterId } = useLocalSearchParams<{ chapterId: string }>();

  return <ChapterDetailScreen chapterId={chapterId} />;
}
