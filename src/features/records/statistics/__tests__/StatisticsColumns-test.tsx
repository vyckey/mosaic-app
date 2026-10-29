import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useWindowClass } from '@/hooks/use-layout';

import { StatisticsScreen } from '../StatisticsScreen';

jest.mock('@/hooks/use-layout', () => ({
  ...jest.requireActual('@/hooks/use-layout'),
  useWindowClass: jest.fn(),
}));

jest.mock('expo-router', () => ({
  router: { back: jest.fn(), push: jest.fn(), replace: jest.fn() },
}));

jest.mock('@/i18n/useI18n', () => ({
  useI18n: () => ({ t: (key: string) => key, locale: 'en' }),
}));

// Victory paints with Skia; the tests only need the component tree, never the
// pixels — the render-prop charts are stubbed to plain Views.
jest.mock('victory-native', () => {
  const React = require('react');
  const { View } = require('react-native');

  const renderChildren = (children: unknown) =>
    typeof children === 'function'
      ? children({
          points: {},
          chartBounds: { top: 0, bottom: 0, left: 0, right: 0 },
        })
      : children;

  return {
    CartesianChart: ({ children }: { children?: unknown }) =>
      React.createElement(View, null, renderChildren(children)),
    PolarChart: ({ children }: { children?: unknown }) =>
      React.createElement(View, null, renderChildren(children)),
    Pie: {
      Chart: ({ children }: { children?: unknown }) =>
        React.createElement(View, null, renderChildren(children)),
      Slice: () => null,
    },
    Line: () => null,
    Area: () => null,
    Scatter: () => null,
    Bar: () => null,
  };
});

jest.mock('@shopify/react-native-skia', () => ({ matchFont: () => null }));

const mockWindowClass = useWindowClass as unknown as jest.Mock;

