import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  ListOrdered,
  Maximize2,
  Minimize2,
  Type as TypeIcon,
} from 'lucide-react-native';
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
import { useHideHeaderOnScroll } from '@/hooks/use-hide-header-on-scroll';
import { useI18n } from '@/i18n/useI18n';
import { isSplitLandscape } from '@/theme/breakpoints';

import { BookCoverPage } from './components/BookCoverPage';
import { BookContentsPage } from './components/BookContentsPage';
import { BookEndingPage } from './components/BookEndingPage';
import { BookEntrancePage } from './components/BookEntrancePage';
import { BookPrefacePage } from './components/BookPrefacePage';
import {
  BookSplitView,
  FRONT_SPREAD,
  READING_SPREAD,
} from './components/BookSplitView';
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
 * title next to it, and quick chapter navigation and text size on the right.
 * A wide landscape window adds a full-screen toggle to those actions: the
 * open book starts as two spreads, and expanding it folds that split back
 * into the single-page reader without leaving the current reading position.
 *
 * Wide landscape windows (≥768pt wide and wider than tall) trade the pager
 * for two spreads as soon as the reader is past the doorway — see
 * `BookSplitView`: the
 * jacket and the preface share the first spread, the contents and the
 * chapter being read share the second, and one swipe turns between them.
 * The doorway itself stays full screen, because there is nothing to split
 * before the book is open. There the header is not window chrome either:
 * it is handed to the split view, which rides it on each spread's *right*
 * pane, so the left half — jacket, contents — keeps the chromeless look
 * the cover page has on the phone.
 *
 * Vertical reading chrome behaves like the rest of the app: scrolling down
 * hides the bar's body (the status-bar band stays painted), scrolling back
 * up brings it in, and turning to another page starts that page with the bar
 * visible again. In the split view the bar belongs to the right pane, so
 * only the right pane's scroller drives it.
 */
