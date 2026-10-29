/**
 * Window-size breakpoints — the single source of truth for every layout
 * decision in the app (see docs/responsive.md for the full scheme).
 *
 * Width-based on purpose: one rule covers iPad portrait/landscape, iPhone
 * landscape, iPad Stage Manager / Split View windows, browser resizes and
 * runtime rotation — no device-model detection anywhere.
 *
 * Keep in sync with the Tailwind comment in `src/global.css` if responsive
 * class prefixes (`md:`/`lg:`) are ever introduced.
 */

/** Lower bounds of the window classes (Material window-size classes) */
export const BREAKPOINTS = {
  /** ≥600: phone landscape / small tablet portrait */
  medium: 600,
  /** ≥768: master-detail split view kicks in (decided 2026-12-07) */
  split: 768,
  /** ≥840: Material "expanded" — multi-column grids */
  expanded: 840,
} as const;

/** Coarse window class for structural decisions (columns, density) */
export type WindowClass = 'compact' | 'medium' | 'expanded';

/**
 * Max width of a readable content column (long-form pages, detail bodies).
 * A full-width line on a 1200pt window is unreadable; content beyond this
 * width stays centered with background on both sides.
 */
export const CONTENT_MAX_WIDTH = 760;

/** How a two-pane split divides the window */
export interface SplitPaneSpec {
  /** Share of the window the left pane takes (0.4 → the right keeps ≥60%) */
  ratio: number;
  /** Upper cap in points for the left pane's width */
  max: number;
}

/**
 * Left-pane width of a two-pane view split: `min(max, floor(width × ratio))`.
 *
 * The ratio guarantees the other pane keeps ≥(1 − ratio) of the window; the
 * cap stops the pane at its own ceiling (a readable column for content, a
 * chrome clamp for narrow columns). Floor of the percentage keeps odd window
 * widths integral (docs/responsive.md §3.2.6).
 */
export function splitPaneWidth(
  windowWidth: number,
  { ratio, max }: SplitPaneSpec,
): number {
  return Math.min(max, Math.floor(windowWidth * ratio));
}

/** Pure: window width → window class. Kept render-free so tests cover it directly. */
export function windowClassForWidth(width: number): WindowClass {
  if (width >= BREAKPOINTS.expanded) {
    return 'expanded';
  }
  if (width >= BREAKPOINTS.medium) {
    return 'medium';
  }
  return 'compact';
}

/** Pure: whether the window is wide enough for the master-detail split */
export function isSplitWidth(width: number): boolean {
  return width >= BREAKPOINTS.split;
}

/**
 * Pure: whether a window should use a two-pane book layout. Clearing the
 * width breakpoint is not enough on its own — a tablet held in portrait has
 * the width but no horizontal room to spare — so the window must also be in
 * landscape (wider than tall).
 */
export function isSplitLandscape(width: number, height: number): boolean {
  return isSplitWidth(width) && width > height;
}

/**
 * A value resolved per window class: `compact` is required, the wider
 * levels are optional and fall back to the next smaller provided one
 * (expanded → medium → compact), so callers only specify what differs.
 */
export interface WindowValue<T> {
  compact: T;
  medium?: T;
  expanded?: T;
}

/** Pure: window width → the value of the current window class */
export function windowValueForWidth<T>(
  width: number,
  values: WindowValue<T>,
): T {
  const windowClass = windowClassForWidth(width);
  if (windowClass === 'expanded') {
    return values.expanded ?? values.medium ?? values.compact;
  }
  if (windowClass === 'medium') {
    return values.medium ?? values.compact;
  }
  return values.compact;
}

/** Column-count spec: a numeric `WindowValue` */
export type ColumnSpec = WindowValue<number>;

/** Pure: window width → column count for grid layouts */
export function columnsForWidth(width: number, spec: ColumnSpec): number {
  return windowValueForWidth(width, spec);
}
