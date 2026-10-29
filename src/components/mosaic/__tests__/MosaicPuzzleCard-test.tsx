import { render, screen } from '@testing-library/react-native';

import { colors } from '@/design/colors';
import { darkTheme, lightTheme } from '@/theme';

import {
  assertMosaicPuzzleEdges,
  buildMosaicPuzzlePath,
  buildMosaicPuzzlePinPath,
  MosaicPuzzleCard,
  parseMosaicPuzzleEdgesShorthand,
  validateMosaicPuzzleEdges,
} from '../MosaicPuzzleCard';

const mockUseColorScheme = jest.fn<'light' | 'dark', []>(() => 'light');

jest.mock('@/hooks/use-color-scheme', () => ({
  useColorScheme: () => mockUseColorScheme(),
}));

/** react-native-svg stores colors as packed ARGB integers in the test tree. */
const argb = (hex: string) => (0xff000000 | parseInt(hex.slice(1), 16)) >>> 0;

describe('buildMosaicPuzzlePath', () => {
  it('emits a plain rounded square when every side is flat', () => {
    expect(buildMosaicPuzzlePath({})).toBe(
      'M 26 14 L 74 14 A 12 12 0 0 1 86 26 ' +
        'L 86 74 A 12 12 0 0 1 74 86 ' +
        'L 26 86 A 12 12 0 0 1 14 74 ' +
        'L 14 26 A 12 12 0 0 1 26 14 Z',
    );
  });

  it('bulges outward for a knob and inward for a socket on every side', () => {
    // Clockwise walk: sweep 1 = outward, sweep 0 = inward, on all four sides.
    const knobs = buildMosaicPuzzlePath({
      top: 'knob',
      right: 'knob',
      bottom: 'knob',
      left: 'knob',
    });
    expect(knobs).toContain('A 9 9 0 0 1 59 14'); // top
    expect(knobs).toContain('A 9 9 0 0 1 86 59'); // right
    expect(knobs).toContain('A 9 9 0 0 1 41 86'); // bottom
    expect(knobs).toContain('A 9 9 0 0 1 14 41'); // left

    const sockets = buildMosaicPuzzlePath({
      top: 'socket',
      right: 'socket',
      bottom: 'socket',
      left: 'socket',
    });
    expect(sockets).toContain('A 9 9 0 0 0 59 14'); // top
    expect(sockets).toContain('A 9 9 0 0 0 86 59'); // right
    expect(sockets).toContain('A 9 9 0 0 0 41 86'); // bottom
    expect(sockets).toContain('A 9 9 0 0 0 14 41'); // left
  });

  it('keeps every knob and socket centred on its edge so pieces mate', () => {
    const path = buildMosaicPuzzlePath({
      top: 'knob',
      right: 'socket',
      bottom: 'knob',
      left: 'socket',
    });

    // Semicentres sit at the 50-unit midpoint of each edge.
    expect(path).toContain('L 41 14 A 9 9 0 0 1 59 14');
    expect(path).toContain('L 86 41 A 9 9 0 0 0 86 59');
    expect(path).toContain('L 59 86 A 9 9 0 0 1 41 86');
    expect(path).toContain('L 14 59 A 9 9 0 0 0 14 41');
  });
});

describe('buildMosaicPuzzlePinPath', () => {
  it('uses the regular hole radius at normal sizes', () => {
    expect(buildMosaicPuzzlePinPath(120)).toBe(
      'M 24 31 A 7 7 0 1 0 38 31 A 7 7 0 1 0 24 31 Z',
    );
  });

  it('bumps the hole up at tiny sizes so it stays legible', () => {
    expect(buildMosaicPuzzlePinPath(29)).toBe(
      'M 22.6 31 A 8.4 8.4 0 1 0 39.4 31 A 8.4 8.4 0 1 0 22.6 31 Z',
    );
  });
});