export function BookScreen({ initialChapterId }: BookScreenProps) {
  const { t } = useI18n();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  // Only wide landscape windows get the two-pane reader and its expand
  // toggle: a tablet in portrait clears the width breakpoint but has no
  // horizontal room to spare. The doorway itself still owns the window, but
  // expanding there skips the split once the book is opened.
  const wideLandscape = isSplitLandscape(windowWidth, windowHeight);
  const [expanded, setExpanded] = useState(false);
  const split = wideLandscape && !expanded;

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

  /**
   * Chapter the reading side is on (0-based; `chapterCount` = the ending).
   *
   * In the single pager `page` already carries it. The split view needs it
   * separately: on the front spread `page` points at the jacket, so the
   * chapter the reading spread will show is remembered here instead — and
   * kept in step whenever `page` enters the chapter range, so no swipe can
   * lose it.
   */
  const initialReadIndex =
    initialPage >= FIRST_CHAPTER_PAGE ? initialPage - FIRST_CHAPTER_PAGE : 0;
  const readIndexRef = useRef(initialReadIndex);
  const [readIndex, setReadIndexState] = useState(initialReadIndex);

  const {
    headerVisible: scrollHeaderVisible,
    scrollHandler,
    showHeader,
  } = useHideHeaderOnScroll();

  const pagerRef = useRef<ScrollViewInstance>(null);
  // Page state lives in a ref as well as React state: the momentum handler
  // and the programmatic jumps both need the current index without waiting
  // for a re-render.
  const pageRef = useRef(initialPage);
  const [page, setPageState] = useState(initialPage);
  const setPage = (index: number) => {
    pageRef.current = index;
    setPageState(index);
    // A page turn starts the new page with its bar visible — even when that
    // page remembers a scrolled position from an earlier visit.
    showHeader();

    if (index >= FIRST_CHAPTER_PAGE) {
      const read = index - FIRST_CHAPTER_PAGE;
      if (readIndexRef.current !== read) {
        readIndexRef.current = read;
        setReadIndexState(read);
      }
    }
  };

  /**
   * Toggle between the split reader and the full-window pager.
   *
   * On the front spread the header rides the preface pane, so expanding from
   * there must land on the preface — not the chromeless cover, where the bar
   * (and with it this very button) would disappear. Collapsing restores the
   * spread's canonical page so the bar names the right pane again: the front
   * spread lives on the cover page, the reading spread on its remembered
   * chapter (a full-screen contents page is just the master pane there).
   */
  const toggleExpanded = () => {
    if (!expanded) {
      if (pageRef.current === COVER_PAGE) setPage(PREFACE_PAGE);
      setExpanded(true);
      return;
    }
    const current = pageRef.current;
    if (current === PREFACE_PAGE) {
      setPage(COVER_PAGE);
    } else if (current === CONTENTS_PAGE) {
      setPage(FIRST_CHAPTER_PAGE + readIndexRef.current);
    }
    setExpanded(false);
  };

  // Measured pager box: pages are exactly one pager wide/tall so `pagingEnabled`
  // snaps on page boundaries and the title leaf can fill the first screenful.
  const [pagerSize, setPagerSize] = useState({
    width: windowWidth,
    height: windowHeight,
  });
  /**
   * Bumped by every pager layout pass.
   *
   * A boolean "has laid out" cannot work here: the pager unmounts while the
   * window is wide, and a fresh instance can report the very same size — a
   * counter always changes, so the re-alignment effect below always gets a
   * chance to run after a (re)mount.
   */
  const [layoutTick, setLayoutTick] = useState(0);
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
    setLayoutTick((tick) => tick + 1);
    setPagerSize((previous) =>
      previous.width === width && previous.height === height
        ? previous
        : { width, height },
    );
  };

  // The pager exists in the narrow layout and when a wide landscape reader
  // expands the book; while split, `BookSplitView` owns the window instead.
  // Either way it has to be parked under the current page every time it lays out —
  // a deep link opens mid-book, a rotation comes back from the split view —
  // and it must wait for `onLayout`: the pages are sized from state, so a
  // scroll issued before they re-render would be clamped against the
  // previous content width.
  const pagerMounted = !split;
  useEffect(() => {
    if (!pagerMounted || pagerSize.width <= 0) return;
    pagerRef.current?.scrollTo({
      x: pageRef.current * pagerSize.width,
      animated: false,
    });
  }, [pagerMounted, layoutTick, pagerSize.width]);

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

  /**
   * Advance the reading side: the next chapter, then the ending.
   *
   * Works in both layouts — the single pager's `page` *is* the chapter
   * index, while the split view may have the left pane parked on the front
   * matter, so the remembered right-pane chapter takes over there.
   * `goToPage` clamps past the last chapter onto the ending page.
   */
  const turnNextChapter = () => {
    const read =
      pageRef.current >= FIRST_CHAPTER_PAGE
        ? pageRef.current - FIRST_CHAPTER_PAGE
        : readIndexRef.current;
    goToPage(FIRST_CHAPTER_PAGE + read + 1);
  };

  // ── Header ────────────────────────────────────────────────────────
  /**
   * Chapter the reading side is on, read from whatever the window shows:
   * the pager's own page, or — split — the right pane's remembered chapter,
   * which is what the contents rows and the nav sheet mark as current.
   * Out of range (front matter on a narrow window, the ending page) means
   * no row is current.
   */
  const readingIndex = split ? readIndex : page - FIRST_CHAPTER_PAGE;
  const activeChapter =
    readingIndex >= 0 && readingIndex < chapterCount
      ? chapters[readingIndex]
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
  // The cover is the chromeless page — in the single-pane layout, where the
  // jacket really does own the window: the bar unmounts while it is on
  // stage, and its measured height clears back to the default inset (the
  // same 44pt bar + 4pt padding) so the off-screen pages never shift.
  // Split the window and the bar stops being window chrome: it is handed to
  // `BookSplitView`, which rides it on the right pane of each spread — so
  // the jacket half stays bare there too. Only the status bar still belongs
  // to the window.
  const chromelessCover = page === COVER_PAGE && !split;
  const headerVisible = !chromelessCover && scrollHeaderVisible;

  /**
   * The one bar, built here so the two layouts cannot drift apart.
   *
   * The single-pane layout mounts it at the window top, over every page but
   * the cover, and the doorway does the same while the window is wide; the
   * open split book never mounts it there — `BookSplitView` takes it as a
   * prop and places it over each spread's right pane instead, leaving the
   * left half chromeless.
   */
  const headerBar = chromelessCover ? null : (
    <MosaicScreenHeader
      visible={headerVisible}
      title={headerTitle}
      onBack={() => router.back()}
      actions={[
        wideLandscape && {
          type: 'icon',
          key: 'fullscreen',
          icon: expanded ? Minimize2 : Maximize2,
          accessibilityLabel: t(
            expanded ? 'story.book.collapse' : 'story.book.expand',
          ),
          onPress: toggleExpanded,
        },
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
  );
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

  /**
   * The jacket's "open" hint and the preface's "continue" button.
   *
   * Narrow walks one page at a time, so they differ: the hint opens the
   * preface, the button turns to the contents. Wide puts the jacket and the
   * preface side by side, so both mean the same thing there — turn to the
   * reading spread, and turn *without* rewinding the chapter, because the
   * reader may just be flipping back to the jacket mid-chapter. The turn
   * itself is `BookSplitView` reacting to the new `spread`.
   */
  const turnToReading = () =>
    setPage(FIRST_CHAPTER_PAGE + readIndexRef.current);

  const openTheBook = () => {
    if (split) turnToReading();
    else goToPage(PREFACE_PAGE);
  };

  const continueTheBook = () => {
    if (split) turnToReading();
    else goToPage(CONTENTS_PAGE);
  };

  // ── Pages ─────────────────────────────────────────────────────────
  // Built once each and mounted by whichever layout owns the window — the
  // layout difference lives in the handlers above, so the two forms cannot
  // drift apart in the props they pass down.
  const entrancePage = (
    <BookEntrancePage
      updateCount={updateDismissed ? undefined : updateCount}
      updateTitle={t('story.update.title')}
      updateBody={t('story.update.body', { count: updateCount })}
      updateCta={t('story.update.cta')}
      onUpdateDismiss={() => setUpdateDismissed(true)}
      enterLabel={t('story.book.enter')}
      onEnter={() => goToPage(COVER_PAGE)}
      onScroll={scrollHandler}
    />
  );

  const coverPage = (
    <BookCoverPage
      coverUri={story.coverUri}
      title={t(story.titleKey)}
      subtitle={t(story.subtitleKey)}
      recordsLabel={t('story.cover.records', {
        count: mockMosaicRecords.length,
      })}
      chaptersLabel={t('story.cover.chapters', { count: chapterCount })}
      openHint={t('story.book.openHint')}
      onOpen={openTheBook}
    />
  );

  const prefacePage = (
    <BookPrefacePage
      eyebrow={t('story.preface.label')}
      title={t('story.preface.title')}
      paragraphs={[t('story.preface.p1'), t('story.preface.p2')]}
      sign={t('story.preface.sign')}
      cta={t('story.preface.cta')}
      onContinue={continueTheBook}
      onScroll={scrollHandler}
    />
  );

  /**
   * The contents page takes a header-inset flag: the pager keeps the
   * window-level header above it, while the split view's left pane has no
   * header to clear.
   */
  const contentsPage = (headerInset: boolean) => (
    <BookContentsPage
      contentsLabel={t('story.book.contents')}
      heading={t('story.chapters.title')}
      chapters={contentsEntries}
      activeChapterId={activeChapter?.id}
      disclaimer={t('story.disclaimer')}
      onSelect={turnToChapter}
      headerInset={headerInset}
      onScroll={headerInset ? scrollHandler : undefined}
    />
  );

  /**
   * One chapter's page. The pager mounts all of them side by side; the
   * split view mounts the single chapter being read, keyed by id so a swap
   * remounts it — the new chapter must open on its title leaf, not wherever
   * the last one left the (shared) scroll view.
   */
  const chapterPage = (index: number) => (
    <ChapterPage
      key={chapters[index].id}
      chapter={chapters[index]}
      nextTitle={
        index + 1 < chapterCount
          ? t(chapters[index + 1].titleKey)
          : t('story.ending.title')
      }
      nextChapterNumber={
        index + 1 < chapterCount ? chapters[index + 1].order : undefined
      }
      onNext={turnNextChapter}
      scrollRef={scrollRefs[chapters[index].id]}
      onScroll={scrollHandler}
    />
  );

  const endingPage = (
    <BookEndingPage
      title={t('story.ending.title')}
      body={t('story.ending.body')}
      supplementLabel={t('story.ending.supplement')}
      chatLabel={t('story.ending.chat')}
      closeLabel={t('story.ending.close')}
      onSupplement={() => router.push('/create')}
      onChat={() => router.push('/chat')}
      onCloseBook={() => router.back()}
      onScroll={scrollHandler}
    />
  );

  /**
   * Which spread the wide layout is on: the front spread (jacket | preface)
   * or the reading spread (contents | chapter). Anything short of the
   * contents page is still front matter, so this survives a rotation from
   * the phone layout wherever `page` happened to stop. Narrow never reads
   * it — there `page` walks one page at a time.
   */
  const spread = page < CONTENTS_PAGE ? FRONT_SPREAD : READING_SPREAD;

  /**
   * The reader swiped between spreads: back to the jacket, or on to the
   * reading spread — which opens on the chapter the reading side already
   * had, so flipping back and forth never loses the reader's place.
   */
  const handleSpreadChange = (next: number) => {
    setPage(
      next === FRONT_SPREAD
        ? COVER_PAGE
        : FIRST_CHAPTER_PAGE + readIndexRef.current,
    );
  };

  return (
    <MosaicScreen>
      {/* The cover is the one chromeless page: hide the status bar while it
          is on stage so the jacket runs truly edge to edge. expo-status-bar
          stacks per-prop with any root-level bar, and `hidden={false}`
          restores the default everywhere else. */}
      <StatusBar hidden={chromelessCover} />

      {!split ? (
        /* ── Single-pane: entrance to ending in one full-window pager ─ */
        <>
          {headerBar}
          <ScrollView
            ref={pagerRef}
            testID="book-pager"
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onLayout={handleLayout}
            onMomentumScrollEnd={handleMomentumEnd}
          >
            <View style={pagerSize}>{entrancePage}</View>
            <View style={pagerSize}>{coverPage}</View>
            <View style={pagerSize}>{prefacePage}</View>
            <View style={pagerSize}>{contentsPage(true)}</View>

            {chapters.map((chapter, index) => (
              <View key={chapter.id} style={pagerSize}>
                {chapterPage(index)}
              </View>
            ))}

            <View style={pagerSize}>{endingPage}</View>
          </ScrollView>
        </>
      ) : page === ENTRANCE_PAGE ? (
        /* ── Wide, still at the doorway: the whole window ─────────── */
        <>
          {headerBar}
          <View className="flex-1">{entrancePage}</View>
        </>
      ) : (
        /* ── Wide, book open: two spreads, one swipe apart ───────────
           The bar travels with each spread's right pane — see
           `BookSplitView`; nothing is mounted at the window top here. */
        <BookSplitView
          spread={spread}
          onSpreadChange={handleSpreadChange}
          header={headerBar}
          cover={coverPage}
          preface={prefacePage}
          contents={contentsPage(false)}
          right={
            readIndex < chapterCount ? chapterPage(readIndex) : endingPage
          }
        />
      )}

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
