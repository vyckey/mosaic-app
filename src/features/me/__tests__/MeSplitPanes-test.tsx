import { render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { Dimensions } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useSplitScreen } from '@/hooks/use-layout';
import { splitPaneWidth } from '@/theme/breakpoints';

import { MeScreen } from '../MeScreen';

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

/**
 * Number of page scrollers in the tree: `MeScroll` is the only scroll
 * container on this screen — one for the stacked phone page, one per pane
 * in the wide-window split.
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
 * The split's left pane: the `border-r` child of the `flex-row` row (the
 * same convention as MosaicSplitView / the records panes). Undefined while
 * stacked — the phone layout has no divided panes.
 */
function leftPane(): JsonNode | undefined {
  const findRow = (node: JsonNode | string): JsonNode | undefined => {
    if (typeof node === 'string') return undefined;
    const className = String(node.props.className ?? '');
    if (className.includes('flex-row')) {
      const left = node.children?.find(
        (child) =>
          typeof child !== 'string' &&
          String(child.props.className ?? '').includes('border-r'),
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
    if (pane) return pane;
  }
  return undefined;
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

beforeEach(() => {
  jest.clearAllMocks();
});

/**
 * The Me tab self-arranges on wide windows (docs/responsive.md §3.2.7):
 * identity column (avatar + account buttons) left, the four self-discovery
 * modules right; the phone path stays one stacked scroller. The pane width
 * comes from `splitPaneWidth` (min(400, 40% of the window)).
 */
describe('MeScreen panes', () => {
  it('keeps the stacked phone layout on narrow windows', async () => {
    mockSplit.mockReturnValue(false);

    await renderScreen(<MeScreen />);

    // Identity header, section heading, modules and account buttons all
    // render, in one scroller — no login-description line any more
    // Nickname comes from mock data, not i18n (it is a proper name)
    expect(screen.getByText('Vyckey')).not.toBeNull();
    expect(screen.getByText('me.usageDays')).not.toBeNull();
    expect(screen.getByText('me.usageRecords')).not.toBeNull();
    expect(screen.queryByText('me.loginToSync')).toBeNull();
    expect(screen.getByText('me.modulesTitle')).not.toBeNull();
    expect(screen.getByText('me.modulesSubtitle')).not.toBeNull();
    expect(screen.getByText('me.modules.portrait')).not.toBeNull();
    expect(screen.getByText('me.modules.portraitSubtitle')).not.toBeNull();
    expect(screen.getByText('me.loginRegister')).not.toBeNull();
    expect(countScrollers()).toBe(1);
    // No divided panes at all
    expect(leftPane()).toBeUndefined();
  });

  it('splits into identity and modules panes on wide windows', async () => {
    mockSplit.mockReturnValue(true);

    await renderScreen(<MeScreen />);

    // One scroller per pane
    expect(countScrollers()).toBe(2);

    const pane = leftPane();
    expect(pane).toBeDefined();
    // Left pane width comes from the breakpoints helper, not a fixed ratio
    const paneStyle = pane?.props.style as { width?: number } | undefined;
    expect(paneStyle?.width).toBe(
      splitPaneWidth(Dimensions.get('window').width, { ratio: 0.4, max: 400 }),
    );
    // Left = avatar state (nickname + usage line) + account buttons…
    const leftTexts = textsIn(pane as JsonNode);
    expect(leftTexts).toContain('Vyckey');
    expect(leftTexts).toContain('me.usageDays');
    expect(leftTexts).toContain('me.usageRecords');
    expect(leftTexts).toContain('me.loginRegister');
    // …right = heading + the four self-discovery modules, none on the left
    expect(leftTexts).not.toContain('me.modulesTitle');
    expect(leftTexts).not.toContain('me.modules.portrait');
    expect(leftTexts).not.toContain('me.modules.portraitSubtitle');
    expect(screen.getByText('me.modulesTitle')).not.toBeNull();
    expect(screen.getByText('me.modules.story')).not.toBeNull();
  });
});