describe('parseMosaicPuzzleEdgesShorthand', () => {
  it('rejects a single value: four matching sides can never satisfy the rules', () => {
    // Four knobs / sockets blow the rule-1 budget; all-flat breaks rule 3.
    expect(() => parseMosaicPuzzleEdgesShorthand('knob')).toThrow(
      /2 to 4 values/,
    );
    expect(() => parseMosaicPuzzleEdgesShorthand('flat')).toThrow(
      /2 to 4 values/,
    );
  });

  it('splits two values into top/bottom and left/right', () => {
    expect(parseMosaicPuzzleEdgesShorthand('socket knob')).toEqual({
      top: 'socket',
      right: 'knob',
      bottom: 'socket',
      left: 'knob',
    });
  });

  it('keeps the middle value on both sides for three values', () => {
    expect(parseMosaicPuzzleEdgesShorthand('knob socket flat')).toEqual({
      top: 'knob',
      right: 'socket',
      bottom: 'flat',
      left: 'socket',
    });
  });

  it('reads four values clockwise from the top', () => {
    expect(parseMosaicPuzzleEdgesShorthand('flat knob socket flat')).toEqual({
      top: 'flat',
      right: 'knob',
      bottom: 'socket',
      left: 'flat',
    });
  });

  it('accepts commas and extra whitespace as separators', () => {
    expect(parseMosaicPuzzleEdgesShorthand('  flat ,  knob ')).toEqual({
      top: 'flat',
      right: 'knob',
      bottom: 'flat',
      left: 'knob',
    });
  });

  it('rejects empty, oversized and unknown shorthands', () => {
    expect(() => parseMosaicPuzzleEdgesShorthand('')).toThrow(
      /2 to 4 values/,
    );
    expect(() => parseMosaicPuzzleEdgesShorthand('a b c d e')).toThrow(
      /2 to 4 values/,
    );
    expect(() => parseMosaicPuzzleEdgesShorthand('tab knob')).toThrow(
      /unknown edge kind "tab"/,
    );
  });
});

describe('validateMosaicPuzzleEdges', () => {
  /** Full maps only: merge is a no-op, so the rules are tested in isolation. */
  const full = (
    top: string,
    right: string,
    bottom: string,
    left: string,
  ): Parameters<typeof validateMosaicPuzzleEdges>[0] =>
    ({
      top,
      right,
      bottom,
      left,
    }) as Parameters<typeof validateMosaicPuzzleEdges>[0];

  it('accepts the prototype defaults and one-notch cards', () => {
    expect(validateMosaicPuzzleEdges()).toEqual([]);
    expect(
      validateMosaicPuzzleEdges(full('flat', 'knob', 'flat', 'flat')),
    ).toEqual([]);
  });

  it('accepts a full cross when each kind fits the budget and pairs match', () => {
    expect(
      validateMosaicPuzzleEdges(full('knob', 'socket', 'knob', 'socket')),
    ).toEqual([]);
  });

  it('rejects more than two knobs or two sockets (rule 1)', () => {
    const threeKnobs = validateMosaicPuzzleEdges(
      full('knob', 'knob', 'knob', 'flat'),
    );
    expect(threeKnobs).toHaveLength(1);
    expect(threeKnobs[0]).toContain('at most 2 knobs');

    const threeSockets = validateMosaicPuzzleEdges(
      full('socket', 'socket', 'socket', 'flat'),
    );
    expect(threeSockets).toHaveLength(1);
    expect(threeSockets[0]).toContain('at most 2 sockets');
  });

  it('rejects opposite sides of different kinds (rule 2)', () => {
    const violations = validateMosaicPuzzleEdges(
      full('knob', 'flat', 'socket', 'flat'),
    );
    expect(violations).toHaveLength(1);
    expect(violations[0]).toContain('opposite edges top / bottom');
  });

  it('rejects a card with no notch at all (rule 3)', () => {
    const violations = validateMosaicPuzzleEdges(
      full('flat', 'flat', 'flat', 'flat'),
    );
    expect(violations).toEqual(['at least one edge must be a knob or socket']);
  });

  it('rejects two neighbouring notches of the same kind (rule 4)', () => {
    const knobs = validateMosaicPuzzleEdges(
      full('knob', 'knob', 'flat', 'flat'),
    );
    expect(knobs).toHaveLength(1);
    expect(knobs[0]).toContain('adjacent edges top / right');

    const sockets = validateMosaicPuzzleEdges(
      full('flat', 'socket', 'socket', 'flat'),
    );
    expect(sockets).toHaveLength(1);
    expect(sockets[0]).toContain('adjacent edges right / bottom');
  });

  it('accepts neighbouring notches that alternate kind (rule 4)', () => {
    // One knob next to one socket: the only legal two-notch neighbour pair.
    expect(
      validateMosaicPuzzleEdges(full('flat', 'knob', 'socket', 'flat')),
    ).toEqual([]);
    // Two notches on an opposite pair are ruled by rule 2, not rule 4.
    expect(
      validateMosaicPuzzleEdges(full('knob', 'flat', 'knob', 'flat')),
    ).toEqual([]);
    // Three notches put the card out of rule 4's scope.
    expect(
      validateMosaicPuzzleEdges(full('knob', 'socket', 'knob', 'flat')),
    ).toEqual([]);
  });

  it('validates the rendered map, so defaults count towards the rules', () => {
    // Left socket on its own is fine, but the default right knob makes the
    // left / right pair disagree — the merged card is what gets checked.
    expect(validateMosaicPuzzleEdges({ left: 'socket' })).toHaveLength(1);
  });
});

