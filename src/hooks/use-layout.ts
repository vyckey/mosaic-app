import { useWindowDimensions } from 'react-native';

import {
  isSplitWidth,
  windowClassForWidth,
  windowValueForWidth,
  type ColumnSpec,
  type WindowClass,
  type WindowValue,
} from '@/theme/breakpoints';

/**
 * Responsive-layout hooks (docs/responsive.md §2).
 *
 * All structural decisions (which component to render, split or not, how many
 * columns) go through these hooks — NativeWind class names must stay static
 * literals, so responsive *structure* can never be expressed with `md:`/`lg:`
 * prefixes. `useWindowDimensions` re-renders on rotation and window resize,
 * so every consumer follows automatically.
 */

/** Coarse window class: 'compact' (<600) | 'medium' (600–839) | 'expanded' (≥840) */
export function useWindowClass(): WindowClass {
  const { width } = useWindowDimensions();
  return windowClassForWidth(width);
}

/** True when the window is wide enough (≥768) for the master-detail split */
export function useSplitScreen(): boolean {
  const { width } = useWindowDimensions();
  return isSplitWidth(width);
}

/**
 * Resolved value of the current window class, e.g.
 *
 * ```ts
 * const gap = useWindowValue({ compact: 12, medium: 16, expanded: 24 });
 * ```
 *
 * Missing levels fall back to the next smaller provided value
 * (expanded → medium → compact), so callers only specify what differs.
 * Re-renders on rotation / window resize like every hook here.
 */
export function useWindowValue<T>(values: WindowValue<T>): T {
  const { width } = useWindowDimensions();
  return windowValueForWidth(width, values);
}

/**
 * Column count for grid layouts — the numeric special case of
 * `useWindowValue`, e.g. `useColumns({ compact: 1, medium: 2, expanded: 3 })`.
 */
export function useColumns(spec: ColumnSpec): number {
  return useWindowValue(spec);
}
