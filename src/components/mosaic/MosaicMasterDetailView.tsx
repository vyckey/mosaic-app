import { router, type Href } from 'expo-router';
import {
  createContext,
  forwardRef,
  type ComponentRef,
  type ReactNode,
  useContext,
  useMemo,
} from 'react';
import { useWindowDimensions } from 'react-native';

import { MosaicSplitView } from './MosaicSplitView';

/**
 * Signature of the split-aware selection handler: same argument as
 * `router.push`, but it *replaces* the detail route so the stack depth
 * stays at 1 while the user flips between master rows.
 */
export type SplitSelect = (href: Href) => void;

const SplitViewContext = createContext<SplitSelect | null>(null);

/**
 * Selection handler of the enclosing `MosaicMasterDetailView`, or `null`
 * outside a split (full-screen list).
 *
 * Components never need to know about breakpoints — only whether they are
 * inside a split. Call sites:
 *
 * ```ts
 * const select = useSplitSelect();
 * const href = { pathname: '/records/moment/[recordId]', params: { recordId } };
 * select ? select(href) : router.push(href);
 * ```
 */
export function useSplitSelect(): SplitSelect | null {
  return useContext(SplitViewContext);
}

export interface MosaicMasterDetailViewProps {
  /** Left pane — a full list screen (search bar, filters, scroller, …) */
  master: ReactNode;
  /** Right pane — the detail screen currently pushed on the stack */
  detail: ReactNode;
  /**
   * Master pane width; defaults to `clamp(320, 34% of window, 400)` and is
   * hard-capped at half the window so narrow Stage Manager windows never
   * squeeze the detail pane out.
   */
  masterWidth?: number;
  className?: string;
}

/**
 * Pure master-pane width math (exported for tests): the default is
 * `clamp(320, 34% of window, 400)`, and any width — default or explicit —
 * is capped at half the window so the detail pane always keeps ≥50%.
 */
export function resolveMasterWidth(
  windowWidth: number,
  masterWidth?: number,
): number {
  const resolved =
    masterWidth ?? Math.min(Math.max(windowWidth * 0.34, 320), 400);
  // Floor: 34% of an odd window width yields fractions RN doesn't need
  return Math.floor(Math.min(resolved, windowWidth / 2));
}

/**
 * Route-level master-detail container for wide windows (≥768pt,
 * docs/responsive.md §3).
 *
 * The same route renders either the full-screen detail (narrow) or this
 * split (wide); rotation / window resize flips between them automatically
 * because the caller branches on `useSplitScreen()`.
 *
 * What it adds on top of the plain `MosaicSplitView` arrangement is the
 * selection context: master-row taps become `router.replace` of the detail
 * route instead of `router.push`, so the stack depth stays at 1. Views that
 * are *not* route-driven (a calendar pane, the book's front matter) have
 * local state to keep and should use `MosaicSplitView` directly.
 *
 * Each pane owns its own safe-area and header exactly as it would full
 * screen — the split only decides *arrangement*, never chrome.
 */
export const MosaicMasterDetailView = forwardRef<
  ComponentRef<typeof MosaicSplitView>,
  MosaicMasterDetailViewProps
>(function MosaicMasterDetailView(
  { master, detail, masterWidth, className },
  ref,
) {
  const { width } = useWindowDimensions();
  const effectiveWidth = resolveMasterWidth(width, masterWidth);

  // `router.replace` is a stable module-level function; memo keeps the
  // context value referentially stable across renders.
  const select = useMemo<SplitSelect>(() => (href) => router.replace(href), []);

  return (
    <SplitViewContext.Provider value={select}>
      <MosaicSplitView
        ref={ref}
        left={master}
        right={detail}
        leftWidth={effectiveWidth}
        className={className}
      />
    </SplitViewContext.Provider>
  );
});
