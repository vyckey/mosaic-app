import { forwardRef, type ComponentRef } from 'react';
import {
  StyleSheet,
  Text as RNText,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Svg, { Rect } from 'react-native-svg';

import { colors } from '@/design/colors';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useI18n } from '@/i18n/useI18n';

import { MOSAIC_LOGO_PALETTES } from './MosaicLogo';

/** Which of the two app themes a wordmark is being rendered against. */
type WordmarkScheme = 'light' | 'dark';

export interface MosaicWordmarkProps {
  /**
   * Font size in points (default 40). Every proportion of the mark scales
   * from this value, so it stays faithful at any size.
   */
  size?: number;
  /**
   * Force a color scheme (e.g. for light / dark previews). Defaults to the
   * active app appearance.
   */
  scheme?: WordmarkScheme;
  /** Accessible name; defaults to the brand name in the wordmark's language. */
  accessibilityLabel?: string;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}

/** Prototype ink: light #2B3329 (moss900), dark #EDF1E5 (moss200). */
const WORDMARK_INK: Record<WordmarkScheme, string> = {
  light: colors.moss[900],
  dark: colors.moss[200],
};

/**
 * Chinese wordmark: 「拼图」 with a small clay tile floating above the top
 * right of 「拼」. Proportions follow docs/prototype/logo-design.html:
 * letter-spacing 2/56em, dot 0.16em at (0.8em, -0.1em), rotated 10°.
 */
export const MosaicWordmarkZh = forwardRef<
  ComponentRef<typeof View>,
  MosaicWordmarkProps
>(function MosaicWordmarkZh(
  {
    size = 40,
    scheme: forcedScheme,
    accessibilityLabel = '拼图',
    testID,
    style,
  },
  ref,
) {
  const activeScheme = useColorScheme();
  const scheme = forcedScheme ?? activeScheme;

  return (
    <View
      ref={ref}
      style={style}
      testID={testID}
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
    >
      <RNText
        numberOfLines={1}
        allowFontScaling={false}
        style={{
          color: WORDMARK_INK[scheme],
          fontSize: size,
          fontWeight: '800',
          letterSpacing: size * (2 / 56),
          lineHeight: size,
          includeFontPadding: false,
        }}
      >
        拼图
      </RNText>
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: size * 0.8,
          top: -size * 0.1,
          width: size * 0.16,
          height: size * 0.16,
          borderRadius: size * 0.04,
          backgroundColor: colors.clay[500],
          transform: [{ rotate: '10deg' }],
        }}
      />
    </View>
  );
});

/**
 * English wordmark: "mosaic" where the "o" is a 2×2 mini tile grid. Proportions
 * follow docs/prototype/logo-design.html: grid 0.5em, grid margin 0.04em
 * horizontal / 0.08em top, tracking -0.5/56em.
 *
 * Nunito is not bundled in the app, so the system rounded / bold face acts as
 * the prototype's fallback (SF Pro Rounded / system-ui).
 */
export const MosaicWordmarkEn = forwardRef<
  ComponentRef<typeof View>,
  MosaicWordmarkProps
>(function MosaicWordmarkEn(
  {
    size = 40,
    scheme: forcedScheme,
    accessibilityLabel = 'Mosaic',
    testID,
    style,
  },
  ref,
) {
  const activeScheme = useColorScheme();
  const scheme = forcedScheme ?? activeScheme;
  const tileColors = MOSAIC_LOGO_PALETTES[scheme].sage;
  const gridSize = size * 0.5;

  const textStyle = {
    color: WORDMARK_INK[scheme],
    fontSize: size,
    fontWeight: '800' as const,
    letterSpacing: size * (-0.5 / 56),
    lineHeight: size,
    includeFontPadding: false,
  };

  return (
    <View
      ref={ref}
      style={[styles.enRow, style]}
      testID={testID}
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
    >
      <RNText numberOfLines={1} allowFontScaling={false} style={textStyle}>
        m
      </RNText>
      <Svg
        width={gridSize}
        height={gridSize}
        viewBox="0 0 20 20"
        style={{
          marginLeft: size * 0.04,
          marginRight: size * 0.04,
          marginTop: size * 0.08,
        }}
      >
        <Rect width={9} height={9} rx={2.4} fill={tileColors[0]} />
        <Rect x={11} width={9} height={9} rx={2.4} fill={tileColors[1]} />
        <Rect y={11} width={9} height={9} rx={2.4} fill={tileColors[2]} />
        <Rect
          x={11.4}
          y={11.4}
          width={9}
          height={9}
          rx={2.4}
          fill={tileColors[3]}
          transform="rotate(9 15.9 15.9)"
        />
      </Svg>
      <RNText numberOfLines={1} allowFontScaling={false} style={textStyle}>
        saic
      </RNText>
    </View>
  );
});

/**
 * Locale-aware wordmark: renders the Chinese mark for zh* locales and the
 * English mark everywhere else, so brand lockups follow the app language
 * without the caller picking a variant. All props are forwarded, including
 * `scheme` overrides used by light / dark previews.
 */
export const MosaicWordmark = forwardRef<
  ComponentRef<typeof View>,
  MosaicWordmarkProps
>(function MosaicWordmark(props, ref) {
  const { locale } = useI18n();

  return locale.startsWith('zh') ? (
    <MosaicWordmarkZh ref={ref} {...props} />
  ) : (
    <MosaicWordmarkEn ref={ref} {...props} />
  );
});

const styles = StyleSheet.create({
  enRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
