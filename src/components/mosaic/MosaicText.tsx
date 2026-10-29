import { serifFontFamily } from '@/theme/typography';
import { forwardRef, type ComponentRef, type ReactNode } from 'react';
import { Text as RNText, type TextProps } from 'react-native';

export type MosaicTextVariant =
  | 'headline'
  | 'display'
  | 'title'
  | 'subtitle'
  | 'body'
  | 'caption'
  | 'tiny'
  | 'micro';

export type MosaicTextTone =
  | 'text'
  | 'text-muted'
  | 'text-subtle'
  | 'text-disabled'
  | 'primary'
  | 'primary-foreground'
  | 'secondary-foreground'
  | 'danger-foreground'
  | 'danger'
  | 'success'
  | 'warning';

export type MosaicTextWeight = '300' | '400' | '500' | '600' | '700';

export interface MosaicTextProps extends TextProps {
  variant?: MosaicTextVariant;
  tone?: MosaicTextTone;
  weight?: MosaicTextWeight;
  truncated?: boolean;
  children?: ReactNode;
}

/**
 * Line height comes from the `text-*` utility itself — `--text-*--line-height`
 * in global.css (display 36, body 24, caption 20, …), resolved through the
 * `var(--tw-leading, <px>)` fallback by react-native-css >= 4.0.0-rc.2.
 *
 * Never add `leading-none` here: it would pin every variant to 1em, which
 * overrides the token and makes iOS clip glyphs (line box shorter than the
 * font's ascent + descent, worst for CJK).
 */
const variantClassName: Record<MosaicTextVariant, string> = {
  headline: 'text-headline',
  display: 'text-display',
  title: 'text-title',
  subtitle: 'text-subtitle',
  body: 'text-body',
  caption: 'text-caption',
  tiny: 'text-tiny',
  micro: 'text-micro',
};

const serifVariants: ReadonlySet<MosaicTextVariant> = new Set([
  'headline',
  'display',
]);

const toneClassName: Record<MosaicTextTone, string> = {
  text: 'text-text',
  'text-muted': 'text-text-muted',
  'text-subtle': 'text-text-subtle',
  'text-disabled': 'text-text-disabled',
  primary: 'text-primary',
  'primary-foreground': 'text-primary-foreground',
  'secondary-foreground': 'text-secondary-foreground',
  'danger-foreground': 'text-danger-foreground',
  danger: 'text-danger',
  success: 'text-success',
  warning: 'text-warning',
};

const weightClassName: Record<MosaicTextWeight, string> = {
  '300': 'font-light',
  '400': 'font-normal',
  '500': 'font-medium',
  '600': 'font-semibold',
  '700': 'font-bold',
};

export const MosaicText = forwardRef<
  ComponentRef<typeof RNText>,
  MosaicTextProps
>(function MosaicText(
  {
    variant = 'body',
    tone = 'text',
    weight,
    truncated,
    className,
    children,
    style,
    ...props
  },
  ref,
) {
  return (
    <RNText
      ref={ref}
      className={[
        variantClassName[variant],
        toneClassName[tone],
        'will-change-variable',
        weight && weightClassName[weight],
        truncated && 'truncate',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      style={
        serifVariants.has(variant)
          ? [{ fontFamily: serifFontFamily }, style]
          : style
      }
      numberOfLines={truncated ? 1 : undefined}
      {...props}
    >
      {children}
    </RNText>
  );
});
