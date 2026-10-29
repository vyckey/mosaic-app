import { useLocalSearchParams } from 'expo-router';

import { BookScreen } from '@/features/me/story/BookScreen';

/**
 * Deep link into a chapter (`/me/story/[chapterId]`): same single book, but
 * opened already turned to that chapter's page. Unknown ids fall back to the
 * cover rather than rendering a not-found screen — the book is one surface.
 */
export default function ChapterDetailRoute() {
  const { chapterId } = useLocalSearchParams<{ chapterId: string }>();

  return <BookScreen initialChapterId={chapterId} />;
}
