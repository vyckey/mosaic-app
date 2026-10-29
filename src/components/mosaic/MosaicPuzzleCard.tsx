import { forwardRef, type ComponentRef } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { colors } from '@/design/colors';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { darkTheme, lightTheme } from '@/theme';

/** Which side of the puzzle card a notch sits on. */
export type MosaicPuzzleCardSide = 'top' | 'right' | 'bottom' | 'left';

/**
 * Edge treatment of one side:
 * - `flat`   — straight edge, nothing sticks out
 * - `knob`   — convex tab (凸) bulging out of the card
 * - `socket` — concave notch (凹) cut into the card
 *
 * Knobs and sockets share the same radius and are centred on their edge, so a
 * `knob` on one card plugs flush into a `socket` on the neighbour.
 */
export type MosaicPuzzleCardEdgeKind = 'flat' | 'knob' | 'socket';

/**
 * Per-side edge map. The component fills omitted sides with the prototype
 * defaults before validating; `buildMosaicPuzzlePath` alone treats them as
 * `flat`.
 */
export type MosaicPuzzleCardEdges = Partial<
  Record<MosaicPuzzleCardSide, MosaicPuzzleCardEdgeKind>
>;

/**
 * CSS-margin-style shorthand for `edges`: two to four edge kinds separated
 * by whitespace or commas, in `top right bottom left` order —
 * `"knob socket"`, `"knob socket flat"`, `"knob socket flat knob"`.
 * Shorter forms fill the remaining sides exactly like `margin` does:
 *
 * - 2 values → top / bottom + left / right (`上下 左右`)
 * - 3 values → top + left / right + bottom (`上 左右 下`)
 * - 4 values → top right bottom left (`上 右 下 左`)
 *
 * A single value is rejected: it would fill all four sides with the same
 * kind, and four notched sides always break rule 1 (at most two 凹 / 凸),
 * while `flat` alone breaks rule 3. A shorthand always names every side
 * explicitly, so prototype defaults do not apply.
 * Parsed by `parseMosaicPuzzleEdgesShorthand`.
 */
export type MosaicPuzzleCardEdgesShorthand = string;

/** Anything the `edges` prop accepts: the object map or the shorthand. */
export type MosaicPuzzleCardEdgesInput =
  | MosaicPuzzleCardEdges
  | MosaicPuzzleCardEdgesShorthand;

