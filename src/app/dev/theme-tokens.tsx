import { router } from 'expo-router';
import { type ReactNode } from 'react';
import { Text, View, type TextStyle } from 'react-native';

import {
  MosaicCard,
  MosaicLogo,
  MosaicPuzzleCard,
  MosaicScreen,
  MosaicScreenHeader,
  MosaicScrollView,
  MosaicSectionHeader,
  MosaicText,
  MosaicWordmarkEn,
  MosaicWordmarkZh,
  type MosaicLogoPalette,
  type MosaicPuzzleCardEdgeKind,
  type MosaicPuzzleCardEdges,
  validateMosaicPuzzleEdges,
} from '@/components/mosaic';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useWindowClass } from '@/hooks/use-layout';
import { useI18n } from '@/i18n/useI18n';
import {
  darkTheme,
  lightTheme,
  motion,
  radius as radiusTokens,
  type ShadowToken,
  type ThemeColors,
  type ThemeShadows,
  type ThemeSpacing,
  type ThemeTypography,
  type TypographyToken,
} from '@/theme';
import { BREAKPOINTS, CONTENT_MAX_WIDTH } from '@/theme/breakpoints';
import { serifFontFamily } from '@/theme/typography';

/** Which of the two themes a value is being rendered against. */
type Scheme = 'light' | 'dark';

/**
 * Developer token browser: every value in src/theme/ rendered as a live
 * preview, light vs dark side by side, so a token change can be reviewed
 * against both themes in one place (the active scheme is marked as current).
 *
 * Route: /dev/theme-tokens (entry on the Developer screen).
 */
export default function ThemeTokensScreen() {
  const { t } = useI18n();
  const scheme = useColorScheme();

  return (
    <MosaicScreen>
      <MosaicScreenHeader
        title={t('dev.themeTokens')}
        subtitle={t('dev.themeTokensSubtitle')}
        onBack={() => router.back()}
      />

      <MosaicScrollView
        className="flex-1"
        contentContainerClassName="gap-4 px-page pb-10"
        showsVerticalScrollIndicator={false}
      >
        <ColorsSection scheme={scheme} />
        <LogoSection />
        <WordmarkSection />
        <PuzzleCardSection />
        <TypographySection />
        <SpacingSection />
        <RadiusSection scheme={scheme} />
        <ShadowsSection scheme={scheme} />
        <MotionSection />

        <MosaicText variant="tiny" tone="text-subtle" className="text-center">
          {t('dev.tokens.cssNote')}
        </MosaicText>
      </MosaicScrollView>
    </MosaicScreen>
  );
}

/** Card wrapper shared by every token section. */
function TokenSection({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <MosaicCard padded="card">
      <View className="gap-3">
        <MosaicSectionHeader title={title} subtitle={subtitle} size="sm" />
        {children}
      </View>
    </MosaicCard>
  );
}

// ---------------------------------------------------------------------------
// Colors
// ---------------------------------------------------------------------------

/**
 * Color tokens grouped for scanning. Any token added to the theme but not
 * listed here falls into the `other` group instead of being hidden, so the
 * screen stays complete as the palette grows.
 */
const COLOR_GROUPS: { id: string; keys: (keyof ThemeColors)[] }[] = [
  {
    id: 'background',
    keys: [
      'background',
      'backgroundMuted',
      'backgroundSubtle',
      'surface',
      'surfaceMuted',
    ],
  },
  { id: 'text', keys: ['text', 'textMuted', 'textSubtle', 'textDisabled'] },
  {
    id: 'brand',
    keys: [
      'primary',
      'primaryForeground',
      'primaryMuted',
      'primaryMutedForeground',
      'primarySoft',
      'primaryStrong',
      'secondary',
      'secondaryForeground',
    ],
  },
  { id: 'border', keys: ['border', 'borderMuted', 'borderStrong', 'focus'] },
  {
    id: 'status',
    keys: [
      'success',
      'successForeground',
      'successMuted',
      'successMutedForeground',
      'warning',
      'warningForeground',
      'warningMuted',
      'warningMutedForeground',
      'danger',
      'dangerForeground',
      'dangerMuted',
      'dangerMutedForeground',
      'info',
      'infoForeground',
      'infoMuted',
      'infoMutedForeground',
    ],
  },
  {
    id: 'accent',
    keys: [
      'accentLav',
      'accentLavMuted',
      'accentClay',
      'accentClayMuted',
      'accentClayStrong',
    ],
  },
  { id: 'overlay', keys: ['scrim'] },
];