/** Renders inside the app's safe-area frame, like every screen */
function renderScreen(ui: ReactNode) {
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

interface JsonNode {
  type: string;
  props: Record<string, unknown>;
  children?: (JsonNode | string)[];
}

/** Host tree of the rendered output (single root for this screen) */
function tree(): JsonNode[] {
  const json = screen.toJSON();
  return (Array.isArray(json) ? json : [json]).filter(
    (node): node is JsonNode => node != null,
  );
}

/** Every text string rendered inside `root` (the mock `t` returns keys) */
function textsIn(root: JsonNode): string[] {
  const texts: string[] = [];

  const walk = (node: JsonNode | string) => {
    if (typeof node === 'string') {
      texts.push(node);
      return;
    }
    node.children?.forEach(walk);
  };

  walk(root);
  return texts;
}

/** Flat text order of the whole page — used for stacked-vs-row ordering */
function allTexts(): string[] {
  return tree().flatMap((node) => textsIn(node));
}

/**
 * The wide layout's body row: the `flex-row` container whose left column
 * holds the Records block and whose right column holds the Emotions block.
 * Undefined while stacked — no wrapper groups the two cards then.
 */
function contentRow(): JsonNode | undefined {
  const walk = (node: JsonNode | string): JsonNode | undefined => {
    if (typeof node === 'string') return undefined;
    if (String(node.props.className ?? '').includes('flex-row')) {
      const [left, right] = (node.children ?? []).filter(
        (child): child is JsonNode => typeof child !== 'string',
      );
      if (
        left &&
        right &&
        textsIn(left).includes('statistics.recordsActivity') &&
        textsIn(right).includes('statistics.moodTrend')
      ) {
        return node;
      }
    }
    for (const child of node.children ?? []) {
      const found = walk(child);
      if (found) return found;
    }
    return undefined;
  };

  for (const node of tree()) {
    const row = walk(node);
    if (row) return row;
  }
  return undefined;
}

/** The row's two column wrappers, left first */
function columns(): [JsonNode, JsonNode] {
  const row = contentRow();
  if (!row) throw new Error('expected the side-by-side content row');
  const [left, right] = (row.children ?? []).filter(
    (child): child is JsonNode => typeof child !== 'string',
  );
  if (!left || !right) throw new Error('expected two columns in the row');
  return [left, right];
}

beforeEach(() => {
  jest.clearAllMocks();
});

/**
 * The statistics body re-arranges by window class (docs/responsive.md §5):
 * compact keeps the original stacked page (Records above Emotions); medium
 * and up put Records left / Emotions right in one row under the full-width
 * controls. Width-only — no orientation check.
 */
describe('StatisticsScreen columns', () => {
  it('keeps the stacked page on compact windows', async () => {
    mockWindowClass.mockReturnValue('compact');

    await renderScreen(<StatisticsScreen />);

    expect(screen.getByText('statistics.recordsActivity')).not.toBeNull();
    expect(screen.getByText('statistics.moodTrend')).not.toBeNull();
    // No wrapper groups the two blocks…
    expect(contentRow()).toBeUndefined();
    // …and Records still reads above Emotions
    const texts = allTexts();
    expect(texts.indexOf('statistics.recordsActivity')).toBeLessThan(
      texts.indexOf('statistics.moodTrend'),
    );
  });

  it('puts Records left and Emotions right from medium up', async () => {
    mockWindowClass.mockReturnValue('medium');

    await renderScreen(<StatisticsScreen />);

    const [left, right] = columns();
    // Left = Records block only, right = Emotions block only
    expect(textsIn(left)).toContain('statistics.recordsActivity');
    expect(textsIn(left)).not.toContain('statistics.moodTrend');
    expect(textsIn(right)).toContain('statistics.moodTrend');
    expect(textsIn(right)).not.toContain('statistics.recordsActivity');
    // Both columns flex to share the row width
    expect(String(left.props.className)).toContain('flex-1');
    expect(String(right.props.className)).toContain('flex-1');
  });

  it('keeps the year insight full width in the stacked layout', async () => {
    mockWindowClass.mockReturnValue('compact');

    await renderScreen(<StatisticsScreen />);
    fireEvent.press(
      screen.getByRole('tab', { name: 'statistics.dimension.year' }),
    );

    // The dimension switch re-renders asynchronously — wait for the year view
    await waitFor(() =>
      expect(screen.getByText('statistics.yearInReview')).not.toBeNull(),
    );
    // Cover sits at the top of the Records block, before its activity chart
    const texts = allTexts();
    expect(texts.indexOf('statistics.yearInReview')).toBeLessThan(
      texts.indexOf('statistics.recordsActivity'),
    );
    // Between the two blocks, as before
    expect(texts.indexOf('statistics.recordsActivity')).toBeLessThan(
      texts.indexOf('statistics.moreInsights'),
    );
    expect(texts.indexOf('statistics.moreInsights')).toBeLessThan(
      texts.indexOf('statistics.moodTrend'),
    );
    expect(contentRow()).toBeUndefined();
  });

  it('moves the year insight below both columns when side by side', async () => {
    mockWindowClass.mockReturnValue('medium');

    await renderScreen(<StatisticsScreen />);
    fireEvent.press(
      screen.getByRole('tab', { name: 'statistics.dimension.year' }),
    );

    await waitFor(() =>
      expect(screen.getByText('statistics.yearInReview')).not.toBeNull(),
    );
    // Full-width footer: outside the row, reading after both columns
    const [left, right] = columns();
    expect(textsIn(left)).not.toContain('statistics.moreInsights');
    expect(textsIn(right)).not.toContain('statistics.moreInsights');
    // The year cover travels with the Records block in the left column
    expect(textsIn(left)).toContain('statistics.yearInReview');
    expect(textsIn(right)).not.toContain('statistics.yearInReview');
    const texts = allTexts();
    expect(texts.indexOf('statistics.moreInsights')).toBeGreaterThan(
      texts.indexOf('statistics.recordsActivity'),
    );
    expect(texts.indexOf('statistics.moreInsights')).toBeGreaterThan(
      texts.indexOf('statistics.moodTrend'),
    );
  });
});
