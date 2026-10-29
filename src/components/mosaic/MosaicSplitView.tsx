import { forwardRef, type ComponentRef, type ReactNode } from 'react';
import { View } from 'react-native';

export type MosaicSplitWidth =
  /** Absolute points — `splitPaneWidth(…)`, `Math.floor(width / 2)` */
  | number
  /** Share of the row, resolved by the layout engine — `'50%'` */
  | `${number}%`;

export interface MosaicSplitViewProps {
  /** Left pane — the fixed-width half (list, menu, front matter…) */
  left: ReactNode;
  /** Right pane — the half that fills what the left leaves over */
  right: ReactNode;
  /**
   * Left pane width: points (`384`) or a share of the row (`'50%'`), so a
   * caller can hand the ratio straight to the layout engine instead of
   * re-deriving it from `useWindowDimensions`. Percentage resolves against
   * this row's own width, i.e. exactly the split container.
   *
   * The *policy* still belongs to the caller, because only the caller
   * knows what the left half is: `splitPaneWidth(width, { ratio, max })`
   * for the 40% views (records, me), `'50%'` / `Math.floor(width / 2)`
   * for a true half (the book's front spread), a bare point value for a
   * fixed sidebar (the book's contents pane). Nothing is inferred here —
   * and no `'auto'` / em forms: the left pane is always a definite size,
   * that is the contract.
   */
  leftWidth: MosaicSplitWidth;
  className?: string;
}

/**
 * The arrangement every wide-window view shares — a fixed-width pane on the
 * left, the other filling the rest, divided by a hairline:
 *
 * ```
 * ┌────── left (leftWidth) ──────────┬──────── right (flex-1) ─────────┐
 * │ navigation / chrome              │ content                         │
 * └──────────────────────────────────┴─────────────────────────────────┘
 * ```
 *
 * It decides **arrangement only, never chrome and never the breakpoint**:
 * each pane keeps its own safe-area, scroller and header exactly as it
 * would full screen, and the caller still branches on `useSplitScreen()`
 * (docs/responsive.md §2) — so the narrow path stays byte-for-byte the
 * phone layout. Views that self-arrange use it directly
 * (`RecordsCalendar`, `RecordsMap`, `MeScreen`, the book's `BookSplitView`);
 * `MosaicMasterDetailView` composes it under the route-level master-detail
 * pattern, which adds `useSplitSelect()` on top — which is why the props
 * here are plain `left`/`right`: this component knows geometry, not
 * selection semantics.
 *
 * The pane classes are the shared convention: `shrink-0` keeps the left
 * pane from being squeezed, `overflow-hidden` clips what a pane must not
 * spill, and the right carries `min-w-0` so its flex basis never overflows
 * the row.
 */
export const MosaicSplitView = forwardRef<
  ComponentRef<typeof View>,
  MosaicSplitViewProps
>(function MosaicSplitView({ left, right, leftWidth, className }, ref) {
  return (
    <View
      ref={ref}
      className={['flex-1 flex-row bg-background', className]
        .filter(Boolean)
        .join(' ')}
    >
      <View
        style={{ width: leftWidth }}
        className="shrink-0 overflow-hidden border-r border-border bg-background"
      >
        {left}
      </View>
      {/* min-w-0 so the right pane's flex basis never overflows the row */}
      <View className="min-w-0 flex-1">{right}</View>
    </View>
  );
});
