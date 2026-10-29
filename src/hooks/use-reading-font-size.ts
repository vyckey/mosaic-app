import { useSettingsStore } from '@/stores/use-settings-store';

import { useTheme } from './use-theme';

/**
 * Multiplier the body token is scaled by for each stored size preference.
 * Kept close to the reading screen rather than in `theme/` because it only
 * applies to long-form narrative — the rest of the app still uses the fixed
 * typography tokens (see `MosaicText`).
 */
const READING_SCALE: Record<'small' | 'standard' | 'large', number> = {
  small: 0.9,
  standard: 1,
  large: 1.15,
};

/** Line-height ratio for long-form reading (doc §4.4 ≈ 1.7–1.9). */
const READING_LINE_HEIGHT_RATIO = 1.75;

export interface ReadingFontSize {
  /** Body size in px after the preference multiplier */
  fontSize: number;
  /** Matching line height in px */
  lineHeight: number;
}

/**
 * Body text metrics for the life-story book, driven by the global
 * `appearance.fontSize` preference (the same switch the Appearance settings
 * page writes — the book is its first consumer).
 *
 * Returns plain numbers so callers can hand them to `MosaicText`'s `style`
 * prop, which overrides the variant's fixed Tailwind size.
 */
export function useReadingFontSize(): ReadingFontSize {
  const preference = useSettingsStore((state) => state.appearance.fontSize);
  const theme = useTheme();

  const fontSize = Math.round(
    theme.typography.body.fontSize * READING_SCALE[preference],
  );

  return {
    fontSize,
    lineHeight: Math.round(fontSize * READING_LINE_HEIGHT_RATIO),
  };
}
