import {
  fireEvent,
  render as renderWithLibrary,
  screen,
  within,
} from '@testing-library/react-native';
import { Dimensions, StyleSheet } from 'react-native';
import type { ReactElement } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useSettingsStore } from '@/stores/use-settings-store';

import { BookScreen, type BookScreenProps } from '../BookScreen';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() },
}));

jest.mock('@/i18n/useI18n', () => ({
  // Echoing the key keeps every assertion locale-independent and doubles as
  // a check that user-facing copy really does go through `t()`.
  useI18n: () => ({ t: (key: string) => key }),
}));

const DEFAULT_WINDOW = Dimensions.get('window');

/**
 * Resize the test window. The split decision reads `useWindowDimensions()`,
 * so the viewport — not a mocked hook — decides between the pager and the
 * two-spread layout.
 */
function setWindowSize(width: number, height: number) {
  const metrics = { ...DEFAULT_WINDOW, width, height };
  Dimensions.set({ window: metrics, screen: metrics });
}

/**
 * The book is a full-screen surface: `MosaicScreen` reads safe-area insets
 * for the floating header, so the test has to provide them (same reasoning
 * as the MosaicSheet suite).
 */
function renderBook(props?: BookScreenProps) {
  const ui: ReactElement = (
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 411, height: 914 },
        insets: { top: 24, left: 0, right: 0, bottom: 24 },
      }}
    >
      <BookScreen {...props} />
    </SafeAreaProvider>
  );

  return renderWithLibrary(ui);
}

/**
 * The header renames itself to the page currently on screen.
 *
 * The wide layout mounts one bar per spread (each riding that spread's
 * right pane), but `BookScreen` builds a single bar, so every instance
 * carries the same title — the first one answers for all of them. The
 * phone layout mounts exactly one.
 */
function headerTitle() {
  return screen.getAllByTestId('screen-header-title')[0].props
    .children as string;
}

/**
 * Number of header bodies currently faded out. The bar stays mounted (so
 * its measured height still reserves the page inset); only its fade state
 * changes, which the hidden header body exposes to accessibility.
 */
function hiddenHeaderBodies() {
  return screen.container.queryAll(
    (node) =>
      node.props.accessibilityElementsHidden === true &&
      node.props.importantForAccessibility === 'no-hide-descendants',
  ).length;
}

/**
 * The turn guide's accessible name starts with its action and then names its
 * destination; locate it by the stable action prefix.
 */
function nextTurnGuide() {
  return screen.getByLabelText(/^story\.book\.nextChapter/);
}

/** Top padding the contents scroller ends up with (after style merging). */
function contentsPaddingTop() {
  return StyleSheet.flatten(
    screen.getByTestId('book-contents-scroll').props.contentContainerStyle,
  ).paddingTop;
}

/**
 * Drive a horizontal page turn the way a finished swipe would. The pager's
 * width is the window width `BookScreen` sized its pages with (no layout
 * pass runs under test, so `onLayout` never corrects it).
 */
