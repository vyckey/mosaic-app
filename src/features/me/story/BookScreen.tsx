import { router } from 'expo-router';
import { ListOrdered, Type as TypeIcon } from 'lucide-react-native';
import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import {
  ScrollView,
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
} from 'react-native';

import {
  MosaicScreen,
  MosaicScreenHeader,
} from '@/components/mosaic';
import { mockMosaicRecords } from '@/features/records/mock';
import { useI18n } from '@/i18n/useI18n';

import { BookCoverPage } from './components/BookCoverPage';
import { BookContentsPage } from './components/BookContentsPage';
import { BookEndingPage } from './components/BookEndingPage';
import { BookEntrancePage } from './components/BookEntrancePage';
import { BookPrefacePage } from './components/BookPrefacePage';
import { ChapterNavSheet } from './components/ChapterNavSheet';
import { ChapterPage } from './components/ChapterPage';
import { FontSizeSheet } from './components/FontSizeSheet';
import { getStoryNewRecordCount, mockLifeStory } from './mock';

/**
 * Page slots before the first chapter:
 * entrance → full-bleed cover → preface → contents.
 */
const ENTRANCE_PAGE = 0;
const COVER_PAGE = 1;
const PREFACE_PAGE = 2;
const CONTENTS_PAGE = 3;
const FIRST_CHAPTER_PAGE = 4;

export interface BookScreenProps {
  /**
   * Deep link target (`/me/story/[chapterId]`): the book opens already
   * turned to that chapter. Unknown ids fall back to the entrance page.
   */
  initialChapterId?: string;
}

/**
 * 「人生故事」 as one book you swipe through:
 *
 * ```
 * [entrance] → [cover] → [preface] → [contents] → [CH01] → … → [ending]
 *                                        └── each chapter scrolls vertically ──┘
 * ```
 *
 * Horizontal movement turns the page, vertical movement reads the chapter —
 * the two axes never fight, so a plain `pagingEnabled` ScrollView is enough
 * (the same approach `MemoryOfToday` and `MosaicImagePreview` already use)
 * and no pager dependency is needed.
 *
 * The floating header is shared by every page *except the cover*: on that
 * one page it unmounts so the jacket fills the screen edge to edge, chrome
 * included. Everywhere else it carries back on the left, the current page's
 * title next to it, and two actions on the right — quick chapter navigation
 * and text size.
 */
