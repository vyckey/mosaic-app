import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

/**
 * Tracks the OS **Reduce Transparency** accessibility setting:
 *
 * - iOS: Settings → Accessibility → Display & Text Size → Reduce Transparency,
 *   read through `AccessibilityInfo.isReduceTransparencyEnabled()` and kept
 *   live by the `reduceTransparencyChanged` event.
 * - web: react-native-web does not implement the iOS-only API (calling it
 *   would throw), so the equivalent CSS media query
 *   `prefers-reduced-transparency` is used instead.
 * - Android: has no such setting — RN resolves the query to `false`.
 *
 * Components that paint translucent chrome (liquid glass, blur, veils) must
 * consult this before rendering: when it is `true` a see-through surface
 * directly defeats what the user asked for, so they should fall back to solid
 * fills. `MosaicGlass` is the design system's single glass tier and does this
 * for every platform path.
 *
 * Notes:
 * - The value is read asynchronously, so the very first frame may still be
 *   translucent; the change event keeps it accurate afterwards.
 * - A build without the native module rejects the query — that is treated as
 *   "off" rather than crashing an accessibility read.
 */
export function useReduceTransparency(): boolean {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    let isMounted = true;

    // Web: no iOS API here — the media query is the platform's own signal.
    if (Platform.OS === 'web') {
      if (
        typeof window === 'undefined' ||
        typeof window.matchMedia !== 'function'
      ) {
        return () => {
          isMounted = false;
        };
      }

      const query = window.matchMedia('(prefers-reduced-transparency: reduce)');
      const handleChange = (event: MediaQueryListEvent) => {
        if (isMounted) {
          setEnabled(event.matches);
        }
      };

      setEnabled(query.matches);
      query.addEventListener('change', handleChange);

      return () => {
        isMounted = false;
        query.removeEventListener('change', handleChange);
      };
    }

    // Native: query once, then follow the setting live.
    AccessibilityInfo.isReduceTransparencyEnabled()
      .then((value) => {
        if (isMounted) {
          setEnabled(value);
        }
      })
      // Missing native module (old binary, test env) — stay "off", never throw.
      .catch(() => {});

    const subscription = AccessibilityInfo.addEventListener(
      'reduceTransparencyChanged',
      (value) => {
        if (isMounted) {
          setEnabled(value);
        }
      },
    );

    return () => {
      isMounted = false;
      subscription.remove();
    };
  }, []);

  return enabled;
}
