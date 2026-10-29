import type { RecommendedFragment } from './types';

/**
 * Rank discovery fragments by recommendation score (highest first).
 *
 * The feed is intentionally not chronological: the algorithm's affinity score
 * decides the order. Ties break on id so the waterfall stays stable between
 * renders instead of depending on the source array order.
 */
export function rankRecommendedFragments(
  fragments: readonly RecommendedFragment[],
): RecommendedFragment[] {
  return [...fragments].sort(
    (a, b) =>
      b.recommendationScore - a.recommendationScore ||
      a.id.localeCompare(b.id),
  );
}
