import { render, screen } from '@testing-library/react-native';

import { MosaicAvatar } from '../MosaicAvatar';

interface JsonNode {
  type: string;
  props: Record<string, unknown>;
  children?: (JsonNode | string)[];
}

/** Host tree of the rendered output (single root component) */
function root(): JsonNode {
  const json = screen.toJSON();
  return (Array.isArray(json) ? json[0] : json) as JsonNode;
}

/** Whether any host node in the tree has the given type */
function hasNodeType(type: string, node: JsonNode = root()): boolean {
  if (node.type === type) return true;
  return (node.children ?? []).some(
    (child) => typeof child !== 'string' && hasNodeType(type, child),
  );
}

/** First host node in the tree with the given type */
function findNode(type: string, node: JsonNode = root()): JsonNode | undefined {
  if (node.type === type) return node;
  for (const child of node.children ?? []) {
    if (typeof child === 'string') continue;
    const found = findNode(type, child);
    if (found) return found;
  }
  return undefined;
}

describe('MosaicAvatar', () => {
  it('renders the placeholder glyph when no image is given', async () => {
    await render(<MosaicAvatar accessibilityLabel="Avatar" />);

    // Default md disc (64pt) with an accessible name, no image node at all
    expect(String(root().props.className)).toContain('h-16 w-16');
    expect(root().props.accessibilityLabel).toBe('Avatar');
    expect(hasNodeType('Image')).toBe(false);
  });

  it('fills the disc with the image when a source is given', async () => {
    await render(<MosaicAvatar source={{ uri: 'https://example.com/a.png' }} />);

    expect(hasNodeType('Image')).toBe(true);
  });

  it('scales the disc through the size prop', async () => {
    await render(<MosaicAvatar size="xl" />);

    // xl = 96pt disc, placeholder glyph drawn at 56pt
    expect(String(root().props.className)).toContain('h-24 w-24');
    expect(findNode('RNSVGSvgView')?.props.width).toBe(56);
  });
});
