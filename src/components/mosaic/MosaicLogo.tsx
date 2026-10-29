import { forwardRef, useId, type ComponentRef } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Svg, { ClipPath, Defs, G, Rect } from 'react-native-svg';

import { colors } from '@/design/colors';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { darkTheme, lightTheme } from '@/theme';

/**
 * Colorways of Concept 1 from docs/prototype/logo-design.html:
 * - `sage`:   A 鼠尾草 + 陶土（原版）
 * - `mood`:   B 情绪四色（绿 / 紫 / 蓝 / 黄）
 * - `clay`:   C 暖陶土
 * - `dusk`:   D 鼠尾草 + 灰紫
 */
export type MosaicLogoPalette = 'sage' | 'mood' | 'clay' | 'dusk';

export interface MosaicLogoProps {
  /** Logo edge length in points (default 48). */
  size?: number;
  /** Colorway, resolved against the active light / dark scheme. */
  palette?: MosaicLogoPalette;
  /** Draw a hairline border around the rounded plate (default true). */
  showBorder?: boolean;
  /**
   * Force a color scheme (e.g. for light / dark previews). Defaults to the
   * active app appearance.
   */
  scheme?: 'light' | 'dark';
  /** Accessible name; defaults to the brand name. */
  accessibilityLabel?: string;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}

export type MosaicLogoTileColors = readonly [string, string, string, string];

/**
 * Four tile fills per palette, in visual order: top-left, top-right,
 * bottom-left, accent tile. Values come from the raw palette (light and dark
 * variants are listed separately in the design prototype).
 */
export const MOSAIC_LOGO_PALETTES: Record<
  'light' | 'dark',
  Record<MosaicLogoPalette, MosaicLogoTileColors>
> = {
  light: {
    sage: [colors.sage[300], colors.sage[500], colors.sage[600], colors.clay[500]],
    mood: [
      colors.sage[400],
      colors.lavender[400],
      colors.sky[400],
      colors.amber[500],
    ],
    clay: [colors.clay[200], colors.clay[400], colors.clay[600], colors.sage[500]],
    dusk: [
      colors.sage[300],
      colors.sage[500],
      colors.sage[600],
      colors.lavender[400],
    ],
  },
  dark: {
    sage: [colors.sage[700], colors.sage[500], colors.sage[350], colors.clay[400]],
    mood: [
      colors.sage[500],
      colors.lavender[500],
      colors.sky[500],
      colors.amber[300],
    ],
    clay: [colors.clay[800], colors.clay[600], colors.clay[300], colors.sage[400]],
    dusk: [
      colors.sage[700],
      colors.sage[500],
      colors.sage[350],
      colors.lavender[300],
    ],
  },
};

const PLATE_BACKGROUND: Record<'light' | 'dark', string> = {
  light: colors.moss[50],
  dark: colors.moss[950],
};

/** 2×2 rounded tiles on a 100×100 viewBox; the accent tile is tilted 9°. */
const TILES = [
  { x: 17, y: 17, width: 30, height: 30 },
  { x: 53, y: 17, width: 30, height: 30 },
  { x: 17, y: 53, width: 30, height: 30 },
  {
    x: 55,
    y: 55,
    width: 30,
    height: 30,
    transform: 'rotate(9, 70, 70)',
  },
] as const;

const PLATE_RADIUS = 22.5;
const TILE_RADIUS = 8;
/** Kept in viewBox units so the border stays hairline at every size. */
const BORDER_WIDTH = 2;

/**
 * Brand logo: four rounded tiles where the fourth one just dropped in.
 * Scales cleanly from small icons to hero usage; colors follow the app's
 * light / dark appearance automatically.
 *
 * ```tsx
 * <MosaicLogo size={64} palette="mood" />
 * ```
 */
export const MosaicLogo = forwardRef<
  ComponentRef<typeof Svg>,
  MosaicLogoProps
>(function MosaicLogo(
  {
    size = 48,
    palette = 'sage',
    showBorder = true,
    scheme: forcedScheme,
    accessibilityLabel = 'Mosaic',
    testID,
    style,
  },
  ref,
) {
  const activeScheme = useColorScheme();
  const scheme = forcedScheme ?? activeScheme;
  const theme = scheme === 'dark' ? darkTheme : lightTheme;
  const tileColors = MOSAIC_LOGO_PALETTES[scheme][palette];

  // Clip ids must be unique in the DOM (web) and stable across renders.
  const clipId = `mosaic-logo-clip-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;

  return (
    <Svg
      ref={ref}
      width={size}
      height={size}
      viewBox="0 0 100 100"
      style={style}
      testID={testID}
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
    >
      <Defs>
        <ClipPath id={clipId}>
          <Rect width={100} height={100} rx={PLATE_RADIUS} />
        </ClipPath>
      </Defs>
      <G clipPath={`url(#${clipId})`}>
        <Rect width={100} height={100} fill={PLATE_BACKGROUND[scheme]} />
        {TILES.map((tile, index) => (
          <Rect
            key={index}
            x={tile.x}
            y={tile.y}
            width={tile.width}
            height={tile.height}
            rx={TILE_RADIUS}
            fill={tileColors[index]}
            transform={'transform' in tile ? tile.transform : undefined}
          />
        ))}
      </G>
      {showBorder ? (
        <Rect
          x={BORDER_WIDTH / 2}
          y={BORDER_WIDTH / 2}
          width={100 - BORDER_WIDTH}
          height={100 - BORDER_WIDTH}
          rx={PLATE_RADIUS - BORDER_WIDTH / 2}
          fill="none"
          stroke={theme.colors.border}
          strokeWidth={BORDER_WIDTH}
        />
      ) : null}
    </Svg>
  );
});