async function swipeToPage(index: number) {
  const { width } = Dimensions.get('window');
  await fireEvent(screen.getByTestId('book-pager'), 'momentumScrollEnd', {
    nativeEvent: { contentOffset: { x: index * width } },
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  // Every test starts from the default (portrait phone) window; the split
  // suite opts into a landscape tablet explicitly.
  setWindowSize(DEFAULT_WINDOW.width, DEFAULT_WINDOW.height);
  // The font-size sheet writes the global preference; start every test from
  // the shipped default so the suites cannot leak state into each other.
  useSettingsStore.getState().resetSettings();
});

describe('BookScreen', () => {
  it('opens on the entrance page with the book named in the header', async () => {
    await renderBook();

    // The doorway holds only the update hint and the way in — the title
    // block lives on the jacket page (which is mounted alongside, so its
    // absence here cannot be asserted by presence).
    expect(headerTitle()).toBe('story.title');
    expect(screen.getByText('story.book.enter')).toBeTruthy();
    expect(screen.getByText('story.update.cta')).toBeTruthy();
  });

  it('does not offer the split-screen toggle in the single-page layout', async () => {
    await renderBook();

    expect(screen.queryByLabelText('story.book.expand')).toBeNull();
    expect(screen.queryByLabelText('story.book.collapse')).toBeNull();
  });

  it('keeps the floating header inset above the pager contents', async () => {
    await renderBook();

    // Test insets.top = 24, fallback bar = 48, headerSpacing = 8.
    expect(contentsPaddingTop()).toBe(24 + 48 + 8);
  });

  it('turns entrance → chromeless cover → preface → contents', async () => {
    await renderBook();

    await fireEvent.press(screen.getByText('story.book.enter'));

    // The cover is the one page without a bar: the jacket owns the screen,
    // status bar included — and it carries the book's title block.
    expect(screen.queryByTestId('screen-header-title')).toBeNull();
    expect(screen.getByText('story.cover.title')).toBeTruthy();
    expect(screen.getByText('story.cover.subtitle')).toBeTruthy();
    expect(screen.getByText('story.book.openHint')).toBeTruthy();

    await fireEvent.press(screen.getByText('story.book.openHint'));
    expect(headerTitle()).toBe('story.preface.title');
    expect(screen.getByText('story.preface.label')).toBeTruthy();

    await fireEvent.press(screen.getByText('story.preface.cta'));
    expect(headerTitle()).toBe('story.book.contentsSubtitle');

    // Every chapter is listed with its number, title, subtitle and range.
    // The row is addressed by its label — the chapter page renders the same
    // strings as text, so a text query would match twice.
    expect(
      screen.getByLabelText('story.chaptersCopy.childhood.title'),
    ).toBeTruthy();
    expect(
      screen.getAllByText('story.chaptersCopy.childhood.summary').length,
    ).toBeGreaterThan(0);
  });

  it('turns to a chapter on a swipe and shows that chapter in the header', async () => {
    await renderBook();

    await swipeToPage(4);

    expect(headerTitle()).toBe('story.chaptersCopy.childhood.title');
    // The title leaf carries the chapter label, the stage number and the cue.
    // Every chapter page renders its own label, so match on the set.
    expect(screen.getAllByText('story.chapters.label').length).toBe(4);
    expect(screen.getAllByText('01').length).toBeGreaterThan(0);
    expect(screen.getAllByText('story.book.scrollHint').length).toBe(4);
  });

  it('renders embedded story moments as RecordCards with only the first photo', async () => {
    await renderBook({ initialChapterId: 'present' });

    expect(screen.getByTestId('book-moment-record-7')).toBeTruthy();
    const tree = JSON.stringify(screen.toJSON());
    expect(tree).toContain(
      'https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?w=600&q=80',
    );
    // The second photo of record-7 would be in an entry grid, not a card.
    expect(tree).not.toContain(
      'https://images.unsplash.com/photo-1495616811223-4d98c6e9c869?w=400&q=80',
    );
    expect(screen.getAllByText('records.viewRecord').length).toBeGreaterThan(0);
  });

  it('opens a chapter moment through its RecordCard', async () => {
    await renderBook({ initialChapterId: 'childhood' });

    await fireEvent.press(
      screen.getByTestId('book-moment-record-story-childhood'),
    );

    const { router } = jest.requireMock('expo-router') as {
      router: { push: jest.Mock };
    };
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/records/moment/[recordId]',
      params: { recordId: 'record-story-childhood' },
    });
  });

  it('opens a chapter from its contents row', async () => {
    await renderBook();

    await fireEvent.press(screen.getByText('story.book.enter'));
    await fireEvent.press(screen.getByText('story.book.openHint'));
    await fireEvent.press(screen.getByText('story.preface.cta'));
    await fireEvent.press(
      screen.getByLabelText('story.chaptersCopy.direction.title'),
    );

    expect(headerTitle()).toBe('story.chaptersCopy.direction.title');
  });

  it('jumps to a deep-linked chapter instead of the cover', async () => {
    await renderBook({ initialChapterId: 'present' });

    expect(headerTitle()).toBe('story.chaptersCopy.present.title');
  });

  it('opens the evidence sheet from the chapter evidence line', async () => {
    await renderBook();
    await swipeToPage(4);

    // Every chapter page sits in the pager; take the one on screen.
    const [evidenceLine] = screen.getAllByLabelText('story.book.evidence');
    expect(String(evidenceLine.props.className)).not.toContain('border');
    expect(
      within(evidenceLine).getByText('story.book.evidence').props.className,
    ).toContain('text-primary');
    await fireEvent.press(evidenceLine);

    expect(screen.getByText('story.book.evidenceTitle')).toBeTruthy();
    // Both kinds of provenance are listed: records and life events.
    expect(screen.getByText('story.detail.sheetTitle')).toBeTruthy();
    expect(screen.getByText('story.detail.events')).toBeTruthy();

    // Evidence rows now use the shared RecordCard and keep their detail hop.
    const evidenceCard = screen.getByTestId(
      'book-evidence-record-story-childhood',
    );
    await fireEvent.press(evidenceCard);
    const { router } = jest.requireMock('expo-router') as {
      router: { push: jest.Mock };
    };
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/records/moment/[recordId]',
      params: { recordId: 'record-story-childhood' },
    });
  });

  it('opens the chapter nav sheet and turns to the picked chapter', async () => {
    await renderBook();

    await fireEvent.press(screen.getByLabelText('story.book.navTitle'));
    expect(screen.getByText('story.book.navTitle')).toBeTruthy();

    // The sheet renders after the pager, so its rows come last in the tree.
    const navRows = screen.getAllByLabelText(
      'story.chaptersCopy.present.title',
    );
    await fireEvent.press(navRows[navRows.length - 1]);

    expect(headerTitle()).toBe('story.chaptersCopy.present.title');
  });

  it('applies the chosen text size and persists it to settings', async () => {
    await renderBook();

    await fireEvent.press(screen.getByLabelText('story.book.fontTitle'));
    await fireEvent.press(screen.getByText('settings.appearance.fontLarge'));

    expect(useSettingsStore.getState().appearance.fontSize).toBe('large');
  });

  it('turns to the ending page and closes the book from there', async () => {
    await renderBook();

    // Entrance + cover + preface + contents + 4 chapters → ending is page 8.
    await swipeToPage(4);
    expect(headerTitle()).toBe('story.chaptersCopy.childhood.title');
    await swipeToPage(8);
    expect(headerTitle()).toBe('story.ending.title');

    const { router } = jest.requireMock('expo-router') as {
      router: { back: jest.Mock };
    };
    await fireEvent.press(screen.getByText('story.ending.close'));
    expect(router.back).toHaveBeenCalledTimes(1);
  });

  it('hides the header while reading down and shows it again on the way up', async () => {
    await renderBook({ initialChapterId: 'childhood' });
    const scroller = screen.getAllByTestId('chapter-scroll')[0];

    expect(hiddenHeaderBodies()).toBe(0);

    await fireEvent(scroller, 'scroll', {
      nativeEvent: { contentOffset: { y: 10 } },
    });
    await fireEvent(scroller, 'scroll', {
      nativeEvent: { contentOffset: { y: 20 } },
    });
    expect(hiddenHeaderBodies()).toBe(1);

    // Scrolling a little further down keeps it hidden; reversing direction
    // must travel the threshold before the bar comes back.
    await fireEvent(scroller, 'scroll', {
      nativeEvent: { contentOffset: { y: 30 } },
    });
    expect(hiddenHeaderBodies()).toBe(1);
    await fireEvent(scroller, 'scroll', {
      nativeEvent: { contentOffset: { y: 10 } },
    });
    expect(hiddenHeaderBodies()).toBe(0);
  });

  it('starts a newly turned page with the header shown', async () => {
    await renderBook({ initialChapterId: 'childhood' });
    const scroller = screen.getAllByTestId('chapter-scroll')[0];

    await fireEvent(scroller, 'scroll', {
      nativeEvent: { contentOffset: { y: 10 } },
    });
    await fireEvent(scroller, 'scroll', {
      nativeEvent: { contentOffset: { y: 20 } },
    });
    expect(hiddenHeaderBodies()).toBe(1);

    await swipeToPage(5);
    expect(headerTitle()).toBe('story.chaptersCopy.departure.title');
    expect(hiddenHeaderBodies()).toBe(0);

    // The new page's retained offset seeds the baseline instead of hiding
    // the freshly shown bar on its first scroll event.
    const nextScroller = screen.getAllByTestId('chapter-scroll')[1];
    await fireEvent(nextScroller, 'scroll', {
      nativeEvent: { contentOffset: { y: 120 } },
    });
    expect(hiddenHeaderBodies()).toBe(0);
    await fireEvent(nextScroller, 'scroll', {
      nativeEvent: { contentOffset: { y: 140 } },
    });
    expect(hiddenHeaderBodies()).toBe(1);
  });
});