/**
 * One Colors card holding both schemes: light and dark stacked on a narrow
 * window, side by side (light left, dark right) once the window is wide
 * enough, which is how a landscape phone or tablet reads best.
 */
function ColorsSection({ scheme }: { scheme: Scheme }) {
  const { t } = useI18n();
  const wide = useWindowClass() !== 'compact';

  const grouped = new Set(COLOR_GROUPS.flatMap((group) => group.keys));
  const leftovers = (
    Object.keys(lightTheme.colors) as (keyof ThemeColors)[]
  ).filter((key) => !grouped.has(key));
  const groups = leftovers.length
    ? [...COLOR_GROUPS, { id: 'other', keys: leftovers }]
    : COLOR_GROUPS;

  const label =
    scheme === 'light' ? t('dev.tokens.light') : t('dev.tokens.dark');

  return (
    <TokenSection
      title={t('dev.tokens.colors')}
      subtitle={t('dev.tokens.activeTheme', { scheme: label })}
    >
      {/* One row on a wide window, one column on a narrow one — the palettes
          keep their own gap either way, blocks stay flush inside them. */}
      <View className={wide ? 'flex-row gap-4' : 'gap-3'}>
        <SchemePalette
          scheme="light"
          groups={groups}
          className={wide ? 'min-w-0 flex-1' : undefined}
        />
        <SchemePalette
          scheme="dark"
          groups={groups}
          className={wide ? 'min-w-0 flex-1' : undefined}
        />
      </View>
    </TokenSection>
  );
}

