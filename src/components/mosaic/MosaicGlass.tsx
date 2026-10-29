import React, { type ComponentRef } from 'react';
import {
  Platform,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { BlurView } from 'expo-blur';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { useReduceTransparency } from '@/hooks/use-reduce-transparency';
import { useTheme } from '@/hooks/use-theme';

import {
  GlassView,
  isGlassEffectAPIAvailable,
  isLiquidGlassAvailable,
} from '@/components/ui/liquid-glass';

export type MosaicGlassVariant = 'regular' | 'clear';

export interface MosaicGlassProps {
  children?: React.ReactNode;

  /** NativeWind className */
  className?: string;

  /** Native layout style */
  style?: StyleProp<ViewStyle>;

  /** Glass style */
  variant?: MosaicGlassVariant;

  /** Glass tint color */
  tintColor?: string;

  /** Fallback blur intensity: 1–100 */
  blurIntensity?: number;

  /**
   * Blur sampling target on Android, provided by the caller.
   * Must be expo-blur's `BlurTargetView`, with the blurred content rendered inside it.
   */
  blurTarget?: React.RefObject<ComponentRef<typeof View> | null>;

  /** Enable the native interactive glass effect on iOS */
  interactive?: boolean;
}

/**
 * Usage rule: glass works best when there is content behind it to blur. Use it
 * for chrome floating over images, maps or scrolling content (sheets, sticky
 * headers after scroll). On a flat page background it degrades to a tinted
 * veil, so screen headers that use glass controls paint their own
 * semi-transparent band behind them (see MosaicScreenHeader).
 *
 * Reduce Transparency (iOS Settings → Accessibility, web
 * `prefers-reduced-transparency`) is honoured on every tier: native Liquid
 * Glass and the backdrop-blur fallback are skipped and the veil becomes a
 * solid `surface` with a hairline `border` rim — no translucency anywhere.
 *
 * Shared chrome for liquid-glass button surfaces: an absolute circular layer
 * plus a hairline rim that keeps the glass edge visible over light backgrounds.
 */
export const glassSurfaceClassName =
  'absolute top-0 right-0 bottom-0 left-0 rounded-full';

export const glassRimStyle: ViewStyle = {
  borderWidth: StyleSheet.hairlineWidth,
  borderColor: 'rgba(255,255,255,0.55)',
};

export const MosaicGlass = React.forwardRef<
  React.ComponentRef<typeof GlassView> | React.ComponentRef<typeof View>,
  MosaicGlassProps
>(function MosaicGlass(
  {
    children,
    className,
    style,
    variant = 'regular',
    tintColor,
    blurIntensity = 40,
    blurTarget,
    interactive = false,
  },
  ref,
) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const theme = useTheme();
  const reduceTransparency = useReduceTransparency();

  // A childless glass layer is purely decorative (a surface behind content that
  // lives outside it, e.g. sheet panels / button fills): it must never eat
  // touches, otherwise gestures targeting views beneath it (scrolling!) break.
  // Layers that render children (tab capsule) keep default pointer events.
  const pointerEvents =
    children === undefined && !interactive ? 'none' : undefined;

  // Reduce Transparency: every translucency tier is replaced by an opaque
  // `surface` painted with a hairline `border` rim, so the glass edge stays
  // visible without relying on a see-through fill.
  const solidSurfaceStyle: ViewStyle = {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
    borderWidth: StyleSheet.hairlineWidth,
  };

  // Native Liquid Glass is translucent by definition, so it is skipped while
  // the OS "Reduce Transparency" setting is on — `isLiquidGlassAvailable()`
  // alone cannot be trusted here, it stays `true` when the user limited glass.
  const nativeGlassAvailable =
    Platform.OS === 'ios' &&
    !reduceTransparency &&
    isGlassEffectAPIAvailable() &&
    isLiquidGlassAvailable();

  // iOS: use gluestack's native Liquid Glass wrapper
  if (nativeGlassAvailable) {
    return (
      <GlassView
        ref={ref}
        className={className}
        style={style}
        glassEffectStyle={variant}
        tintColor={tintColor}
        isInteractive={interactive}
        pointerEvents={pointerEvents}
      >
        {children}
      </GlassView>
    );
  }

  // Web: use the gluestack component's built-in backdrop-blur fallback styles,
  // unless Reduce Transparency asks for an opaque surface instead of the blur.
  if (Platform.OS === 'web') {
    if (reduceTransparency) {
      return (
        <View
          ref={ref}
          className={className}
          pointerEvents={pointerEvents}
          style={[{ overflow: 'hidden' }, style, solidSurfaceStyle]}
        >
          {children}
        </View>
      );
    }

    return (
      <GlassView
        ref={ref}
        className={className}
        style={style}
        glassEffectStyle={variant}
        tintColor={tintColor}
        pointerEvents={pointerEvents}
      >
        {children}
      </GlassView>
    );
  }

  // Android / iOS without Liquid Glass:
  // wrap everything in an outer View so the blur never affects content layout.
  // With Reduce Transparency the veil (which can be as thin as 18% alpha) is
  // replaced by an opaque surface plus a hairline rim, and no blur is drawn.
  const fallbackBackground = reduceTransparency
    ? theme.colors.surface
    : (tintColor ??
      (variant === 'clear'
        ? isDark
          ? 'rgba(20,20,22,0.22)'
          : 'rgba(255,255,255,0.18)'
        : isDark
          ? 'rgba(28,28,30,0.58)'
          : 'rgba(255,255,255,0.62)'));

  const clampedIntensity = Math.max(1, Math.min(100, blurIntensity));
  const blurTint = isDark ? 'dark' : 'light';
  const absoluteFill = {
    position: 'absolute' as const,
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  };

  return (
    <View
      ref={ref}
      className={className}
      pointerEvents={pointerEvents}
      style={[
        {
          overflow: 'hidden',
          backgroundColor: fallbackBackground,
        },
        style,
        // Applied last so a translucent caller background can never override
        // the accessibility-mandated opaque fill and rim.
        ...(reduceTransparency
          ? [
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
                borderWidth: StyleSheet.hairlineWidth,
              } satisfies ViewStyle,
            ]
          : []),
      ]}
    >
      {!reduceTransparency &&
      (Platform.OS === 'android' && blurTarget ? (
        <BlurView
          pointerEvents="none"
          blurTarget={blurTarget}
          intensity={clampedIntensity}
          blurMethod="dimezisBlurViewSdk31Plus"
          tint={blurTint}
          style={absoluteFill}
        />
      ) : Platform.OS === 'ios' ? (
        // iOS fallback: native expo-blur, no blurTarget needed
        <BlurView
          pointerEvents="none"
          intensity={clampedIntensity}
          tint={blurTint}
          style={absoluteFill}
        />
      ) : null)}

      {children}
    </View>
  );
});

export default MosaicGlass;
