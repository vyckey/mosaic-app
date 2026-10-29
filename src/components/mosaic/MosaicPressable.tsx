import { forwardRef, type ComponentRef, type ReactNode } from 'react';
import type { PressableProps, StyleProp, ViewStyle } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Platform, Pressable as RNPressable } from 'react-native';

import { motion } from '@/theme/motion';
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
  /** Light hapti on press-in (native-only); off by default */
  haptic?: boolean;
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
        if (haptic && Platform.OS !== 'web') {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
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
      className={className}
    >
      {children}
    </RNPressable>
  );
});
