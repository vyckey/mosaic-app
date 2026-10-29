import { render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { Dimensions, Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useSplitScreen } from '@/hooks/use-layout';
import { CONTENT_MAX_WIDTH, splitPaneWidth } from '@/theme/breakpoints';

import { RecordsCalendar } from '../RecordsCalendar';
import { RecordsMap } from '../RecordsMap';

jest.mock('@/hooks/use-layout', () => ({
  ...jest.requireActual('@/hooks/use-layout'),
  useSplitScreen: jest.fn(),
}));

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn() },
}));

jest.mock('@/i18n/useI18n', () => ({
  useI18n: () => ({ t: (key: string) => key }),
}));

const mockSplit = useSplitScreen as unknown as jest.Mock;

/** Stand-in for the search bar + view switcher slot the master pane passes in */
const HEADER = 'PAGE_CHROME';

/** Renders inside the app's safe-area frame, like every screen */
function renderView(ui: ReactNode) {
  return render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 47, left: 0, right: 0, bottom: 34 },
      }}
    >
      {ui}
    </SafeAreaProvider>,
  );
}

const headerSlot = <Text>{HEADER}</Text>;

interface JsonNode {
  type: string;
  props: Record<string, unknown>;
  children?: Array<JsonNode | string>;
}

/** Host tree of the rendered output (single root for these views) */
function tree(): JsonNode[] {
  const json = screen.toJSON();
  return (Array.isArray(json) ? json : [json]).filter(
    (node): node is JsonNode => node != null,
  );
}

/**
 * Number of page scrollers in the tree: `RecordsPageScroll` is the only
 * scroll container in these views — one in the stacked phone layout, one
 * per pane in the wide-window split.
 */
function countScrollers(): number {
  let count = 0;

  const walk = (node: JsonNode | string) => {
    if (typeof node === 'string') return;
    if (/scroll/i.test(node.type)) count += 1;
    node.children?.forEach(walk);
  };

  tree().forEach(walk);
  return count;
}

/**
 * Width of the split's left pane (first child of the `flex-row` container),
 * read back from the inline style the pane renders with.
 */
function leftPaneWidth(): number | undefined {
  const findRow = (node: JsonNode | string): JsonNode | undefined => {
    if (typeof node === 'string') return undefined;
    const className = String(node.props.className ?? '');
    if (className.includes('flex-row')) {
      const left = node.children?.find(
        (child) => typeof child !== 'string' && String(child.props.className ?? '').includes('border-r'),
      );
      if (left && typeof left !== 'string') return left;
    }
    for (const child of node.children ?? []) {
      const found = findRow(child);
      if (found) return found;
    }
    return undefined;
  };

  for (const node of tree()) {
    const pane = findRow(node);
    if (pane) {
      const style = pane.props.style as { width?: number } | undefined;
      return style?.width;
    }
  }
  return undefined;
}

beforeEach(() => {
  jest.clearAllMocks();
});

/**
 * The calendar and map views self-arrange (docs/responsive.md §3.2.6):
 * stacked phone path = one page scroller; ≥768 = two panes (visual left,
 * list right), each with its own scroller, the header moved into the left
 * pane. The left pane width follows `splitPaneWidth`
 * (min(760 content column, half the window)).
 */
describe('RecordsCalendar panes', () => {
  it('keeps a single stacked scroller on narrow windows', async () => {
    mockSplit.mockReturnValue(false);

    await renderView(<RecordsCalendar header={headerSlot} />);

    expect(screen.getByText(HEADER)).not.toBeNull();
    // Both halves render — stacked, inside one scroller
    expect(screen.getByText('records.photoShape.rounded')).not.toBeNull();
    expect(screen.getByText('records.dateFormat')).not.toBeNull();
    expect(countScrollers()).toBe(1);
  });

  it('splits into calendar and list panes on wide windows', async () => {
    mockSplit.mockReturnValue(true);

    await renderView(<RecordsCalendar header={headerSlot} />);

    // Header + calendar (left pane) and the day list (right pane) coexist
    expect(screen.getByText(HEADER)).not.toBeNull();
    expect(screen.getByText('records.photoShape.rounded')).not.toBeNull();
    expect(screen.getByText('records.dateFormat')).not.toBeNull();
    // One scroller per pane
    expect(countScrollers()).toBe(2);
    // Left pane width comes from the breakpoints helper, not a fixed 50%
    expect(leftPaneWidth()).toBe(
      splitPaneWidth(Dimensions.get('window').width, {
        ratio: 0.4,
        max: CONTENT_MAX_WIDTH,
      }),
    );
  });
});

describe('RecordsMap panes', () => {
  it('keeps a single stacked scroller on narrow windows', async () => {
    mockSplit.mockReturnValue(false);

    await renderView(<RecordsMap header={headerSlot} />);

    expect(screen.getByText(HEADER)).not.toBeNull();
    // Map/stats half and featured-list half render inside one scroller
    expect(screen.getByText('records.cities')).not.toBeNull();
    expect(screen.getByText('records.featuredLocation')).not.toBeNull();
    expect(countScrollers()).toBe(1);
  });

  it('splits into map and list panes on wide windows', async () => {
    mockSplit.mockReturnValue(true);

    await renderView(<RecordsMap header={headerSlot} />);

    expect(screen.getByText(HEADER)).not.toBeNull();
    expect(screen.getByText('records.cities')).not.toBeNull();
    expect(screen.getByText('records.featuredLocation')).not.toBeNull();
    // One scroller per pane
    expect(countScrollers()).toBe(2);
    expect(leftPaneWidth()).toBe(
      splitPaneWidth(Dimensions.get('window').width, {
        ratio: 0.4,
        max: CONTENT_MAX_WIDTH,
      }),
    );
  });
});
