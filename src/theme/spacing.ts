import type { ThemeSpacing } from './types';

/**
 * Spacing tokens — JS side of the single spacing scale.
 *
 * ⚠️ global.css `@theme { --spacing-* }` mirrors this file 1:1 (it is what
 * Tailwind reads when it compiles `p-card`, `px-page`, `h-control`, …), so a
 * value changed here must be changed there too — and vice versa. The two lists
 * must stay identical: `xs…3xl` are the generic tiers, `page` / `card` /
 * `cardGap` / `control` are the semantic names components should reach for
 * (a card's inner padding is `p-card`, never `p-lg`).
 */
export const spacing: ThemeSpacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  '2xl': 32,
  '3xl': 48,
  /** Shared control height (inputs, lg buttons) */
  control: 50,
  /** Page gutter (prototype .content padding) */
  page: 18,
  /** Card inner padding */
  card: 18,
  /** Gap between cards */
  cardGap: 16,
};
