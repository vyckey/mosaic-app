import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ScrollView,
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
} from 'react-native';

import { MosaicSplitView, resolveMasterWidth } from '@/components/mosaic';

/**
 * Spreads of the wide-window book, in swipe order.
 *
 * Compact walks cover and preface as two pages of one pager; a wide window
 * has room for both at once, so they merge into a single spread and the
 * reading spread only follows a swipe later. Exported because `BookScreen`
 * derives the same two states from its own `page` — it never imports the
 * other way round, so neither file owns the other's numbers.
 */
export const FRONT_SPREAD = 0;
export const READING_SPREAD = 1;
const LAST_SPREAD = READING_SPREAD;

export interface BookSplitViewProps {
  /**
   * Spread on stage (0 = cover·preface · 1 = contents·reading). Controlled:
   * the parent moves it for CTAs, the chapter nav sheet and deep links; the
   * reader moves it by swiping.
   */
  spread: number;
  /** The reader settled on a new spread (swipe) */
  onSpreadChange: (spread: number) => void;
  /**
   * The floating bar (`MosaicScreenHeader`), mounted once per spread over
   * that spread's **right** pane — the left half (jacket, contents) stays
   * chromeless, so the jacket still runs to the fold with nothing on it.
   * Two instances, the way the phone pager mounts a page per screenful:
   * both name the spread on stage, and the parent only ever builds one bar.
   */
  header: ReactNode;
  /** The jacket — left half of the front spread */
  cover: ReactNode;
  /** The preface — right half of the front spread */
  preface: ReactNode;
  /** The contents — left half of the reading spread; picking a row swaps the right */
  contents: ReactNode;
  /** The reading side: the active chapter page, or the ending page */
  right: ReactNode;
}

/**
 * Wide-window form of the book (docs/responsive.md §5): the window holds
 * two half-window spreads, one swipe apart —
 *
 * ```
 * ┌───────────────────┬───────────────────┐           ┌───────────────────┬────────────────────┐
 * │                   │▒▒▒▒▒▒▒▒bar▒▒▒▒▒▒▒▒│  ──────►  │                   │▒▒▒▒▒▒▒▒bar▒▒▒▒▒▒▒▒▒│
 * │ jacket            │ preface           │           │ contents          │ CH01 … CH04/ending │
 * └───────────────────┴───────────────────┘           └───────────────────┴────────────────────┘
 *              front spread                                reading spread
 * ```
 *
 * The floating bar rides the **right** pane of each spread, so the left
 * half — jacket, contents — stays chromeless and the jacket still runs to
 * the fold with nothing over it.
 *
 * The front spread is 50 / 50 by decision: the jacket and the preface the
 * phone layout shows one after the other share the window evenly, because
 * neither is being read yet. The reading spread is not even — the contents
 * takes the master-detail master width (`resolveMasterWidth`: `clamp(320,
 * 34% of the window, 400)`, never more than half) and the chapter takes
 * everything left over, so prose gets the room while the table of contents
 * reads at the same sidebar size as every other master pane in the app.
 * The book
 * opens on the front spread, so the chapter never appears before the book
 * has been opened; only a swipe turns to the reading spread. The reader
 * turns spreads (the same `pagingEnabled` trick as the phone layout, one
 * axis, whole window); inside the reading spread the right pane never
 * swipes — selection happens on the contents rows, so the two panes cannot
 * fight over a gesture.
 *
 * The arrangement of each spread is the shared `MosaicSplitView` — the same
 * fold hairline and pane classes `RecordsCalendar`, `RecordsMap` and
 * `MeScreen` render — so only the spread pager is book-specific. What stays
 * here is the breakpoint decision: the book has a third state the other
 * splits do not (the doorway owning the whole window), so `BookScreen`
 * chooses *when* to render this rather than branching inside it.
 *
 * It is deliberately not a `MosaicMasterDetailView`: that one exists for
 * the route-level master-detail pattern and hands out `useSplitSelect()`,
 * which turns a master row into `router.replace` of the detail route. The
 * book is one route whose right pane is local state — the handler would
 * remount `BookScreen` and drop the cover stage, the update hint and every
 * chapter's scroll position.
 */
