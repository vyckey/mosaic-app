import { View, type ScrollViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MosaicScrollView, MosaicText } from '@/components/mosaic';

import { BookContentsRow } from './BookContentsRow';

export interface BookContentsEntry {
  id: string;
  /** Two-digit chapter number (`01`) */
  number: string;
  title: string;
  subtitle: string;
  /** Year range line, already localized */
  range: string;
  currentLabel?: string;
}

export interface BookContentsPageProps {
  /** Already-localized `CONTENTS` eyebrow */
  contentsLabel: string;
  /** Already-localized contents heading (目录 / Chapters) */
  heading: string;
  chapters: BookContentsEntry[];
  /** Id of the chapter the reader is parked on, for the active row */
  activeChapterId?: string;
  /** Already-localized mock-data notice shown under the list */
  disclaimer?: string;
  onSelect: (chapterId: string) => void;
  /** Forwarded so the screen can hide its floating header on scroll. */
  onScroll?: ScrollViewProps['onScroll'];
  /**
   * Reserve the floating header's height above the content. Defaults to
   * true (the pager has a window-level header); the split view's left pane
   * carries no header, so it passes false and the contents page clips its
   * scroller below the top safe area itself.
   */
  headerInset?: boolean;
}

/**
 * Page 2 of the book: the table of contents.
 *
 * Reads like a printed contents page — a tracked `CONTENTS` eyebrow over the
 * heading, then one hairline-separated row per chapter. No stats, no chips
 * beyond the “正在经历” marker: this page's only job is to let the reader
 * pick a chapter.
 */
export function BookContentsPage({
  contentsLabel,
  heading,
  chapters,
  activeChapterId,
  disclaimer,
  onSelect,
  headerInset = true,
  onScroll,
}: BookContentsPageProps) {
  const insets = useSafeAreaInsets();

  return (
    <MosaicScrollView
      testID="book-contents-scroll"
      className="flex-1"
      contentContainerClassName="px-page pb-16"
      style={headerInset ? undefined : { marginTop: insets.top }}
      headerInset={headerInset}
      onScroll={onScroll}
      showsVerticalScrollIndicator={false}
    >
      <View className="mt-3">
        <MosaicText
          variant="tiny"
          tone="text-subtle"
          weight="700"
          style={{ letterSpacing: 2 }}
        >
          {contentsLabel}
        </MosaicText>
        <MosaicText variant="headline" weight="600" className="mt-6">
          {heading}
        </MosaicText>
      </View>

      <View className="mt-16">
        {chapters.map((chapter) => (
          <BookContentsRow
            key={chapter.id}
            number={chapter.number}
            title={chapter.title}
            subtitle={chapter.subtitle}
            range={chapter.range}
            currentLabel={chapter.currentLabel}
            active={chapter.id === activeChapterId}
            onPress={() => onSelect(chapter.id)}
          />
        ))}
      </View>

      {disclaimer && (
        <MosaicText
          variant="caption"
          tone="text-subtle"
          className="mt-6 text-center"
        >
          {disclaimer}
        </MosaicText>
      )}
    </MosaicScrollView>
  );
}