export function BookScreen({ initialChapterId }: BookScreenProps) {
  const { t } = useI18n();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();

  const story = mockLifeStory;
  const chapters = story.chapters;
  const chapterCount = chapters.length;
  /** Index of the ending page (one past the last chapter). */
  const lastPage = FIRST_CHAPTER_PAGE + chapterCount;

  const initialPage = (() => {
    if (!initialChapterId) return ENTRANCE_PAGE;
    const index = chapters.findIndex((chapter) => chapter.id === initialChapterId);
    return index >= 0 ? FIRST_CHAPTER_PAGE + index : ENTRANCE_PAGE;
  })();

  const pagerRef = useRef<ScrollViewInstance>(null);
  // Page state lives in a ref as well as React state: the momentum handler
  // and the programmatic jumps both need the current index without waiting
  // for a re-render.
  const pageRef = useRef(initialPage);
  const [page, setPageState] = useState(initialPage);
  const setPage = (index: number) => {
    pageRef.current = index;
    setPageState(index);
  };

  // Measured pager box: pages are exactly one pager wide/tall so `pagingEnabled`
  // snaps on page boundaries and the title leaf can fill the first screenful.
  const [pagerSize, setPagerSize] = useState({
    width: windowWidth,
    height: windowHeight,
  });
  const [laidOut, setLaidOut] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [fontOpen, setFontOpen] = useState(false);
  // Prototype stand-in for the update flow: acknowledging the hint dismisses
  // it (a real implementation would regenerate the narrative first).
  const [updateDismissed, setUpdateDismissed] = useState(false);

  // One vertical scroll view per chapter, owned here so jumping to a chapter
  // (contents row, nav sheet, turn-page guide) can rewind it to its title
  // leaf. Built once — `story.chapters` is a stable mock.
  const scrollRefs = useMemo(() => {
    const map: Record<string, RefObject<ScrollViewInstance | null>> = {};
    for (const chapter of chapters) {
      map[chapter.id] = { current: null };
    }
    return map;
  }, [chapters]);

  const handleLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setLaidOut(true);
    setPagerSize((previous) =>
      previous.width === width && previous.height === height
        ? previous
        : { width, height },
    );
  };

  // A window-width change (rotation, split screen) moves every page, so the
  // active one has to be re-aligned under the viewport.
  const alignedWidth = useRef(windowWidth);
  useEffect(() => {
    if (alignedWidth.current === pagerSize.width) return;
    alignedWidth.current = pagerSize.width;
    pagerRef.current?.scrollTo({
      x: pageRef.current * pagerSize.width,
      animated: false,
    });
  }, [pagerSize.width]);

  // Deep links open mid-book: scroll there once the pager has a real size.
  // `contentOffset` is not reliable across platforms, so this runs after the
  // first layout instead of during render.
  const initialized = useRef(false);
  useEffect(() => {
    if (!laidOut || initialized.current) return;
    initialized.current = true;
    if (initialPage > ENTRANCE_PAGE) {
      pagerRef.current?.scrollTo({
        x: initialPage * pagerSize.width,
        animated: false,
      });
    }
  }, [laidOut, initialPage, pagerSize.width]);

  /**
   * Turn to a page. Programmatic turns always rewind the target chapter to
   * its title leaf; a plain swipe deliberately keeps the reader's position.
   */
  const goToPage = (index: number) => {
    const target = Math.max(ENTRANCE_PAGE, Math.min(index, lastPage));
    pagerRef.current?.scrollTo({
      x: target * pagerSize.width,
      animated: true,
    });
    setPage(target);

    const chapterIndex = target - FIRST_CHAPTER_PAGE;
    if (chapterIndex >= 0 && chapterIndex < chapterCount) {
      scrollRefs[chapters[chapterIndex].id]?.current?.scrollTo({
        y: 0,
        animated: false,
      });
    }
  };

  const handleMomentumEnd = (
    event: NativeSyntheticEvent<NativeScrollEvent>,
  ) => {
    if (pagerSize.width <= 0) return;
    const index = Math.round(event.nativeEvent.contentOffset.x / pagerSize.width);
    if (index === pageRef.current) return;
    setPage(index);
  };

  const turnToChapter = (chapterId: string) => {
    const index = chapters.findIndex((chapter) => chapter.id === chapterId);
    if (index < 0) return;
    setNavOpen(false);
    goToPage(FIRST_CHAPTER_PAGE + index);
  };

  // ── Header ────────────────────────────────────────────────────────
  const activeChapterIndex = page - FIRST_CHAPTER_PAGE;
  const activeChapter =
    activeChapterIndex >= 0 && activeChapterIndex < chapterCount
      ? chapters[activeChapterIndex]
      : undefined;

  /** The bar always names what is on screen (it is absent on the cover). */
  const headerTitleFor = (index: number): string => {
    const chapterIndex = index - FIRST_CHAPTER_PAGE;
    if (chapterIndex >= 0 && chapterIndex < chapterCount) {
      return t(chapters[chapterIndex].titleKey);
    }
    if (index === PREFACE_PAGE) return t('story.preface.title');
    if (index === CONTENTS_PAGE) return t('story.book.contentsSubtitle');
    if (index === lastPage) return t('story.ending.title');
    return t('story.title');
  };

  const headerTitle = headerTitleFor(page);
  // The cover is the chromeless page: the jacket owns the whole screen, so
  // the bar unmounts while it is on stage. Its measured height then clears
  // back to the default inset — the same numbers (44pt bar + 4pt padding) —
  // so the off-screen pages never visibly shift.
  const headerVisible = page !== COVER_PAGE;
  // ── Page data ─────────────────────────────────────────────────────
  const formatRange = (chapter: (typeof chapters)[number]) =>
    `${chapter.startYear} — ${
      chapter.endYear ?? t('story.chapters.ongoing')
    }`;

  const contentsEntries = chapters.map((chapter) => ({
    id: chapter.id,
    number: String(chapter.order).padStart(2, '0'),
    title: t(chapter.titleKey),
    subtitle: t(chapter.summaryKey),
    range: formatRange(chapter),
    currentLabel:
      chapter.endYear === undefined
        ? t('story.chapters.current')
        : undefined,
  }));

  const updateCount = getStoryNewRecordCount();

  return (
    <MosaicScreen>
      {headerVisible && (
        <MosaicScreenHeader
          title={headerTitle}
          onBack={() => router.back()}
          actions={[
            {
              type: 'icon',
              key: 'chapters',
              icon: ListOrdered,
              accessibilityLabel: t('story.book.navTitle'),
              onPress: () => setNavOpen(true),
            },
            {
              type: 'icon',
              key: 'font-size',
              icon: TypeIcon,
              accessibilityLabel: t('story.book.fontTitle'),
              onPress: () => setFontOpen(true),
            },
          ]}
        />
      )}

      <ScrollView
        ref={pagerRef}
        testID="book-pager"
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onLayout={handleLayout}
        onMomentumScrollEnd={handleMomentumEnd}
      >
        {/* ── 0 · Entrance ──────────────────────────────────────── */}
        <View style={pagerSize}>
          <BookEntrancePage
            title={t(story.titleKey)}
            subtitle={t(story.subtitleKey)}
            recordsLabel={t('story.cover.records', {
              count: mockMosaicRecords.length,
            })}
            chaptersLabel={t('story.cover.chapters', { count: chapterCount })}
            updateCount={updateDismissed ? undefined : updateCount}
            updateTitle={t('story.update.title')}
            updateBody={t('story.update.body', { count: updateCount })}
            updateCta={t('story.update.cta')}
            onUpdateDismiss={() => setUpdateDismissed(true)}
            enterLabel={t('story.book.enter')}
            onEnter={() => goToPage(COVER_PAGE)}
          />
        </View>

        {/* ── 1 · Cover (full bleed, no header) ─────────────────── */}
        <View style={pagerSize}>
          <BookCoverPage
            coverUri={story.coverUri}
            openHint={t('story.book.openHint')}
            onOpen={() => goToPage(PREFACE_PAGE)}
          />
        </View>

        {/* ── 2 · Preface ────────────────────────────────────────── */}
        <View style={pagerSize}>
          <BookPrefacePage
            eyebrow={t('story.preface.label')}
            title={t('story.preface.title')}
            paragraphs={[t('story.preface.p1'), t('story.preface.p2')]}
            sign={t('story.preface.sign')}
            cta={t('story.preface.cta')}
            onContinue={() => goToPage(CONTENTS_PAGE)}
          />
        </View>

        {/* ── 3 · Contents ──────────────────────────────────────── */}
        <View style={pagerSize}>
          <BookContentsPage
            contentsLabel={t('story.book.contents')}
            heading={t('story.chapters.title')}
            chapters={contentsEntries}
            activeChapterId={activeChapter?.id}
            disclaimer={t('story.disclaimer')}
            onSelect={turnToChapter}
          />
        </View>

        {/* ── 4…n · Chapters ────────────────────────────────────── */}
        {chapters.map((chapter, index) => (
          <View key={chapter.id} style={pagerSize}>
            <ChapterPage
              chapter={chapter}
              nextTitle={
                index + 1 < chapterCount
                  ? t(chapters[index + 1].titleKey)
                  : t('story.ending.title')
              }
              onNext={() => goToPage(pageRef.current + 1)}
              scrollRef={scrollRefs[chapter.id]}
            />
          </View>
        ))}

        {/* ── last · Ending ─────────────────────────────────────── */}
        <View style={pagerSize}>
          <BookEndingPage
            title={t('story.ending.title')}
            body={t('story.ending.body')}
            supplementLabel={t('story.ending.supplement')}
            chatLabel={t('story.ending.chat')}
            closeLabel={t('story.ending.close')}
            onSupplement={() => router.push('/create')}
            onChat={() => router.push('/chat')}
            onCloseBook={() => router.back()}
          />
        </View>
      </ScrollView>

      <ChapterNavSheet
        visible={navOpen}
        chapters={contentsEntries}
        activeChapterId={activeChapter?.id}
        onSelect={turnToChapter}
        onClose={() => setNavOpen(false)}
      />

      <FontSizeSheet visible={fontOpen} onClose={() => setFontOpen(false)} />
    </MosaicScreen>
  );
}