describe('assertMosaicPuzzleEdges', () => {
  it('returns the merged edge map for a valid config', () => {
    expect(assertMosaicPuzzleEdges({ bottom: 'flat' })).toEqual({
      top: 'flat',
      right: 'knob',
      bottom: 'flat',
      left: 'flat',
    });
  });

  it('throws with every violation for an invalid config', () => {
    expect(() =>
      assertMosaicPuzzleEdges({
        top: 'flat',
        right: 'flat',
        bottom: 'flat',
        left: 'flat',
      }),
    ).toThrow(/at least one edge must be a knob or socket/);

    expect(() =>
      assertMosaicPuzzleEdges({
        top: 'knob',
        right: 'knob',
        bottom: 'knob',
        left: 'flat',
      }),
    ).toThrow(/invalid edges.*at most 2 knobs/);
  });

  it('expands a margin-style shorthand before validating', () => {
    expect(assertMosaicPuzzleEdges('flat knob')).toEqual({
      top: 'flat',
      right: 'knob',
      bottom: 'flat',
      left: 'knob',
    });

    // Three same-kind values expand to four notched sides and blow the
    // rule-1 budget once expanded.
    expect(() => assertMosaicPuzzleEdges('knob knob flat')).toThrow(
      /at most 2 knobs allowed, got 3/,
    );
  });
});

