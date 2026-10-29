import { render, screen } from '@testing-library/react-native';
import { Pressable, Text, View } from 'react-native';

import { useSplitSelect } from '../MosaicMasterDetailView';
import { MosaicSplitView } from '../MosaicSplitView';

/** Reports whether a selection context is available at this depth */
function SelectConsumer() {
  const select = useSplitSelect();
  return <Text>{select ? 'in-master-detail' : 'arrangement-only'}</Text>;
}

/** Rendered host node, narrowed enough to read the props we assert on */
type JsonNode = {
  props?: { className?: unknown; style?: unknown };
  children?: unknown[];
};

/** Host node whose className contains `token`, searching the whole tree */
function findByClass(token: string): JsonNode | undefined {
  const json = screen.toJSON();
  const nodes = Array.isArray(json) ? json : [json];

  const walk = (node: unknown): JsonNode | undefined => {
    if (node == null || typeof node !== 'object') return undefined;
    const record = node as JsonNode;
    if (String(record.props?.className ?? '').includes(token)) return record;
    for (const child of record.children ?? []) {
      const found = walk(child);
      if (found) return found;
    }
    return undefined;
  };

  for (const node of nodes) {
    const found = walk(node);
    if (found) return found;
  }
  return undefined;
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe('MosaicSplitView', () => {
  it('renders both panes side by side', async () => {
    await render(
      <MosaicSplitView
        leftWidth={320}
        left={<Text testID="left">list</Text>}
        right={<Text testID="right">detail</Text>}
      />,
    );

    expect(screen.getByTestId('left')).toBeTruthy();
    expect(screen.getByTestId('right')).toBeTruthy();
  });

  it('sizes the left pane from the caller and draws the hairline fold', async () => {
    await render(
      <MosaicSplitView leftWidth={384} left={<View />} right={<View />} />,
    );

    const left = findByClass('border-r');
    expect(left).toBeDefined();
    expect(left?.props?.style).toEqual({ width: 384 });
    // The shared pane convention: never squeezed, never spilling
    expect(String(left?.props?.className)).toContain('shrink-0');
    expect(String(left?.props?.className)).toContain('overflow-hidden');

    const right = findByClass('min-w-0');
    expect(right).toBeDefined();
    expect(String(right?.props?.className)).toContain('flex-1');
  });

  it('accepts a percentage width, handed straight to the layout engine', async () => {
    await render(
      <MosaicSplitView leftWidth="50%" left={<View />} right={<View />} />,
    );

    const left = findByClass('border-r');
    expect(left).toBeDefined();
    // No window math on our side: the row resolves the share itself
    expect(left?.props?.style).toEqual({ width: '50%' });
  });

  it('carries no selection context — that belongs to the master-detail view', async () => {
    await render(
      <MosaicSplitView
        leftWidth={320}
        left={<SelectConsumer />}
        right={<Pressable />}
      />,
    );

    // Arrangement only: a row inside must still fall back to plain push
    expect(screen.getByText('arrangement-only')).toBeTruthy();
  });
});
