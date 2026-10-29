import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { useWindowClass } from '@/hooks/use-layout';

import { MosaicMediaCard } from '../MosaicMediaCard';
import { MosaicText } from '../MosaicText';

jest.mock('@/hooks/use-layout', () => ({
  ...jest.requireActual('@/hooks/use-layout'),
  useWindowClass: jest.fn(),
}));

const mockWindowClass = useWindowClass as unknown as jest.Mock;

const IMAGE = { uri: 'https://example.com/mountain.jpg' };
const IMAGE_PROPS = { image: IMAGE, imageAccessibilityLabel: 'A mountain lake' };
const META = '2026-12-19 · Hangzhou, Zhejiang';
const TEXT_PROPS = {
  content: 'A quiet morning by the lake.',
  meta: META,
};

interface JsonNode {
  props?: Record<string, unknown>;
  children?: (JsonNode | string)[];
}

/** Flat text order in the rendered tree, for asserting vertical slot order. */
function allTexts(): string[] {
  const texts: string[] = [];

  const walk = (node: unknown) => {
    if (typeof node === 'string') {
      texts.push(node);
      return;
    }
    if (node == null || typeof node !== 'object') return;
    for (const child of (node as JsonNode).children ?? []) {
      walk(child);
    }
  };

  const json = screen.toJSON();
  for (const node of Array.isArray(json) ? json : [json]) {
    walk(node);
  }
  return texts;
}

function baseProps() {
  return {
    ...IMAGE_PROPS,
    ...TEXT_PROPS,
  };
}

/** Whether any host node in the rendered tree has a matching class token. */
function hasClass(token: string): boolean {
  const walk = (node: unknown): boolean => {
    if (node == null || typeof node !== 'object') return false;
    const record = node as JsonNode;
    if (String(record.props?.className ?? '').includes(token)) return true;
    return (record.children ?? []).some(walk);
  };

  const json = screen.toJSON();
  return (Array.isArray(json) ? json : [json]).some(walk);
}