describe('MosaicPuzzleCard', () => {
  beforeEach(() => {
    mockUseColorScheme.mockReturnValue('light');
  });

  /**
   * React 19 surfaces render errors asynchronously, so attempts are wrapped
   * in a promise and asserted as rejections.
   */
  const attempt = (node: Parameters<typeof render>[0]) =>
    expect((async () => render(node))()).rejects;

  it('renders the prototype defaults: sage fill, bottom socket, right knob', async () => {
    const { toJSON } = await render(
      <MosaicPuzzleCard testID="card" size={72} />,
    );

    expect(screen.getByTestId('card')).toBeTruthy();

    const tree = JSON.stringify(toJSON());
    expect(tree).toContain(`"payload":${argb(colors.sage[500])}`);
    expect(tree).toContain('A 9 9 0 0 1 86 59'); // right knob
    expect(tree).toContain('A 9 9 0 0 0 41 86'); // bottom socket
    expect(tree).not.toContain('fillRule'); // no pin hole, no punch
  });

  it('applies a custom color and edge map', async () => {
    const { toJSON } = await render(
      <MosaicPuzzleCard
        color={colors.clay[500]}
        edges={{ bottom: 'flat', right: 'flat', left: 'knob' }}
      />,
    );

    const tree = JSON.stringify(toJSON());
    expect(tree).toContain(`"payload":${argb(colors.clay[500])}`);
    expect(tree).toContain('A 9 9 0 0 1 14 41'); // left knob
    expect(tree).not.toContain('A 9 9 0 0 0 41 86'); // socket gone
    expect(tree).not.toContain('A 9 9 0 0 1 86 59'); // knob gone
  });

  it('honours an explicit flat side over the prototype default', async () => {
    const { toJSON } = await render(
      <MosaicPuzzleCard edges={{ bottom: 'flat' }} />,
    );

    const tree = JSON.stringify(toJSON());
    expect(tree).not.toContain('A 9 9 0 0 0 41 86'); // bottom socket gone
    expect(tree).toContain('A 9 9 0 0 1 86 59'); // right knob kept
  });

  it('throws at render time when the edges break the rules', async () => {
    // Rule 3: flattening both defaulted notches leaves a plain rectangle.
    await attempt(
      <MosaicPuzzleCard edges={{ right: 'flat', bottom: 'flat' }} />,
    ).toThrow(/at least one edge must be a knob or socket/);

    // Rule 2: the default right knob clashes with an explicit left socket.
    await attempt(<MosaicPuzzleCard edges={{ left: 'socket' }} />).toThrow(
      /opposite edges left \/ right/,
    );

    // Rule 1 also applies to an expanded shorthand: three tabs are too many.
    await attempt(<MosaicPuzzleCard edges="knob knob flat" />).toThrow(
      /at most 2 knobs allowed, got 3/,
    );

    // Rule 4: two neighbouring tabs of the same kind.
    await attempt(
      <MosaicPuzzleCard
        edges={{ top: 'knob', right: 'knob', bottom: 'flat', left: 'flat' }}
      />,
    ).toThrow(/adjacent edges top \/ right/);
  });

  it('renders a margin-style edges shorthand', async () => {
    const { toJSON } = await render(<MosaicPuzzleCard edges="socket knob" />);

    const tree = JSON.stringify(toJSON());
    expect(tree).toContain('A 9 9 0 0 0 59 14'); // top socket
    expect(tree).toContain('A 9 9 0 0 0 41 86'); // bottom socket
    expect(tree).toContain('A 9 9 0 0 1 86 59'); // right knob
    expect(tree).toContain('A 9 9 0 0 1 14 41'); // left knob
  });

  it('punches an even-odd pin hole only when pinHole is set', async () => {
    const withHole = await render(<MosaicPuzzleCard pinHole size={120} />);
    const tree = JSON.stringify(withHole.toJSON());
    // react-native-svg serializes fillRule as a numeric enum (0 = evenodd).
    expect(tree).toContain('"fillRule":0');
    expect(tree).toContain('A 7 7 0 1 0 38 31');

    const withoutHole = await render(<MosaicPuzzleCard size={120} />);
    const bare = JSON.stringify(withoutHole.toJSON());
    expect(bare).not.toContain('"fillRule"');
    expect(bare).not.toContain('A 7 7 0 1 0');
  });

  it('scales the rendered box with size', async () => {
    const { getByTestId } = await render(
      <MosaicPuzzleCard testID="card" size={96} />,
    );

    const svg = getByTestId('card');
    expect(svg.props.width).toBe(96);
    expect(svg.props.height).toBe(96);
    // viewBox is parsed into min / size pairs in the react-native-svg tree.
    expect(svg.props.vbWidth).toBe(100);
    expect(svg.props.vbHeight).toBe(100);
  });

  it('outlines with the theme border and drops it when showBorder is false', async () => {
    const bordered = await render(<MosaicPuzzleCard />);
    expect(JSON.stringify(bordered.toJSON())).toContain(
      `"stroke":{"type":0,"payload":${argb(lightTheme.colors.border)}}`,
    );

    const bare = await render(<MosaicPuzzleCard showBorder={false} />);
    expect(JSON.stringify(bare.toJSON())).not.toContain(
      `"stroke":{"type":0,"payload":${argb(lightTheme.colors.border)}}`,
    );
  });

  it('uses the dark theme border in dark mode unless overridden', async () => {
    mockUseColorScheme.mockReturnValue('dark');

    const dark = await render(<MosaicPuzzleCard />);
    const tree = JSON.stringify(dark.toJSON());
    expect(tree).toContain(
      `"payload":${argb(darkTheme.colors.border)}`,
    );
    expect(tree).not.toContain(
      `"payload":${argb(lightTheme.colors.border)}`,
    );

    const forced = await render(<MosaicPuzzleCard borderColor="#123456" />);
    expect(JSON.stringify(forced.toJSON())).toContain(
      `"payload":${argb('#123456')}`,
    );
  });
});