export interface MosaicPuzzleCardProps {
  /**
   * Rendered edge length in points (default 72). The card body fills 72% of
   * this box; the remaining margin is reserved for knobs so pieces of every
   * edge configuration share the same body size and stay optically centred.
   */
  size?: number;
  /** Fill color of the card (default brand sage 500). */
  color?: string;
  /**
   * Per-side edge treatment, as an object map or a CSS-margin-style
   * shorthand string (`"knob socket"` = 上下 knob · 左右 socket; see
   * `MosaicPuzzleCardEdgesShorthand` for the 2–4 value forms). Every side may
   * be `flat`, `knob` (凸) or `socket` (凹), but the final map must obey four
   * rules — invalid edges throw at render time (see
   * `validateMosaicPuzzleEdges`):
   *
   * 1. at most two `knob` and at most two `socket` edges;
   * 2. if both sides of an opposite pair (top/bottom, left/right) are not
   *    `flat`, they must use the same kind;
   * 3. at least one side must be a `knob` or `socket`;
   * 4. if exactly two sides are notched and they are neighbours (not an
   *    opposite pair), one must be `knob` and the other `socket`.
   *
   * Object-map sides you leave out keep the prototype defaults from
   * docs/prototype/logo-design.html — a socket on the bottom and a knob on
   * the right; a shorthand always names all four sides itself. Pass every
   * side explicitly to override the defaults completely (all `flat` then
   * violates rule 3 and throws).
   */
  edges?: MosaicPuzzleCardEdgesInput;
  /** Punch the pin hole (钉孔) through the top-left of the body (default false). */
  pinHole?: boolean;
  /** Draw a hairline outline around the piece (default true). */
  showBorder?: boolean;
  /** Outline color; defaults to the theme border of the active scheme. */
  borderColor?: string;
  /**
   * Force a color scheme (e.g. for light / dark previews). Defaults to the
   * active app appearance. Only affects the default `borderColor`.
   */
  scheme?: 'light' | 'dark';
  /** Accessible name; defaults to "Puzzle card". */
  accessibilityLabel?: string;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * All geometry lives on a 100×100 viewBox so every proportion scales from
 * `size` and the outline stays crisp at any dimension.
 *
 * Body spans 14 → 86 (72×72) with 12-unit rounded corners; knobs and sockets
 * are 9-unit semicircles centred on each edge, leaving 14 units of headroom
 * for a knob to bulge out without leaving the viewBox.
 */
const VIEW = 100;
const INSET = 14;
const CORNER = 12;
/** Shared radius of every knob / socket so two pieces always mate. */
const TAB = 9;
/** Stroke kept in viewBox units so the border stays hairline at every size. */
const STROKE = 2;

/** Pin hole position, scaled from the prototype's (32.5, 37.5) on its 46-unit body. */
const PIN = { x: 31, y: 31, r: 7 };
/** At tiny sizes the hole is bumped up (like the prototype's 29px variant) so it stays legible. */
const PIN_R_SMALL = 8.4;
const PIN_SMALL_BELOW = 40;

/** Prototype defaults: bottom socket + right knob. */
const DEFAULT_EDGES: Required<MosaicPuzzleCardEdges> = {
  top: 'flat',
  right: 'knob',
  bottom: 'socket',
  left: 'flat',
};

/** All four sides, clockwise from the top. */
const SIDES: readonly MosaicPuzzleCardSide[] = [
  'top',
  'right',
  'bottom',
  'left',
];

/** The opposite-side pairs the match rule (rule 2) applies to. */
const OPPOSITE_PAIRS: readonly (readonly [
  MosaicPuzzleCardSide,
  MosaicPuzzleCardSide,
])[] = [
  ['top', 'bottom'],
  ['left', 'right'],
];

/** Rule 1 budget: how many knobs / sockets of one kind a card may carry. */
const MAX_EDGES_PER_KIND = 2;

/** The edge kinds a shorthand string may name. */
const EDGE_KINDS: readonly MosaicPuzzleCardEdgeKind[] = [
  'flat',
  'knob',
  'socket',
];

/**
 * Expands a margin-style shorthand into the per-side edge map (see
 * `MosaicPuzzleCardEdgesShorthand` for the value order).
 *
 * ```ts
 * parseMosaicPuzzleEdgesShorthand('socket knob'); // 上下 socket · 左右 knob
 * ```
 *
 * @throws When the shorthand carries fewer than two or more than four
 *   values, or names an unknown edge kind. One value is rejected because it
 *   would put the same kind on all four sides, which can never satisfy the
 *   edge rules.
 */
export function parseMosaicPuzzleEdgesShorthand(
  shorthand: string,
): MosaicPuzzleCardEdges {
  // CSS-like separators: whitespace and / or commas, any amount of each.
  const values = shorthand.split(/[\s,]+/).filter(Boolean);
  if (values.length < 2 || values.length > 4) {
    throw new Error(
      `MosaicPuzzleCard: edges shorthand ${JSON.stringify(shorthand)} needs ` +
        `2 to 4 values (top right bottom left), got ${values.length}`,
    );
  }

  const kinds = values.map((value): MosaicPuzzleCardEdgeKind => {
    if (!EDGE_KINDS.includes(value as MosaicPuzzleCardEdgeKind)) {
      throw new Error(
        `MosaicPuzzleCard: unknown edge kind ${JSON.stringify(value)} in ` +
          `shorthand ${JSON.stringify(shorthand)}; expected flat, knob or socket`,
      );
    }
    return value as MosaicPuzzleCardEdgeKind;
  });

  // Margin expansion: two values split vertical / horizontal, three keep the
  // middle for left and right, four are clockwise from the top.
  switch (kinds.length) {
    case 2:
      return { top: kinds[0], right: kinds[1], bottom: kinds[0], left: kinds[1] };
    case 3:
      return { top: kinds[0], right: kinds[1], bottom: kinds[2], left: kinds[1] };
    default:
      return {
        top: kinds[0],
        right: kinds[1],
        bottom: kinds[2],
        left: kinds[3],
      };
  }
}

/**
 * Resolves an `edges` value — object map or margin-style shorthand — and
 * merges the prototype defaults into any side it leaves out.
 */
export function mergeMosaicPuzzleEdges(
  edges: MosaicPuzzleCardEdgesInput = {},
): Required<MosaicPuzzleCardEdges> {
  const resolved =
    typeof edges === 'string'
      ? parseMosaicPuzzleEdgesShorthand(edges)
      : edges;
  return { ...DEFAULT_EDGES, ...resolved };
}

/**
 * Validates an `edges` value against the four card rules:
 *
 * 1. **Kind budget** — no more than two `knob` (凸) and no more than two
 *    `socket` (凹) edges, so a piece mates with at most two neighbours per
 *    kind.
 * 2. **Opposite sides agree** — when both edges of an opposite pair
 *    (top/bottom, left/right) are not `flat`, they must share the same kind.
 * 3. **At least one notch** — four flat edges are a rectangle, not a piece.
 * 4. **Neighbours alternate** — when exactly two sides are notched and they
 *    sit on neighbouring (non-opposite) edges, one must be a `knob` and the
 *    other a `socket`; two neighbouring edges of the same kind read as a
 *    single bend around the corner instead of two separate joints.
 *
 * The prototype defaults are merged in first — a margin-style shorthand is
 * expanded before that — so the result describes the card that would
 * actually render. Returns an empty array when valid.
 */
export function validateMosaicPuzzleEdges(
  edges: MosaicPuzzleCardEdgesInput = {},
): string[] {
  const merged = mergeMosaicPuzzleEdges(edges);
  const count = (kind: MosaicPuzzleCardEdgeKind): number =>
    SIDES.filter((side) => merged[side] === kind).length;

  const knobs = count('knob');
  const sockets = count('socket');
  const violations: string[] = [];

  // Rule 1: at most MAX_EDGES_PER_KIND of each notched kind.
  if (knobs > MAX_EDGES_PER_KIND) {
    violations.push(
      `at most ${MAX_EDGES_PER_KIND} knobs allowed, got ${knobs}`,
    );
  }
  if (sockets > MAX_EDGES_PER_KIND) {
    violations.push(
      `at most ${MAX_EDGES_PER_KIND} sockets allowed, got ${sockets}`,
    );
  }

  // Rule 2: an opposite pair is either both flat or both the same kind.
  for (const [side, opposite] of OPPOSITE_PAIRS) {
    const kind = merged[side];
    const oppositeKind = merged[opposite];
    if (kind !== 'flat' && oppositeKind !== 'flat' && kind !== oppositeKind) {
      violations.push(
        `opposite edges ${side} / ${opposite} must both be flat or share ` +
          `the same kind, got ${kind} / ${oppositeKind}`,
      );
    }
  }

  // Rule 3: a card with no notch at all is not a puzzle piece.
  if (knobs + sockets === 0) {
    violations.push('at least one edge must be a knob or socket');
  }

  // Rule 4: exactly two notches on neighbouring edges must face different
  // ways (one knob, one socket). Opposite pairs are ruled by rule 2, and
  // cards with one or three-plus notches are out of scope for this rule.
  const notched = SIDES.filter((side) => merged[side] !== 'flat');
  if (notched.length === 2) {
    const [first, second] = notched;
    const areOpposite = OPPOSITE_PAIRS.some(
      ([a, b]) =>
        (a === first && b === second) || (a === second && b === first),
    );
    if (!areOpposite && merged[first] === merged[second]) {
      violations.push(
        `adjacent edges ${first} / ${second} must be one knob and one ` +
          `socket, got ${merged[first]} / ${merged[second]}`,
      );
    }
  }

  return violations;
}

/**
 * Throws when `edges` would render a card that breaks the rules; otherwise
 * returns the merged (complete) edge map, ready for `buildMosaicPuzzlePath`.
 * This is the single choke point the component renders through.
 */
export function assertMosaicPuzzleEdges(
  edges: MosaicPuzzleCardEdgesInput = {},
): Required<MosaicPuzzleCardEdges> {
  const merged = mergeMosaicPuzzleEdges(edges);
  const violations = validateMosaicPuzzleEdges(merged);
  if (violations.length > 0) {
    throw new Error(
      `MosaicPuzzleCard: invalid edges ${JSON.stringify(merged)}: ` +
        violations.join('; '),
    );
  }
  return merged;
}

/**
 * Builds the closed outline of the puzzle card for the given edge map.
 * Sides missing from the map are flat — the component resolves the prototype
 * defaults through `assertMosaicPuzzleEdges` before calling this.
 *
 * Pure geometry: it happily draws any map, including one that breaks the
 * edge rules. Validation lives in `validateMosaicPuzzleEdges`.
 *
 * The outline is walked clockwise (top → right → bottom → left). Because of
 * that fixed direction a sweep flag of 1 always bulges outward (knob) and 0
 * always bulges inward (socket), on every side alike.
 *
 * ```ts
 * buildMosaicPuzzlePath({ right: 'knob', bottom: 'socket' });
 * ```
 */
export function buildMosaicPuzzlePath(
  edges: MosaicPuzzleCardEdges = {},
): string {
  const left = INSET;
  const top = INSET;
  const right = VIEW - INSET;
  const bottom = VIEW - INSET;
  const mid = VIEW / 2;

  const kind = (side: MosaicPuzzleCardSide): MosaicPuzzleCardEdgeKind =>
    edges[side] ?? 'flat';
  const sweep = (side: MosaicPuzzleCardSide): 0 | 1 =>
    kind(side) === 'knob' ? 1 : 0;

  const parts: string[] = [`M ${left + CORNER} ${top}`];

  // Top side, left → right.
  if (kind('top') !== 'flat') {
    parts.push(
      `L ${mid - TAB} ${top}`,
      `A ${TAB} ${TAB} 0 0 ${sweep('top')} ${mid + TAB} ${top}`,
    );
  }
  parts.push(
    `L ${right - CORNER} ${top}`,
    `A ${CORNER} ${CORNER} 0 0 1 ${right} ${top + CORNER}`,
  );

  // Right side, top → bottom.
  if (kind('right') !== 'flat') {
    parts.push(
      `L ${right} ${mid - TAB}`,
      `A ${TAB} ${TAB} 0 0 ${sweep('right')} ${right} ${mid + TAB}`,
    );
  }
  parts.push(
    `L ${right} ${bottom - CORNER}`,
    `A ${CORNER} ${CORNER} 0 0 1 ${right - CORNER} ${bottom}`,
  );

  // Bottom side, right → left.
  if (kind('bottom') !== 'flat') {
    parts.push(
      `L ${mid + TAB} ${bottom}`,
      `A ${TAB} ${TAB} 0 0 ${sweep('bottom')} ${mid - TAB} ${bottom}`,
    );
  }
  parts.push(
    `L ${left + CORNER} ${bottom}`,
    `A ${CORNER} ${CORNER} 0 0 1 ${left} ${bottom - CORNER}`,
  );

  // Left side, bottom → top.
  if (kind('left') !== 'flat') {
    parts.push(
      `L ${left} ${mid + TAB}`,
      `A ${TAB} ${TAB} 0 0 ${sweep('left')} ${left} ${mid - TAB}`,
    );
  }
  parts.push(
    `L ${left} ${top + CORNER}`,
    `A ${CORNER} ${CORNER} 0 0 1 ${left + CORNER} ${top}`,
    'Z',
  );

  return parts.join(' ');
}

/**
 * Closed circular subpath for the pin hole, sized for the rendered `size`.
 * It is appended to the outline and filled with `evenodd`, which punches a
 * real see-through hole instead of guessing a background color.
 */
export function buildMosaicPuzzlePinPath(size: number): string {
  const r = size < PIN_SMALL_BELOW ? PIN_R_SMALL : PIN.r;

  return (
    `M ${PIN.x - r} ${PIN.y} ` +
    `A ${r} ${r} 0 1 0 ${PIN.x + r} ${PIN.y} ` +
    `A ${r} ${r} 0 1 0 ${PIN.x - r} ${PIN.y} Z`
  );
}

/**
 * A single puzzle piece shaped like a record card, from Concept 2 of
 * docs/prototype/logo-design.html. Standalone: no neighbour card and no pin
 * swing — rotate / compose it at the call site if needed.
 *
 * Any side may be flat / knob / socket, but the combination must satisfy the
 * four edge rules (≤ 2 knobs, ≤ 2 sockets, opposite sides agree, ≥ 1 notch,
 * neighbouring notches alternate); invalid `edges` throw at render time.
 *
 * ```tsx
 * <MosaicPuzzleCard size={96} color={colors.clay[500]} pinHole />
 * <MosaicPuzzleCard edges={{ top: 'knob', bottom: 'knob', right: 'flat' }} />
 * <MosaicPuzzleCard edges="socket knob" /> // 上下 socket · 左右 knob
 * ```
 */
export const MosaicPuzzleCard = forwardRef<
  ComponentRef<typeof Svg>,
  MosaicPuzzleCardProps
>(function MosaicPuzzleCard(
  {
    size = 72,
    color = colors.sage[500],
    edges,
    pinHole = false,
    showBorder = true,
    borderColor: forcedBorderColor,
    scheme: forcedScheme,
    accessibilityLabel = 'Puzzle card',
    testID,
    style,
  },
  ref,
) {
  const activeScheme = useColorScheme();
  const scheme = forcedScheme ?? activeScheme;
  const theme = scheme === 'dark' ? darkTheme : lightTheme;
  const borderColor = forcedBorderColor ?? theme.colors.border;

  // Validates the rules and returns the complete edge map in one step.
  const mergedEdges = assertMosaicPuzzleEdges(edges);
  const outline = buildMosaicPuzzlePath(mergedEdges);
  // The pin hole becomes a second subpath; evenodd punches it through so
  // whatever the card sits on shows through the hole.
  const d = pinHole ? `${outline} ${buildMosaicPuzzlePinPath(size)}` : outline;

  return (
    <Svg
      ref={ref}
      width={size}
      height={size}
      viewBox={`0 0 ${VIEW} ${VIEW}`}
      style={style}
      testID={testID}
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
    >
      {/* `evenodd` punches the pin hole through; a lone outline is unaffected. */}
      <Path d={d} fill={color} fillRule={pinHole ? 'evenodd' : undefined} />
      {/* Drawn as a separate path so the pin hole never picks up a ring. */}
      {showBorder ? (
        <Path
          d={outline}
          fill="none"
          stroke={borderColor}
          strokeWidth={STROKE}
        />
      ) : null}
    </Svg>
  );
});