/**
 * Wide landscape windows (≥768 wide and wider than tall) replace the pager
 * with two spreads one swipe apart: jacket | preface first, contents |
 * chapter after. Both halves of both
 * spreads stay mounted, so a spread change is asserted through the bar
 * (which names the spread) — and through which pages are on stage when the
 * chapter page itself is the subject. The bar itself is split furniture:
 * it rides each spread's right pane instead of the window top, so the
 * layout assertions below check where it lives, not just that it exists.
 */
describe('BookScreen · split view', () => {
  beforeEach(() => {
    setWindowSize(1024, 768);
  });

  it('clips the headerless contents scroller below the status bar', async () => {
    await renderBook();
    await fireEvent.press(screen.getByText('story.book.enter'));

    // The left pane has no header (the bar rides the right pane). The top
    // safe-area inset must live on the scroller frame, not its content
    // padding, or content would slide underneath the status bar.
    expect(contentsPaddingTop()).toBe(0);
    expect(
      StyleSheet.flatten(
        screen.getByTestId('book-contents-scroll').props.style,
      ).marginTop,
    ).toBe(24);
  });

  it('keeps the single-page pager for a wide tablet held in portrait', async () => {
    // 820pt clears the split width breakpoint, but the window is taller than
    // it is wide — the portrait tablet still needs the pager.
    setWindowSize(820, 1180);
    await renderBook();

    expect(screen.getByTestId('book-pager')).toBeTruthy();
    expect(screen.queryByTestId('book-split')).toBeNull();
    expect(screen.queryByLabelText('story.book.expand')).toBeNull();

    await fireEvent.press(screen.getByText('story.book.enter'));

    // Opening the book does not change the decision: still one page at a
    // time — the chromeless cover, then the bar at the window top.
    expect(screen.getByTestId('book-pager')).toBeTruthy();
    expect(screen.queryByTestId('book-split')).toBeNull();
    expect(screen.getByText('story.cover.title')).toBeTruthy();
    expect(screen.queryByTestId('screen-header-title')).toBeNull();

    await fireEvent.press(screen.getByText('story.book.openHint'));
    expect(screen.getByTestId('book-pager')).toBeTruthy();
    expect(screen.getAllByTestId('screen-header-title')).toHaveLength(1);
    expect(headerTitle()).toBe('story.preface.title');
  });

  /**
   * Drive a horizontal spread turn the way a finished swipe would. The
   * pager's width is the window width `BookSplitView` sized its spreads
   * with (no layout pass runs under test, so `onLayout` never corrects it).
   */
  async function swipeToSpread(index: number) {
    const { width } = Dimensions.get('window');
    await fireEvent(screen.getByTestId('book-spreads'), 'momentumScrollEnd', {
      nativeEvent: { contentOffset: { x: index * width } },
    });
  }

  it('owns the window at the doorway, then splits onto the jacket spread', async () => {
    await renderBook();

    // Nothing to split before the book is open: no panes, no pager — and
    // the bar is still window chrome, one instance at the top.
    expect(screen.queryByTestId('book-split')).toBeNull();
    expect(screen.queryByTestId('book-pager')).toBeNull();
    expect(screen.getByText('story.book.enter')).toBeTruthy();
    expect(screen.getAllByTestId('screen-header-title')).toHaveLength(1);

    await fireEvent.press(screen.getByText('story.book.enter'));

    expect(screen.getByTestId('book-split')).toBeTruthy();
    // The narrow pager is gone for good; one swipe turns the spreads now.
    expect(screen.queryByTestId('book-pager')).toBeNull();
    expect(screen.getByTestId('book-spreads')).toBeTruthy();

    // The bar leaves the window top: one instance per spread, each one
    // inside that spread's right pane — two accounted for, so the left
    // halves (jacket, contents) carry no chrome at all.
    expect(screen.getAllByTestId('screen-header-title')).toHaveLength(2);
    const rightPanes = screen.getAllByTestId('book-spread-right');
    expect(rightPanes).toHaveLength(2);
    for (const pane of rightPanes) {
      expect(within(pane).getAllByTestId('screen-header-title')).toHaveLength(
        1,
      );
    }

    // The book opens on the front spread — the jacket beside the preface,
    // exactly what the phone shows one page after the other. The bar is
    // what names the stage (both spreads stay mounted, the way the phone
    // pager keeps every page): it still says the book, not a chapter.
    expect(headerTitle()).toBe('story.title');
    expect(screen.getByText('story.cover.title')).toBeTruthy();
    expect(screen.getByText('story.preface.label')).toBeTruthy();
  });

  it('turns to the reading spread on a swipe, contents beside the chapter', async () => {
    await renderBook();
    await fireEvent.press(screen.getByText('story.book.enter'));

    await swipeToSpread(1);

    expect(headerTitle()).toBe('story.chaptersCopy.childhood.title');
    // Both halves of the reading spread: the contents rows on the left …
    expect(
      screen.getByLabelText('story.chaptersCopy.childhood.title'),
    ).toBeTruthy();
    // … and exactly one chapter page on the right.
    expect(screen.getAllByText('story.chapters.label')).toHaveLength(1);
  });

  it('flips back to the jacket spread without losing the reading side', async () => {
    await renderBook();
    await fireEvent.press(screen.getByText('story.book.enter'));
    await swipeToSpread(1);
    await fireEvent.press(
      screen.getByLabelText('story.chaptersCopy.present.title'),
    );

    await swipeToSpread(0);

    expect(headerTitle()).toBe('story.title');
    expect(screen.getByText('story.cover.title')).toBeTruthy();
    // The chapter page is still mounted — a pager keeps every spread, just
    // as the phone pager keeps every page — only the bar tells which one
    // is on stage, and it went back to the book.
    expect(screen.getAllByText('story.chapters.label')).toHaveLength(1);

    // …and the chapter picked earlier is still the one on stage there.
    await swipeToSpread(1);
    expect(headerTitle()).toBe('story.chaptersCopy.present.title');
    expect(screen.getAllByText('story.chapters.label')).toHaveLength(1);
  });

  it('turns to the reading spread from both front-matter CTAs', async () => {
    await renderBook();
    await fireEvent.press(screen.getByText('story.book.enter'));

    // Wide shows the jacket and the preface side by side, so the jacket's
    // hint means what the preface's button means: open the book.
    await fireEvent.press(screen.getByText('story.book.openHint'));
    expect(headerTitle()).toBe('story.chaptersCopy.childhood.title');

    await swipeToSpread(0);
    await fireEvent.press(screen.getByText('story.preface.cta'));
    expect(headerTitle()).toBe('story.chaptersCopy.childhood.title');
    expect(screen.getAllByText('story.chapters.label')).toHaveLength(1);
  });

  it('swaps the reading pane when a contents row is picked', async () => {
    await renderBook();
    await fireEvent.press(screen.getByText('story.book.enter'));

    // The rows live on the reading spread — one swipe away.
    await swipeToSpread(1);

    await fireEvent.press(
      screen.getByLabelText('story.chaptersCopy.direction.title'),
    );

    expect(headerTitle()).toBe('story.chaptersCopy.direction.title');
    // One chapter on screen — the swap replaced, it did not stack.
    expect(screen.getAllByText('story.chapters.label')).toHaveLength(1);

    await fireEvent.press(
      screen.getByLabelText('story.chaptersCopy.present.title'),
    );
    expect(headerTitle()).toBe('story.chaptersCopy.present.title');
    expect(screen.getAllByText('story.chapters.label')).toHaveLength(1);
  });

  it('advances the reading pane from the turn guide, into the ending', async () => {
    await renderBook();
    await fireEvent.press(screen.getByText('story.book.enter'));

    // One swipe puts the contents and the chapter on stage together.
    await swipeToSpread(1);

    // The right pane starts on chapter 01 and its guide turns to 02.
    await fireEvent.press(nextTurnGuide());
    expect(headerTitle()).toBe('story.chaptersCopy.departure.title');
    expect(screen.getAllByText('story.chapters.label')).toHaveLength(1);

    // Past the last chapter the guide lands on the ending — which lives on
    // the right, the left pane still holding the contents.
    await fireEvent.press(
      screen.getByLabelText('story.chaptersCopy.present.title'),
    );
    await fireEvent.press(nextTurnGuide());

    expect(headerTitle()).toBe('story.ending.title');
    expect(screen.getByText('story.ending.close')).toBeTruthy();
    // `getAllByText` throws on an empty set — no chapter page at all here.
    expect(screen.queryAllByText('story.chapters.label')).toHaveLength(0);
  });

  it('wraps the Turn the page guide in a colored card', async () => {
    await renderBook();
    await fireEvent.press(screen.getByText('story.book.enter'));
    await swipeToSpread(1);

    const guide = nextTurnGuide();
    expect(guide.props.accessibilityLabel).toContain(
      'story.book.nextChapterLabel',
    );
    expect(guide.props.accessibilityLabel).toContain(
      'story.chaptersCopy.departure.title',
    );
    expect(within(guide).getByText('story.book.nextChapterLabel')).toBeTruthy();
    const nextTitle = within(guide).getByText(
      'story.chaptersCopy.departure.title',
    );
    expect(nextTitle.props.className).toContain('text-body');
    expect(JSON.stringify(screen.toJSON())).toContain('bg-accent-clay-muted');
    expect(headerTitle()).toBe('story.chaptersCopy.childhood.title');
  });

  it('opens a deep-linked chapter straight in the reading spread', async () => {
    await renderBook({ initialChapterId: 'present' });

    expect(screen.getByTestId('book-split')).toBeTruthy();
    expect(headerTitle()).toBe('story.chaptersCopy.present.title');
    expect(screen.getAllByText('story.chapters.label')).toHaveLength(1);
  });

  it('sizes the title leaf from the measured scroller viewport', async () => {
    await renderBook({ initialChapterId: 'present' });

    const leaf = screen.getByTestId('chapter-title-leaf');
    const initialHeight = StyleSheet.flatten(leaf.props.style)
      .minHeight as number;

    await fireEvent(screen.getByTestId('chapter-scroll'), 'layout', {
      nativeEvent: { layout: { width: 512, height: 480, x: 0, y: 0 } },
    });

    expect(
      StyleSheet.flatten(screen.getByTestId('chapter-title-leaf').props.style)
        .minHeight,
    ).toBe(initialHeight - (768 - 480));
  });

  it('expands the reading spread into a full-window pager and collapses back', async () => {
    await renderBook();
    await fireEvent.press(screen.getByText('story.book.enter'));
    await swipeToSpread(1);

    // The split header carries the full-screen toggle in landscape.
    await fireEvent.press(screen.getAllByLabelText('story.book.expand')[0]);

    // Expanded is the single-page reader again: all pages share one window
    // and the window-level bar, with no left/right split.
    expect(screen.queryByTestId('book-split')).toBeNull();
    expect(screen.getByTestId('book-pager')).toBeTruthy();
    expect(screen.getAllByTestId('screen-header-title')).toHaveLength(1);
    expect(headerTitle()).toBe('story.chaptersCopy.childhood.title');
    expect(screen.getAllByText('story.chapters.label')).toHaveLength(4);
    expect(screen.queryByLabelText('story.book.expand')).toBeNull();

    await fireEvent.press(screen.getByLabelText('story.book.collapse'));

    // Collapsing restores the split at the same chapter, not the cover.
    expect(screen.getByTestId('book-split')).toBeTruthy();
    expect(screen.queryByTestId('book-pager')).toBeNull();
    expect(headerTitle()).toBe('story.chaptersCopy.childhood.title');
    expect(screen.getAllByText('story.chapters.label')).toHaveLength(1);
    expect(screen.queryByLabelText('story.book.collapse')).toBeNull();
  });

  it('expands the front spread from its preface and restores the cover spread', async () => {
    await renderBook();
    await fireEvent.press(screen.getByText('story.book.enter'));

    // The toggle sits on the preface pane, so expanding must show the
    // preface itself rather than the chromeless jacket behind it.
    await fireEvent.press(screen.getAllByLabelText('story.book.expand')[0]);

    expect(screen.queryByTestId('book-split')).toBeNull();
    expect(screen.getByTestId('book-pager')).toBeTruthy();
    expect(headerTitle()).toBe('story.preface.title');
    expect(screen.getAllByTestId('screen-header-title')).toHaveLength(1);

    await fireEvent.press(screen.getByLabelText('story.book.collapse'));

    expect(screen.getByTestId('book-split')).toBeTruthy();
    expect(headerTitle()).toBe('story.title');
    expect(screen.getByText('story.preface.label')).toBeTruthy();
  });

  it('collapses a full-screen contents page onto the reading spread', async () => {
    await renderBook();
    await fireEvent.press(screen.getByText('story.book.enter'));
    await swipeToSpread(1);
    await fireEvent.press(screen.getAllByLabelText('story.book.expand')[0]);

    // Expanded is a normal pager, so the contents is a page of its own.
    await swipeToPage(3);
    expect(headerTitle()).toBe('story.book.contentsSubtitle');

    await fireEvent.press(screen.getByLabelText('story.book.collapse'));

    // In the split the contents is the left pane, so the page returns to the
    // chapter in the right pane and that chapter names the bar again.
    expect(screen.getByTestId('book-split')).toBeTruthy();
    expect(headerTitle()).toBe('story.chaptersCopy.childhood.title');
    expect(screen.getAllByText('story.chapters.label')).toHaveLength(1);
  });

  it('hides the split header with the right pane and restores it on a spread turn', async () => {
    await renderBook();
    await fireEvent.press(screen.getByText('story.book.enter'));
    await swipeToSpread(1);

    // Both spread headers are mounted, so both bodies fade together.
    const scroller = screen.getByTestId('chapter-scroll');
    await fireEvent(scroller, 'scroll', {
      nativeEvent: { contentOffset: { y: 10 } },
    });
    await fireEvent(scroller, 'scroll', {
      nativeEvent: { contentOffset: { y: 20 } },
    });
    await fireEvent(scroller, 'scroll', {
      nativeEvent: { contentOffset: { y: 30 } },
    });
    expect(hiddenHeaderBodies()).toBe(2);

    await swipeToSpread(0);
    expect(headerTitle()).toBe('story.title');
    expect(hiddenHeaderBodies()).toBe(0);
  });

  it('keeps the split header shown while the headerless contents pane scrolls', async () => {
    await renderBook();
    await fireEvent.press(screen.getByText('story.book.enter'));
    await swipeToSpread(1);

    const scroller = screen.getByTestId('book-contents-scroll');
    await fireEvent(scroller, 'scroll', {
      nativeEvent: { contentOffset: { y: 10 } },
    });
    await fireEvent(scroller, 'scroll', {
      nativeEvent: { contentOffset: { y: 20 } },
    });

    expect(hiddenHeaderBodies()).toBe(0);
  });
});
