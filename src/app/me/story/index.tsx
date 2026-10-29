import { BookScreen } from '@/features/me/story/BookScreen';

/**
 * `/me/story` — the whole life-story book (cover → contents → chapters →
 * ending) lives behind this single route; turning pages is state, not
 * navigation.
 */
export default function StoryRoute() {
  return <BookScreen />;
}