/** Every rendered node whose className contains the given class token. */
function nodesWithClass(token: string): JsonNode[] {
  const matches: JsonNode[] = [];
  const walk = (node: unknown) => {
    if (node == null || typeof node !== 'object') return;
    const record = node as JsonNode;
    if (
      String(record.props?.className ?? '')
        .split(/\s+/)
        .includes(token)
    ) {
      matches.push(record);
    }
    for (const child of record.children ?? []) {
      walk(child);
    }
  };

  const json = screen.toJSON();
  for (const node of Array.isArray(json) ? json : [json]) {
    walk(node);
  }
  return matches;
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe('MosaicMediaCard', () => {
  it('stacks image, copy, meta and footer in compact windows', async () => {
    mockWindowClass.mockReturnValue('compact');

    await render(
      <MosaicMediaCard
        {...baseProps()}
        testID="media-card"
        footer={
          <MosaicText testID="card-footer" variant="caption">
            View details
          </MosaicText>
        }
      />,
    );

    const root = screen.getByTestId('media-card');
    expect(String(root.props.className)).toContain('flex-col');
    expect(String(root.props.className)).not.toContain('flex-row');

    // Vertical reading order: image slot (unlabelled in text), copy, generic
    // meta, then the optional footer at the bottom.
    const texts = allTexts();
    expect(texts.indexOf('A quiet morning by the lake.')).toBeGreaterThan(-1);
    expect(texts.indexOf(META)).toBeGreaterThan(
      texts.indexOf('A quiet morning by the lake.'),
    );
    expect(texts.indexOf('View details')).toBeGreaterThan(texts.indexOf(META));

    // The image wrapper is full-width in this stack.
    const image = screen.getByLabelText('A mountain lake');
    expect(image.props.accessibilityRole).toBe('image');
    expect(String(image.props.className)).toContain('w-full');
    expect(hasClass('justify-between')).toBe(false);
  });

  it('keeps the image on top in compact windows even when right is asked for', async () => {
    mockWindowClass.mockReturnValue('compact');

    await render(
      <MosaicMediaCard {...baseProps()} imagePosition="right" testID="card" />,
    );

    const root = screen.getByTestId('card');
    expect(String(root.props.className)).toContain('flex-col');
    expect(String(root.props.className)).not.toContain('flex-row-reverse');
  });

  it('switches to the image-left row from medium up', async () => {
    mockWindowClass.mockReturnValue('medium');

    await render(<MosaicMediaCard {...baseProps()} testID="card" />);

    const root = screen.getByTestId('card');
    expect(String(root.props.className)).toContain('flex-row');
    expect(String(root.props.className)).not.toContain('flex-row-reverse');

    const image = screen.getByLabelText('A mountain lake');
    expect(String(image.props.className)).toContain('w-2/5');
    expect(String(image.props.className)).toContain('shrink-0');

    const copy = screen.getByText('A quiet morning by the lake.');
    expect(String(copy.props.className)).toContain('text-body');
  });

  it('keeps the rounded card radius by default and supports square corners', async () => {
    mockWindowClass.mockReturnValue('compact');

    const view = await render(
      <MosaicMediaCard {...baseProps()} testID="rounded-card" />,
    );
    expect(
      StyleSheet.flatten(screen.getByTestId('rounded-card').props.style)
        .borderRadius,
    ).toBe(16);
    expect(
      StyleSheet.flatten(screen.getByLabelText('A mountain lake').props.style)
        .borderRadius,
    ).toBe(16);

    await view.rerender(
      <MosaicMediaCard
        {...baseProps()}
        radius="none"
        testID="square-card"
      />,
    );
    expect(
      StyleSheet.flatten(screen.getByTestId('square-card').props.style)
        .borderRadius,
    ).toBe(0);
    expect(
      StyleSheet.flatten(screen.getByLabelText('A mountain lake').props.style)
        .borderRadius,
    ).toBe(0);
  });

  it('accepts a raw custom card radius', async () => {
    mockWindowClass.mockReturnValue('compact');

    await render(
      <MosaicMediaCard {...baseProps()} radius={6} testID="custom-card" />,
    );

    expect(
      StyleSheet.flatten(screen.getByTestId('custom-card').props.style)
        .borderRadius,
    ).toBe(6);
    expect(
      StyleSheet.flatten(screen.getByLabelText('A mountain lake').props.style)
        .borderRadius,
    ).toBe(6);
  });

  it('pins copy and meta to the top and the footer to the bottom beside a side image', async () => {
    mockWindowClass.mockReturnValue('medium');

    await render(
      <MosaicMediaCard
        {...baseProps()}
        footer={<MosaicText variant="caption">View details</MosaicText>}
        testID="card"
      />,
    );

    const columns = nodesWithClass('justify-between');
    expect(columns).toHaveLength(1);
    const text = allTexts().join(' | ');
    expect(text).toContain('A quiet morning by the lake.');
    expect(text).toContain(META);
    expect(text.indexOf('View details')).toBeGreaterThan(text.indexOf(META));
  });

  it('flips to the image-right row in expanded windows', async () => {
    mockWindowClass.mockReturnValue('expanded');

    await render(
      <MosaicMediaCard {...baseProps()} imagePosition="right" testID="card" />,
    );

    const root = screen.getByTestId('card');
    expect(String(root.props.className)).toContain('flex-row-reverse');

    const image = screen.getByLabelText('A mountain lake');
    expect(String(image.props.className)).toContain('w-2/5');
  });

  it('can keep the stacked top layout on wide windows', async () => {
    mockWindowClass.mockReturnValue('expanded');

    await render(
      <MosaicMediaCard {...baseProps()} imagePosition="top" testID="card" />,
    );

    const root = screen.getByTestId('card');
    expect(String(root.props.className)).toContain('flex-col');
    expect(String(root.props.className)).not.toContain('flex-row');
    expect(
      String(screen.getByLabelText('A mountain lake').props.className),
    ).toContain('w-full');
    expect(hasClass('w-2/5')).toBe(false);
  });

  it('renders copy, meta and footer without a media slot when no image is supplied', async () => {
    mockWindowClass.mockReturnValue('compact');

    await render(
      <MosaicMediaCard
        {...TEXT_PROPS}
        imageAccessibilityLabel="Should not be rendered"
        footer={
          <MosaicText testID="card-footer" variant="caption">
            View details
          </MosaicText>
        }
        testID="card"
      />,
    );

    const root = screen.getByTestId('card');
    expect(String(root.props.className)).toContain('flex-col');
    expect(screen.queryByLabelText('Should not be rendered')).toBeNull();
    expect(hasClass('w-2/5')).toBe(false);
    expect(allTexts()).toEqual([
      'A quiet morning by the lake.',
      META,
      'View details',
    ]);
  });

  it('does not leave an empty media column on wide cards without an image', async () => {
    mockWindowClass.mockReturnValue('expanded');

    await render(
      <MosaicMediaCard
        {...TEXT_PROPS}
        imagePosition="right"
        testID="card"
      />,
    );

    const root = screen.getByTestId('card');
    expect(String(root.props.className)).toContain('flex-col');
    expect(String(root.props.className)).not.toContain('flex-row');
    expect(hasClass('w-2/5')).toBe(false);
    expect(screen.getByText('A quiet morning by the lake.')).toBeTruthy();
  });

  it('leaves optional meta and footer slots out when they are not provided', async () => {
    mockWindowClass.mockReturnValue('compact');

    await render(<MosaicMediaCard content="Just the copy." />);

    expect(screen.queryByTestId('card-footer')).toBeNull();
    expect(allTexts()).toEqual(['Just the copy.']);
  });

  it('turns the whole card into a pressable with a sensible default label', async () => {
    mockWindowClass.mockReturnValue('compact');
    const onPress = jest.fn();

    await render(
      <MosaicMediaCard
        {...baseProps()}
        onPress={onPress}
        testID="pressable-card"
      />,
    );

    const card = screen.getByRole('button', {
      name: 'A quiet morning by the lake.',
    });
    fireEvent.press(card);
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('pressable-card')).toBe(card);
  });

  it('honours an explicit press accessibility label', async () => {
    mockWindowClass.mockReturnValue('compact');

    await render(
      <MosaicMediaCard
        {...baseProps()}
        onPress={jest.fn()}
        accessibilityLabel="Open this memory"
      />,
    );

    expect(
      screen.getByRole('button', { name: 'Open this memory' }),
    ).toBeTruthy();
  });
});