export function BookSplitView({
  spread,
  onSpreadChange,
  header,
  cover,
  preface,
  contents,
  right,
}: BookSplitViewProps) {
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();

  /**
   * Width of the contents sidebar on the reading spread: the master-detail
   * master width — `clamp(320, 34% of the window, 400)`, capped at half the
   * window — so the left pane reads at the same size as every other master
   * pane in the app and grows with the window instead of sitting at a
   * phone-ish fixed value. Its rows truncate (`numberOfLines`) rather than
   * widen, so the contents never needs more than this.
   */
  const contentsWidth = resolveMasterWidth(windowWidth);

  const pagerRef = useRef<ScrollViewInstance>(null);
  // Measured spread box: every spread is exactly one pager wide/tall so
  // `pagingEnabled` snaps on the boundary (mirrors `BookScreen`).
  const [spreadSize, setSpreadSize] = useState({
    width: windowWidth,
    height: windowHeight,
  });
  /**
   * Bumped by every layout pass — the same counter trick `BookScreen`
   * uses: a fresh mount can report the very same size, and a plain
   * "has laid out" boolean would then never re-align the pager.
   */
  const [layoutTick, setLayoutTick] = useState(0);

  const handleLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setLayoutTick((tick) => tick + 1);
    setSpreadSize((previous) =>
      previous.width === width && previous.height === height
        ? previous
        : { width, height },
    );
  };

  // Park the pager under the spread the parent asks for. Programmatic turns
  // (the doorway's "enter", the front-matter CTAs, a nav-sheet pick, a deep
  // link, coming back from a rotation) all arrive here, and the window can
  // resize under the reader, so this runs on every change.
  useEffect(() => {
    if (spreadSize.width <= 0) return;
    pagerRef.current?.scrollTo({
      x: spread * spreadSize.width,
      animated: false,
    });
  }, [spread, layoutTick, spreadSize.width]);

  const handleMomentumEnd = (
    event: NativeSyntheticEvent<NativeScrollEvent>,
  ) => {
    if (spreadSize.width <= 0) return;
    const next = Math.round(
      event.nativeEvent.contentOffset.x / spreadSize.width,
    );
    if (next === spread) return;
    onSpreadChange(Math.max(FRONT_SPREAD, Math.min(next, LAST_SPREAD)));
  };

  /**
   * A spread's right pane: the floating bar over the page body.
   *
   * The bar is an absolute overlay, so it anchors to this column and
   * therefore covers exactly the right half of the window — the left pane
   * never sees it. The column takes `flex-1` so the body below keeps
   * filling the pane the way it does when passed straight to the split.
   */
  const rightPane = (body: ReactNode) => (
    <View className="flex-1" testID="book-spread-right">
      {header}
      {body}
    </View>
  );

  // The wrapper carries the tests' handle; the row, the fold hairline and
  // the pane classes of each spread all come from the shared arrangement —
  // only the pane width differs per spread, and both forms go straight
  // through `MosaicSplitWidth`: a share for the front spread, points for
  // the reading one.
  return (
    <View className="flex-1" testID="book-split">
      <ScrollView
        ref={pagerRef}
        testID="book-spreads"
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onLayout={handleLayout}
        onMomentumScrollEnd={handleMomentumEnd}
        className="flex-1"
      >
        <View style={spreadSize}>
          <MosaicSplitView
            leftWidth="50%"
            left={cover}
            right={rightPane(preface)}
          />
        </View>
        <View style={spreadSize}>
          <MosaicSplitView
            leftWidth={contentsWidth}
            left={contents}
            right={rightPane(right)}
          />
        </View>
      </ScrollView>
    </View>
  );
}
