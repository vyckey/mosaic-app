import {
  fireEvent,
  render as renderWithLibrary,
  screen,
} from '@testing-library/react-native';
import { Dimensions } from 'react-native';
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

/** The header renames itself to the page currently on screen. */
function headerTitle() {
  return screen.getByTestId('screen-header-title').props.children as string;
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
  // The font-size sheet writes the global preference; start every test from
  // the shipped default so the suites cannot leak state into each other.
  useSettingsStore.getState().resetSettings();
});

describe('BookScreen', () => {
  it('opens on the entrance page with the book named in the header', async () => {
    await renderBook();

    expect(headerTitle()).toBe('story.title');
    expect(screen.getByText('story.cover.title')).toBeTruthy();
    expect(screen.getByText('story.cover.subtitle')).toBeTruthy();
    expect(screen.getByText('story.book.enter')).toBeTruthy();
  });

  it('turns entrance → chromeless cover → preface → contents', async () => {
    await renderBook();

    await fireEvent.press(screen.getByText('story.book.enter'));

    // The cover is the one page without a bar: the jacket owns the screen,
    // status bar included.
    expect(screen.queryByTestId('screen-header-title')).toBeNull();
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
    await fireEvent.press(evidenceLine);

    expect(screen.getByText('story.book.evidenceTitle')).toBeTruthy();
    // Both kinds of provenance are listed: records and life events.
    expect(screen.getByText('story.detail.sheetTitle')).toBeTruthy();
    expect(screen.getByText('story.detail.events')).toBeTruthy();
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
});
