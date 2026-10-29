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

const variantClassName: Record<MosaicTextVariant, string> = {
  headline: 'text-headline leading-none',
  display: 'text-display leading-none',
  title: 'text-title leading-none',
  subtitle: 'text-subtitle leading-none',
  body: 'text-body leading-none',
  caption: 'text-caption leading-none',
  tiny: 'text-tiny leading-none',
  micro: 'text-micro leading-none',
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
