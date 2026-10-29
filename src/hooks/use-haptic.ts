import * as Haptics from 'expo-haptics';
import { useCallback } from 'react';
import { Platform } from 'react-native';

/**
 * The three haptic styles used across the app:
 *
 * - `selection` — light tick for picking or switching (tabs, chips, rows,
 *   segmented controls). Mirrors `Haptics.selectionAsync()`.
 * - `light` — subtle tap for ordinary presses.
 * - `medium` — heavier thud for commit actions (save, delete, create).
 */
export type HapticStyle = 'selection' | 'light' | 'medium';

/** Signature returned by {@link useHaptic}; `style` defaults to `light`. */
export type HapticTrigger = (style?: HapticStyle) => void;

/**
 * Returns a stable function that fires haptic feedback for a press.
 *
 * ```tsx
 * const haptic = useHaptic();
 * <Pressable onPress={() => { haptic('selection'); pick(value); }} />
 * ```
 *
 * Guards apply on both ends: web has no haptics, and builds without the
 * native module (an Expo Go binary older than the JS package, for example)
 * reject with `UnavailabilityError` — neither may break the press itself.
 */
export function useHaptic(): HapticTrigger {
  return useCallback((style: HapticStyle = 'light') => {
    if (Platform.OS === 'web') return;

    try {
      const feedback =
        style === 'selection'
          ? Haptics.selectionAsync()
          : Haptics.impactAsync(
              style === 'medium'
                ? Haptics.ImpactFeedbackStyle.Medium
                : Haptics.ImpactFeedbackStyle.Light,
            );
      // A rejection must never surface as an uncaught promise rejection.
      void Promise.resolve(feedback).catch(() => {});
    } catch {
      // Native module unavailable — the press simply stays silent.
    }
  }, []);
}
