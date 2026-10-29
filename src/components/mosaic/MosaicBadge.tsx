import { forwardRef, type ComponentRef } from 'react';
import { Platform, View } from 'react-native';

import { MosaicText, type MosaicTextTone } from './MosaicText';

/** Badge colour roles; each maps to a static NativeWind class string. */
export type MosaicBadgeTone = 'danger' | 'primary' | 'neutral';

/** Size levels: `sm` for tight spots (tab icons), `md` is the default pill. */
export type MosaicBadgeSize = 'sm' | 'md';

/**
 * Formats a count for the platform.
 *
 * iOS shows the exact number with no upper bound (the native UIKit badge
 * behaves the same way), while Android collapses anything above `max` to
 * `${max}+` — the Material convention. `jest-expo` runs the iOS platform, so
 * the Android cap is covered by testing this helper directly.
 */
export function formatBadgeCount(
  count: number,
  platform: typeof Platform.OS,
  max = 99,
): string {
  if (platform !== 'ios' && count > max) {
    return `${max}+`;
  }
  return String(count);
}

export interface MosaicBadgeProps {
  /** Number rendered in the pill. Missing / `<= 0` renders nothing unless `dot`. */
  count?: number;
  /** Dot with no number (unread marker); ignores `count`. */
  dot?: boolean;
  /** Android cap before collapsing to `${max}+`; iOS never caps. Default 99. */
  max?: number;
  tone?: MosaicBadgeTone;
  size?: MosaicBadgeSize;
  /** Screen-reader announcement; defaults to the rendered label. */
  accessibilityLabel?: string;
  className?: string;
}

/** Fill colours: sage600 keeps white 12px labels at ~4.8:1 (sage500 is icon-only). */
const toneClassName: Record<MosaicBadgeTone, string> = {
  danger: 'bg-danger',
  primary: 'bg-primary-strong',
  neutral: 'bg-border-strong',
};

/**
 * Label colours, expressed as `MosaicText` tones rather than raw classes —
 * `MosaicText` owns the text colour and appends its own `text-text`, so a
 * hand-written `text-*` class would lose the cascade order battle in dark mode.
 */
const labelTone: Record<MosaicBadgeTone, MosaicTextTone> = {
  danger: 'danger-foreground',
  primary: 'primary-foreground',
  neutral: 'text',
};

const pillSizeClassName: Record<MosaicBadgeSize, string> = {
  sm: 'h-4 min-w-4 px-1',
  md: 'h-5 min-w-5 px-1.5',
};

const dotSizeClassName: Record<MosaicBadgeSize, string> = {
  sm: 'h-1.5 w-1.5',
  md: 'h-2 w-2',
};

/**
 * Count badge for tabs, avatars and list rows. Position it yourself — the
 * pill is sized to sit at a corner (`className="absolute -right-1 -top-1"`)
 * or inline in a header.
 *
 * Platform rule: iOS renders the exact count (no cap), Android collapses
 * counts above `max` to `99+`.
 *
 * ```tsx
 * <MosaicBadge count={unreadCount} />
 * <MosaicBadge count={1234} />        // iOS: "1234", Android: "99+"
 * <MosaicBadge dot />                 // unread marker, no number
 * ```
 */
export const MosaicBadge = forwardRef<
  ComponentRef<typeof View>,
  MosaicBadgeProps
>(function MosaicBadge(
  {
    count,
    dot = false,
    max = 99,
    tone = 'danger',
    size = 'md',
    accessibilityLabel,
    className,
  },
  ref,
) {
  const baseClassName = [
    'rounded-full items-center justify-center',
    toneClassName[tone],
    className,
  ]
    .filter(Boolean)
    .join(' ');

  if (dot) {
    // A dot carries no number: it is a bare circle, so the pill's
    // min-width/padding give way to a fixed dot size.
    return (
      <View
        ref={ref}
        accessible
        accessibilityLabel={accessibilityLabel}
        className={[baseClassName, dotSizeClassName[size]]
          .filter(Boolean)
          .join(' ')}
      />
    );
  }

  // No number, no badge: an empty pill would read as a broken affordance.
  if (count === undefined || count <= 0) {
    return null;
  }

  const label = formatBadgeCount(count, Platform.OS, max);

  return (
    <View
      ref={ref}
      accessible
      accessibilityLabel={accessibilityLabel ?? label}
      className={[baseClassName, pillSizeClassName[size]]
        .filter(Boolean)
        .join(' ')}
    >
      {/* MosaicText supplies the `tiny` size, semibold weight, the tone
          colour and its own `will-change-variable` — nothing left to hand-roll. */}
      <MosaicText variant="tiny" weight="600" tone={labelTone[tone]}>
        {label}
      </MosaicText>
    </View>
  );
});