/** One scheme's half of the Colors card: heading plus its grouped blocks. */
function SchemePalette({
  scheme,
  groups,
  className,
}: {
  scheme: Scheme;
  groups: { id: string; keys: (keyof ThemeColors)[] }[];
  className?: string;
}) {
  const { t } = useI18n();
  const label =
    scheme === 'light' ? t('dev.tokens.light') : t('dev.tokens.dark');
  const theme = scheme === 'light' ? lightTheme.colors : darkTheme.colors;

  return (
    <View className={['gap-3', className].filter(Boolean).join(' ')}>
      <MosaicText variant="caption" weight="600">
        {label}
      </MosaicText>

      {groups.map((group) => (
        <View key={group.id}>
          <MosaicText variant="tiny" tone="text-muted" weight="600">
            {t(`dev.tokens.groups.${group.id}`)}
          </MosaicText>

          {group.keys.map((key) => (
            <ColorBlock
              key={key}
              name={key}
              value={theme[key]}
              backdrop={theme.surface}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

/**
 * One color as a full-width block: token name and literal value printed on
 * the block, ink picked by contrast so both ends of the scale stay legible.
 * Blocks sit flush — no radius, no gap — so a group reads as one strip.
 */
function ColorBlock({
  name,
  value,
  backdrop,
}: {
  name: string;
  value: string;
  backdrop: string;
}) {
  const ink = inkFor(value, backdrop);

  return (
    <View
      className="min-h-9 flex-row items-center gap-2 px-3 py-1.5"
      style={{ backgroundColor: value }}
    >
      <MosaicText
        variant="tiny"
        className="min-w-0 flex-1 font-mono"
        style={{ color: ink }}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
      >
        {name}
      </MosaicText>
      <MosaicText
        variant="tiny"
        className="shrink-0 font-mono"
        style={{ color: ink }}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
      >
        {value}
      </MosaicText>
    </View>
  );
}

/** Parse `#rgb` / `#rrggbb` / `rgba(r, g, b[, a])` into RGB bytes + alpha. */
function parseColor(
  value: string,
): { rgb: [number, number, number]; alpha: number } | null {
  const rgba = value.match(
    /^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)(?:[\s,]+([\d.]+))?\s*\)$/i,
  );
  if (rgba) {
    return {
      rgb: [Number(rgba[1]), Number(rgba[2]), Number(rgba[3])],
      alpha: rgba[4] === undefined ? 1 : Number(rgba[4]),
    };
  }

  const hex = value.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!hex) return null;

  const digits =
    hex[1].length === 3
      ? hex[1]
          .split('')
          .map((char) => char + char)
          .join('')
      : hex[1];

  return {
    rgb: [
      parseInt(digits.slice(0, 2), 16),
      parseInt(digits.slice(2, 4), 16),
      parseInt(digits.slice(4, 6), 16),
    ],
    alpha: 1,
  };
}

/** WCAG relative luminance of 8-bit sRGB channels. */
function luminanceOf(rgb: [number, number, number]): number {
  const channel = (value: number) => {
    const srgb = value / 255;
    return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  };

  return (
    0.2126 * channel(rgb[0]) +
    0.7152 * channel(rgb[1]) +
    0.0722 * channel(rgb[2])
  );
}

/**
 * Near-black or white ink, whichever reads better on `value`. Semi-transparent
 * tokens (scrim) are composited over `backdrop` first — that is what the eye
 * actually sees on the card the block is painted on.
 */
function inkFor(value: string, backdrop: string): string {
  const color = parseColor(value);
  const base = parseColor(backdrop);
  if (!color || !base) return '#111111';

  const alpha = color.alpha;
  const composited: [number, number, number] = [
    color.rgb[0] * alpha + base.rgb[0] * (1 - alpha),
    color.rgb[1] * alpha + base.rgb[1] * (1 - alpha),
    color.rgb[2] * alpha + base.rgb[2] * (1 - alpha),
  ];

  // 0.179 is where WCAG contrast against black and white crosses over.
  return luminanceOf(composited) > 0.179 ? '#111111' : '#FFFFFF';
}

// ---------------------------------------------------------------------------
// Logo
// ---------------------------------------------------------------------------

/** Concept 1 colorways, shown in prototype order (A → D). */
const LOGO_PALETTES: readonly MosaicLogoPalette[] = [
  'sage',
  'mood',
  'clay',
  'dusk',
];

/**
 * Logo preview: every colorway side by side, palette name under each logo.
 * The dark scheme drops to its own row below the light scheme.
 */
function LogoSection() {
  const { t } = useI18n();
  const wide = useWindowClass() !== 'compact';
  const size = wide ? 56 : 40;

  return (
    <TokenSection
      title={t('dev.tokens.logo')}
      subtitle={t('dev.tokens.logoSubtitle')}
    >
      <View className="gap-3">
        <LogoRow scheme="light" size={size} />
        <LogoRow scheme="dark" size={size} />
      </View>
    </TokenSection>
  );
}

/** One scheme's row of four colorways, each labeled underneath. */
function LogoRow({ scheme, size }: { scheme: Scheme; size: number }) {
  const { t } = useI18n();
  const theme = scheme === 'light' ? lightTheme : darkTheme;

  return (
    <View
      className="gap-3 rounded-xl border px-2 py-3"
      style={{
        backgroundColor: theme.colors.background,
        borderColor: theme.colors.border,
      }}
    >
      <MosaicText
        variant="tiny"
        weight="600"
        style={{ color: theme.colors.textMuted }}
      >
        {t(`dev.tokens.${scheme}`)}
      </MosaicText>
      <View className="flex-row gap-2">
        {LOGO_PALETTES.map((palette) => (
          <View
            key={palette}
            className="min-w-0 flex-1 items-center gap-1.5"
          >
            <MosaicLogo palette={palette} size={size} scheme={scheme} />
            <MosaicText
              variant="tiny"
              className="text-center"
              numberOfLines={2}
              style={{ color: theme.colors.textMuted }}
            >
              {t(`dev.tokens.logoPalettes.${palette}`)}
            </MosaicText>
          </View>
        ))}
      </View>
    </View>
  );
}

/**
 * Wordmark preview: the Chinese and English marks from Concept 3 side by
 * side for each scheme. The dark scheme drops to its own row below the light
 * scheme, mirroring the logo preview above.
 */
function WordmarkSection() {
  const { t } = useI18n();
  const wide = useWindowClass() !== 'compact';
  const size = wide ? 56 : 32;

  return (
    <TokenSection
      title={t('dev.tokens.wordmark')}
      subtitle={t('dev.tokens.wordmarkSubtitle')}
    >
      <View className="gap-3">
        <WordmarkRow scheme="light" size={size} />
        <WordmarkRow scheme="dark" size={size} />
      </View>
    </TokenSection>
  );
}

/** One scheme's row with both wordmarks side by side. */
function WordmarkRow({ scheme, size }: { scheme: Scheme; size: number }) {
  const { t } = useI18n();
  const theme = scheme === 'light' ? lightTheme : darkTheme;

  return (
    <View
      className="gap-3 rounded-xl border px-2 py-3"
      style={{
        backgroundColor: theme.colors.background,
        borderColor: theme.colors.border,
      }}
    >
      <MosaicText
        variant="tiny"
        weight="600"
        style={{ color: theme.colors.textMuted }}
      >
        {t(`dev.tokens.${scheme}`)}
      </MosaicText>
      <View className="flex-row items-center justify-center gap-6">
        <MosaicWordmarkZh scheme={scheme} size={size} />
        <MosaicWordmarkEn scheme={scheme} size={size} />
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Puzzle card
// ---------------------------------------------------------------------------

/** The three edge kinds, in the order the combination grid walks them. */
const PUZZLE_EDGE_KINDS: MosaicPuzzleCardEdgeKind[] = ['flat', 'knob', 'socket'];

/** The four sides, in the order the combination labels read (上 右 下 左). */
const PUZZLE_SIDES = ['top', 'right', 'bottom', 'left'] as const;

/** Sortable rank per edge kind, used to build a map's canonical key. */
const PUZZLE_EDGE_RANK: Record<MosaicPuzzleCardEdgeKind, string> = {
  flat: '0',
  knob: '1',
  socket: '2',
};

/**
 * The eight rotation / flip symmetries of a square, as permutations of the
 * four sides where `perm[i]` names the side that moves *into* position `i`.
 * Turning a card around or over never turns a knob into a socket, so two maps
 * related by one of these are the same shape and only one needs showing.
 */
const PUZZLE_EDGE_SYMMETRIES: readonly (readonly number[])[] = [
  [0, 1, 2, 3], // identity
  [3, 0, 1, 2], // rotate 90° clockwise
  [2, 3, 0, 1], // rotate 180°
  [1, 2, 3, 0], // rotate 270° clockwise
  [0, 3, 2, 1], // mirror left / right
  [2, 1, 0, 3], // mirror top / bottom
  [3, 2, 1, 0], // mirror across the top-left diagonal
  [1, 0, 3, 2], // mirror across the top-right diagonal
];

/**
 * Canonical id of an edge shape: the lexicographically smallest kind-rank
 * string over all eight rotations / flips. Maps in one orbit share a key.
 */
const puzzleEdgeShapeKey = (edges: Required<MosaicPuzzleCardEdges>) => {
  const kinds = PUZZLE_SIDES.map((side) => edges[side]);
  return PUZZLE_EDGE_SYMMETRIES.map((perm) =>
    perm.map((index) => PUZZLE_EDGE_RANK[kinds[index]]).join(''),
  ).sort()[0];
};

/** How many sides of a map carry a knob or a socket. */
const puzzleEdgeNotches = (edges: Required<MosaicPuzzleCardEdges>) =>
  PUZZLE_SIDES.filter((side) => edges[side] !== 'flat').length;

/**
 * Every distinct knob / socket shape that satisfies the four card rules:
 * all `3^4 = 81` explicit maps run through `validateMosaicPuzzleEdges`, the
 * 30 that pass are collapsed down to one representative per rotation / flip
 * orbit (8 today), and the representatives are sorted by notch count so the
 * grid grows from straight-sided cards to fully-toothed ones. Generated
 * rather than hand-listed so the grid can never drift from the validator;
 * maps are visited in `flat → knob → socket` order, so the first map seen for
 * a shape — the lexicographically smallest — is the one kept.
 */
export const PUZZLE_EDGE_GENERATED = (() => {
  const valid: Required<MosaicPuzzleCardEdges>[] = [];
  const byShape = new Map<string, Required<MosaicPuzzleCardEdges>>();
  for (const top of PUZZLE_EDGE_KINDS) {
    for (const right of PUZZLE_EDGE_KINDS) {
      for (const bottom of PUZZLE_EDGE_KINDS) {
        for (const left of PUZZLE_EDGE_KINDS) {
          const edges = { top, right, bottom, left };
          if (validateMosaicPuzzleEdges(edges).length === 0) {
            valid.push(edges);
            const key = puzzleEdgeShapeKey(edges);
            if (!byShape.has(key)) byShape.set(key, edges);
          }
        }
      }
    }
  }
  const reps = [...byShape.values()];
  reps.sort((a, b) => puzzleEdgeNotches(a) - puzzleEdgeNotches(b));
  return { reps, validCount: valid.length };
})();

/** One representative per rotation / flip orbit, fewest notches first. */
export const PUZZLE_EDGES_ALL = PUZZLE_EDGE_GENERATED.reps;

/** How many of the 81 possible four-side maps the rules allow (30 today). */
export const PUZZLE_EDGE_VALID_COUNT = PUZZLE_EDGE_GENERATED.validCount;

/** How many of the 81 possible four-side maps there are in total. */
export const PUZZLE_EDGE_TOTAL = PUZZLE_EDGE_KINDS.length ** PUZZLE_SIDES.length;

/**
 * Margin-style shorthand instead of the object map: 上下 socket · 左右 knob,
 * expanded by `parseMosaicPuzzleEdgesShorthand`.
 */
const PUZZLE_EDGES_SHORTHAND = 'socket knob';

/** A right-hand knob that plugs into `PUZZLE_INTERLOCK_SOCKET`. */
const PUZZLE_INTERLOCK_KNOB: MosaicPuzzleCardEdges = {
  right: 'knob',
  bottom: 'flat',
};

/** The matching left-hand socket; `right: flat` keeps the pair symmetric. */
const PUZZLE_INTERLOCK_SOCKET: MosaicPuzzleCardEdges = {
  left: 'socket',
  right: 'flat',
  bottom: 'flat',
};

/**
 * Puzzle card preview (Concept 2): the interlocking pair first, then one cell
 * per controllable prop — color, pin hole, margin-style shorthand — plus a
 * grid of every rule-valid knob / socket combination and a size ladder that
 * also exercises the pin hole's small-size bump. Light and dark drop to their
 * own rows, mirroring the logo preview above.
 */
function PuzzleCardSection() {
  const { t } = useI18n();
  const wide = useWindowClass() !== 'compact';
  const size = wide ? 72 : 56;

  return (
    <TokenSection
      title={t('dev.tokens.puzzleCard')}
      subtitle={t('dev.tokens.puzzleCardSubtitle')}
    >
      <View className="gap-3">
        <PuzzleCardRow scheme="light" size={size} />
        <PuzzleCardRow scheme="dark" size={size} />
      </View>
    </TokenSection>
  );
}

/** One scheme's preview box: interlock pair, case grid, then the size ladder. */
function PuzzleCardRow({ scheme, size }: { scheme: Scheme; size: number }) {
  const { t } = useI18n();
  const theme = scheme === 'light' ? lightTheme : darkTheme;
  const muted = theme.colors.textMuted;
  const cell = (id: string) => t(`dev.tokens.puzzleCases.${id}`);
  // Combination-grid cards run smaller than the case cells so all of them fit.
  const comboSize = Math.round(size * 0.7);

  return (
    <View
      className="gap-3 rounded-xl border px-2 py-3"
      style={{
        backgroundColor: theme.colors.background,
        borderColor: theme.colors.border,
      }}
    >
      <MosaicText variant="tiny" weight="600" style={{ color: muted }}>
        {t(`dev.tokens.${scheme}`)}
      </MosaicText>

      {/* The bodies span 14 → 86 of each 100-unit box, so the second box
          overlaps the first by 28 units (0.28 × size) to close the seam and
          let the knob sit flush inside the socket. */}
      <View className="items-center gap-1.5">
        <View className="flex-row items-center">
          <MosaicPuzzleCard size={size} scheme={scheme} edges={PUZZLE_INTERLOCK_KNOB} />
          <MosaicPuzzleCard
            size={size}
            scheme={scheme}
            edges={PUZZLE_INTERLOCK_SOCKET}
            style={{ marginLeft: -0.28 * size }}
          />
        </View>
        <MosaicText variant="tiny" style={{ color: muted }}>
          {cell('interlock')}
        </MosaicText>
      </View>

      <View className="flex-row flex-wrap gap-x-3 gap-y-3">
        <PuzzleCell label={cell('default')} width={size + 12} muted={muted}>
          <MosaicPuzzleCard size={size} scheme={scheme} />
        </PuzzleCell>
        <PuzzleCell label={cell('pin')} width={size + 12} muted={muted}>
          <MosaicPuzzleCard size={size} scheme={scheme} pinHole />
        </PuzzleCell>
        <PuzzleCell label={cell('color')} width={size + 12} muted={muted}>
          <MosaicPuzzleCard
            size={size}
            scheme={scheme}
            color={theme.colors.accentClay}
          />
        </PuzzleCell>
        <PuzzleCell label={cell('shorthand')} width={size + 12} muted={muted}>
          <MosaicPuzzleCard
            size={size}
            scheme={scheme}
            edges={PUZZLE_EDGES_SHORTHAND}
          />
        </PuzzleCell>
      </View>

      {/* Every distinct knob / socket shape — rule-valid maps collapsed
          down to one card per rotation / flip orbit, each labeled with its
          four edge kinds in 上 右 下 左 order. Cards run a little smaller
          than the case cells so the whole grid stays on screen. */}
      <View className="gap-1.5">
        <MosaicText variant="tiny" weight="600" style={{ color: muted }}>
          {t('dev.tokens.puzzleEdgeCount', {
            shown: PUZZLE_EDGES_ALL.length,
            valid: PUZZLE_EDGE_VALID_COUNT,
            total: PUZZLE_EDGE_TOTAL,
          })}
        </MosaicText>
        <MosaicText variant="tiny" style={{ color: muted }}>
          {t('dev.tokens.puzzleEdgeOrder')} ·{' '}
          {t('dev.tokens.puzzleEdgeDedupe')}
        </MosaicText>
        <View className="flex-row flex-wrap gap-x-3 gap-y-3">
          {PUZZLE_EDGES_ALL.map((edges) => (
            <PuzzleCell
              key={`${edges.top}${edges.right}${edges.bottom}${edges.left}`}
              label={PUZZLE_SIDES.map((side) =>
                t(`dev.tokens.puzzleEdgeKind.${edges[side]}`),
              ).join('')}
              width={comboSize + 16}
              muted={muted}
            >
              <MosaicPuzzleCard size={comboSize} scheme={scheme} edges={edges} />
            </PuzzleCell>
          ))}
        </View>
      </View>

      {/* Largest → smallest: below 40pt the pin hole bumps up so it stays
          legible, which is what the 36pt / 20pt pieces here show. */}
      <View className="items-center gap-1.5">
        <View className="flex-row items-end gap-3">
          {[size, Math.round(size * 0.6), Math.round(size * 0.36)].map(
            (step) => (
              <MosaicPuzzleCard
                key={step}
                size={step}
                scheme={scheme}
                pinHole
              />
            ),
          )}
        </View>
        <MosaicText variant="tiny" style={{ color: muted }}>
          {cell('sizes')}
        </MosaicText>
      </View>
    </View>
  );
}

/** One labeled preview cell: a puzzle card with its case name underneath. */
function PuzzleCell({
  label,
  width,
  muted,
  children,
}: {
  label: string;
  width: number;
  muted: string;
  children: ReactNode;
}) {
  return (
    <View className="items-center gap-1.5" style={{ width }}>
      {children}
      <MosaicText
        variant="tiny"
        className="text-center"
        numberOfLines={2}
        style={{ color: muted }}
      >
        {label}
      </MosaicText>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Typography
// ---------------------------------------------------------------------------

/** Specimen line: latin + CJK, enough to show scale, weight, serif and tracking. */
const TYPE_SAMPLE = 'Mosaic 拼图记录你的生活';

function TypographySection() {
  const { t } = useI18n();
  // Wide window (landscape phone / tablet): light and dark share one row.
  const wide = useWindowClass() !== 'compact';
  const entries = Object.entries(lightTheme.typography) as [
    keyof ThemeTypography,
    TypographyToken,
  ][];

  return (
    <TokenSection
      title={t('dev.tokens.typography')}
      subtitle={t(wide ? 'dev.tokens.sideOrder' : 'dev.tokens.stackOrder')}
    >
      {entries.map(([name, token]) => (
        <TypeRow key={name} name={name} token={token} wide={wide} />
      ))}
    </TokenSection>
  );
}

/** Spec line (size · weight · tracking · utility class) + the two live strips. */
function TypeRow({
  name,
  token,
  wide,
}: {
  name: string;
  token: TypographyToken;
  wide: boolean;
}) {
  // headline / display render serif, mirroring MosaicText's serif variants.
  const serif = name === 'headline' || name === 'display';
  const sampleStyle: TextStyle = {
    fontFamily: serif ? serifFontFamily : undefined,
    fontSize: token.fontSize,
    lineHeight: token.lineHeight,
    fontWeight: token.fontWeight,
    letterSpacing: token.letterSpacing,
  };
  const specs = [
    `${token.fontSize}/${token.lineHeight}`,
    `w${token.fontWeight ?? '400'}`,
    token.letterSpacing ? `ls ${token.letterSpacing}` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <View className="gap-1.5">
      <View className="flex-row flex-wrap items-baseline gap-x-2">
        <MosaicText variant="tiny" className="font-mono">
          {name}
        </MosaicText>
        <MosaicText variant="tiny" tone="text-subtle" className="font-mono">
          {specs}
        </MosaicText>
        <MosaicText variant="tiny" tone="primary" className="font-mono">
          text-{name}
        </MosaicText>
      </View>

      <View className={wide ? 'flex-row gap-4' : undefined}>
        <TypeStrip
          theme={lightTheme.colors}
          style={sampleStyle}
          className={wide ? 'min-w-0 flex-1' : undefined}
        />
        <TypeStrip
          theme={darkTheme.colors}
          style={sampleStyle}
          className={wide ? 'min-w-0 flex-1' : undefined}
        />
      </View>
    </View>
  );
}

/**
 * Full-width specimen painted on that theme's own canvas with the raw token —
 * real size, line-height and tracking, not MosaicText, which always paints in
 * the active theme. Two lines are allowed on purpose: wrapping is what makes
 * the line-height token visible. Side by side on a wide window, stacked on a
 * narrow one — either way the strips touch, with no radius and no gap.
 */
function TypeStrip({
  theme,
  style,
  className,
}: {
  theme: ThemeColors;
  style: TextStyle;
  className?: string;
}) {
  return (
    <View
      className={['px-3 py-2', className].filter(Boolean).join(' ')}
      style={{ backgroundColor: theme.background }}
    >
      <Text style={[style, { color: theme.text }]} numberOfLines={2}>
        {TYPE_SAMPLE}
      </Text>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Spacing
// ---------------------------------------------------------------------------

function SpacingSection() {
  const { t } = useI18n();
  const entries = Object.entries(lightTheme.spacing) as [
    keyof ThemeSpacing,
    number,
  ][];

  return (
    <TokenSection
      title={t('dev.tokens.spacing')}
      subtitle={t('dev.tokens.sharedNote')}
    >
      {entries.map(([name, value]) => (
        <SpacingRow key={name} name={name} value={value} />
      ))}
    </TokenSection>
  );
}

/** Bar drawn at 1:1 with the token value, so relative sizes are true. */
function SpacingRow({ name, value }: { name: string; value: number }) {
  return (
    <View className="flex-row items-center gap-3 py-1">
      <MosaicText variant="tiny" className="w-16 shrink-0 font-mono">
        {name}
      </MosaicText>
      <View className="h-3 min-w-0 flex-1 justify-center overflow-hidden rounded-full bg-primary-muted">
        <View
          className="h-3 rounded-full bg-primary"
          style={{ width: value }}
        />
      </View>
      <MosaicText
        variant="tiny"
        tone="text-muted"
        className="w-11 shrink-0 text-right font-mono"
      >
        {value}px
      </MosaicText>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Radius
// ---------------------------------------------------------------------------

function RadiusSection({ scheme }: { scheme: Scheme }) {
  const { t } = useI18n();
  const entries = Object.entries(lightTheme.radius) as [
    keyof typeof radiusTokens,
    number,
  ][];

  return (
    <TokenSection
      title={t('dev.tokens.radius')}
      subtitle={t('dev.tokens.sharedNote')}
    >
      <View className="flex-row flex-wrap gap-x-4 gap-y-3">
        {entries.map(([name, value]) => (
          <RadiusBox
            key={name}
            name={name}
            value={value}
            theme={scheme === 'light' ? lightTheme.colors : darkTheme.colors}
          />
        ))}
      </View>
    </TokenSection>
  );
}

function RadiusBox({
  name,
  value,
  theme,
}: {
  name: string;
  value: number;
  theme: ThemeColors;
}) {
  return (
    <View className="w-20 items-center gap-1.5">
      <View
        className="h-14 w-14 border"
        style={{
          borderRadius: value,
          backgroundColor: theme.surface,
          borderColor: theme.border,
        }}
      />
      <MosaicText variant="tiny" className="font-mono">
        {name}
      </MosaicText>
      <MosaicText variant="tiny" tone="text-muted" className="font-mono">
        {value}px
      </MosaicText>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Shadows
// ---------------------------------------------------------------------------

const SHADOW_KEYS = Object.keys(lightTheme.shadows) as (keyof ThemeShadows)[];

function ShadowsSection({ scheme }: { scheme: Scheme }) {
  const { t } = useI18n();

  return (
    <TokenSection title={t('dev.tokens.shadows')}>
      {SHADOW_KEYS.map((key, index) => (
        <ShadowRow
          key={key}
          name={key}
          scheme={scheme}
          divider={index < SHADOW_KEYS.length - 1}
        />
      ))}
    </TokenSection>
  );
}

/** Numeric summary: color · opacity · offset · radius · elevation. */
function describeShadow(token: ShadowToken): string {
  const offset = token.shadowOffset
    ? `${token.shadowOffset.width},${token.shadowOffset.height}`
    : '0,0';
  return [
    token.shadowColor,
    `op ${token.shadowOpacity}`,
    `off ${offset}`,
    `r ${token.shadowRadius}`,
    token.elevation !== undefined ? `e${token.elevation}` : null,
  ]
    .filter(Boolean)
    .join(' · ');
}

function ShadowRow({
  name,
  scheme,
  divider,
}: {
  name: keyof ThemeShadows;
  scheme: Scheme;
  divider: boolean;
}) {
  const { t } = useI18n();

  return (
    <View
      className={
        divider ? 'gap-2 border-b border-border-muted py-3' : 'gap-2 py-3'
      }
    >
      <View className="flex-row flex-wrap items-baseline gap-x-2">
        <MosaicText variant="tiny" className="font-mono">
          {name}
        </MosaicText>
        <MosaicText variant="tiny" tone="text-subtle" className="font-mono">
          {describeShadow(lightTheme.shadows[name])}
        </MosaicText>
      </View>

      <View className="flex-row gap-4">
        <ShadowPreview
          label={t('dev.tokens.light')}
          active={scheme === 'light'}
          theme={lightTheme.colors}
          token={lightTheme.shadows[name]}
        />
        <ShadowPreview
          label={t('dev.tokens.dark')}
          active={scheme === 'dark'}
          theme={darkTheme.colors}
          token={darkTheme.shadows[name]}
        />
      </View>
    </View>
  );
}

/** Card carrying exactly that theme's shadow token. */
function ShadowPreview({
  label,
  active,
  theme,
  token,
}: {
  label: string;
  active: boolean;
  theme: ThemeColors;
  token: ShadowToken;
}) {
  return (
    <View className="min-w-0 flex-1 gap-1.5">
      <MosaicText
        variant="tiny"
        tone={active ? 'primary' : 'text-subtle'}
        weight={active ? '600' : undefined}
      >
        {label}
      </MosaicText>
      <View
        style={[
          token,
          {
            backgroundColor: theme.surface,
            borderColor: theme.border,
            borderWidth: 1,
            borderRadius: radiusTokens.md,
          },
        ]}
        className="h-16 items-center justify-center"
      >
        <MosaicText variant="tiny" style={{ color: theme.textMuted }}>
          Mosaic 拼图
        </MosaicText>
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Motion & breakpoints
// ---------------------------------------------------------------------------

/** Static values that live outside the Theme object but ship with it. */
const MOTION_ROWS: [string, string][] = [
  ['motion.duration.fast', `${motion.duration.fast}ms`],
  ['motion.duration.base', `${motion.duration.base}ms`],
  [
    'motion.spring',
    `damping ${motion.spring.damping} · stiffness ${motion.spring.stiffness} · mass ${motion.spring.mass}`,
  ],
  [
    'motion.press',
    `opacity ${motion.press.opacity} · scale ${motion.press.scale}`,
  ],
  ['breakpoints.medium', `${BREAKPOINTS.medium}`],
  ['breakpoints.split', `${BREAKPOINTS.split}`],
  ['breakpoints.expanded', `${BREAKPOINTS.expanded}`],
  ['contentMaxWidth', `${CONTENT_MAX_WIDTH}`],
];

function MotionSection() {
  const { t } = useI18n();

  return (
    <TokenSection title={t('dev.tokens.motion')}>
      {MOTION_ROWS.map(([label, value], index) => (
        <View
          key={label}
          className={
            index < MOTION_ROWS.length - 1
              ? 'gap-1 border-b border-border-muted py-2'
              : 'gap-1 py-2'
          }
        >
          <MosaicText variant="tiny" className="font-mono">
            {label}
          </MosaicText>
          <MosaicText variant="tiny" tone="text-muted" className="font-mono">
            {value}
          </MosaicText>
        </View>
      ))}
    </TokenSection>
  );
}
