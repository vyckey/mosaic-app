import { forwardRef, type ComponentRef, type ReactNode } from 'react';
import type { PressableProps, StyleProp, ViewStyle } from 'react-native';
import { Pressable as RNPressable } from 'react-native';

import { useHaptic, type HapticStyle } from '@/hooks/use-haptic';
import { motion } from '@/theme/motion';
/**
 * Web-only pointer/keyboard feedback layered on top of the native press
 * style: a faint fade on hover and a 2px `--color-ring` outline on keyboard
 * focus. The pseudo-classes simply never match on native, so the same string
 * is safe on iOS/Android (the repo already uses unprefixed `hover:` in `ui/`).
 */
const WEB_FEEDBACK_CLASSES =
  'hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring';

export interface MosaicPressableProps extends Omit<
  PressableProps,
  'children' | 'onPress' | 'style'
> {
  children: ReactNode;
  onPress?: PressableProps['onPress'];
  /** Press fade amount (0–1); 1 disables the fade. Default `motion.press.opacity` */
  pressedOpacity?: number;
  /** Press scale (0-1); 1-disables the shrink. Default `motion.press.scale` */
  pressedScale?: number;
  /**
   * Haptic on press-in (native-only), off by default: `true` fires the light
   * style, or pass a `HapticStyle` (`selection` | `light` | `medium`).
   */
  haptic?: boolean | HapticStyle;
  /** Container layout style (box sizing, margins…) — the container stays unstyled otherwise */
  style?: StyleProp<ViewStyle>;
  className?: string;
}

/**
 * Pressable with the Mosaic press feedback. Forwards its ref and the remaining
 * Pressable props, so it can also serve as a gluestack menu trigger:
 *
 * ```tsx
 * trigger={({ ...triggerProps }) => <MosaicPressable {...triggerProps} />}
 * ```
 */
export const MosaicPressable = forwardRef<
  ComponentRef<typeof RNPressable>,
  MosaicPressableProps
>(function MosaicPressable(
  {
    children,
    onPress,
    disabled = false,
    pressedOpacity = motion.press.opacity,
    pressedScale = motion.press.scale,
    haptic = false,
    onPressIn,
    style,
    className,
    accessibilityLabel,
    accessibilityRole = 'button',
    hitSlop,
    ...props
  },
  ref,
) {
  const fireHaptic = useHaptic();

  return (
    <RNPressable
      {...props}
      ref={ref}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      hitSlop={hitSlop}
      onPressIn={(event) => {
        if (haptic) {
          fireHaptic(haptic === true ? 'light' : haptic);
        }
        onPressIn?.(event);
      }}
      // Feedback is driven by the `pressed` flag; a runtime-built `active:`
      // class is invisible to the Tailwind scanner and never generated.
      style={({ pressed }) => [
        style,
        disabled && { opacity: 0.5 },
        !disabled &&
          pressed && {
            opacity: pressedOpacity,
            transform: [{ scale: pressedScale }],
          },
      ]}
      // Caller classes come last so they can still add their own feedback;
      // the web defaults only fill the gap.
      className={[WEB_FEEDBACK_CLASSES, className].filter(Boolean).join(' ')}
    >
      {children}
    </RNPressable>
  );
});
