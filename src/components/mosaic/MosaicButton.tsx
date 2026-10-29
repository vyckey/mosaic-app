import React, { forwardRef, type ComponentRef } from 'react';

import { Button } from '@/components/ui/button';

import {
  glassRimStyle,
  glassSurfaceClassName,
  MosaicGlass,
} from './MosaicGlass';
import { MosaicText, type MosaicTextTone, type MosaicTextVariant } from './MosaicText';

type BaseButtonProps = React.ComponentProps<typeof Button>;

export interface MosaicButtonProps extends Omit<
  BaseButtonProps,
  'variant' | 'size' | 'children'
> {
  /**
   * Plain-string children automatically get the variant's font size and
   * foreground color. Composite children (icons, fragments, components) are
   * rendered as-is and must style their own text — they are deliberately not
   * wrapped recursively, since icons/nodes may not belong inside a Text.
   *
   * Icon-only buttons (no children) should pass `accessibilityLabel` so screen
   * readers can announce the action.
   */
  children?: React.ReactNode;
  /**
   * surface = solid pill with a hairline border (screen-header actions over a
   * flat page background); glass = liquid-glass pill, only over images / maps /
   * scrolling content (see MosaicGlass). The other variants map onto the matching gluestack button styles.
   */
  variant?:
    | 'primary'
    | 'secondary'
    | 'ghost'
    | 'destructive'
    | 'surface'
    | 'glass';
  /**
   * Label tone for the glass variant: `primary` paints the label in the sage
   * accent so a glass CTA keeps the emphasis without a solid fill.
   * Ignored by the solid variants (their label colors are fixed by the variant).
   */
  tone?: 'default' | 'primary';
  /**
   * MosaicButton is the single owner of button dimensions: the base Button is
   * always rendered with size="default" and these classes win conflicts (see
   * sizeClassName).
   */
  size?: 'sm' | 'md' | 'lg';
}

type NonGlassVariant = Exclude<
  NonNullable<MosaicButtonProps['variant']>,
  'glass' | 'surface'
>;

interface VariantConfig {
  /** gluestack Button variant: supplies the default background + disabled look */
  base: React.ComponentProps<typeof Button>['variant'];
  /**
   * Mosaic classes appended after the base tva classes. The whole string is
   * resolved by tailwind-merge inside tva (base → variants → className), so
   * conflicting utilities are last-wins: these reliably override gluestack.
   */
  className: string;
  /** Foreground applied to plain-string labels (MosaicText tone) */
  textTone: MosaicTextTone;
}

/**
 * Single source of truth for the non-glass variants: adding e.g. `outline`
 * later only means adding one entry here — no new conditionals in the render.
 */
const variantConfig: Record<NonGlassVariant, VariantConfig> = {
  primary: {
    base: 'default',
    className:
      'bg-primary-strong data-[active=true]:bg-primary-muted-foreground',
    textTone: 'primary-foreground',
  },
  secondary: {
    base: 'secondary',
    className: 'bg-secondary data-[active=true]:bg-surface-muted',
    textTone: 'secondary-foreground',
  },
  ghost: {
    base: 'ghost',
    className: 'bg-transparent data-[active=true]:bg-primary-muted',
    textTone: 'text',
  },
  destructive: {
    base: 'destructive',
    // Explicit background on both schemes: the gluestack base paints
    // `dark:bg-destructive/60`, and an alpha modifier on a CSS variable does not
    // resolve on native, which left the dark-mode button fully transparent.
    // Pressed shade dims instead of swapping shade: danger is already the
    // deepest rose step that keeps the solid label legible.
    className: 'bg-danger dark:bg-danger data-[active=true]:opacity-85',
    textTone: 'danger-foreground',
  },
};

/**
 * Sizes are merged after the base tva output (h-fit, size-default px-4/py-2,
 * rounded-md), so tailwind-merge lets these win every height/padding conflict —
 * dimensions stay owned by MosaicButton. Radius is not a size concern: each
 * branch renders `rounded-full`, so every button is a pill — the same corner
 * shape as the pill input fields.
 */
const sizeClassName: Record<NonNullable<MosaicButtonProps['size']>, string> = {
  sm: 'h-8 px-3',
  md: 'h-11 px-4',
  lg: 'h-control px-5',
};

/** Typography variant of the plain-string label for each button size */
const sizeTextVariant: Record<
  NonNullable<MosaicButtonProps['size']>,
  MosaicTextVariant
> = {
  sm: 'tiny',
  md: 'caption',
  lg: 'caption',
};

export const MosaicButton = forwardRef<
  ComponentRef<typeof Button>,
  MosaicButtonProps
>(function MosaicButton(
  {
    variant = 'primary',
    tone = 'default',
    size = 'md',
    className,
    children,
    ...props
  },
  ref,
) {
  const isPlainLabel = typeof children === 'string';

  // Liquid-glass variant: an absolute, touch-transparent glass layer paints
  // behind the label (glassSurfaceClassName = inset-0; a childless MosaicGlass
  // sets pointerEvents="none", so presses and scrolls pass through untouched).
  if (variant === 'glass' || variant === 'surface') {
    return (
      <Button
        ref={ref}
        {...props}
        variant="ghost"
        size="default"
        className={[
          'justify-center overflow-hidden rounded-full',
          variant === 'surface'
            ? 'border border-border bg-surface'
            : 'bg-transparent',
          sizeClassName[size],
          'data-[active=true]:bg-primary-muted',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {variant === 'glass' && (
          <MosaicGlass
            className={glassSurfaceClassName}
            style={glassRimStyle}
          />
        )}
        {isPlainLabel ? (
          <MosaicText
            variant={sizeTextVariant[size]}
            weight="600"
            tone={tone === 'primary' ? 'primary' : 'text'}
          >
            {children}
          </MosaicText>
        ) : (
          children
        )}
      </Button>
    );
  }

  const config = variantConfig[variant];

  return (
    <Button
      ref={ref}
      {...props}
      variant={config.base}
      size="default"
      className={[
        'justify-center rounded-full',
        sizeClassName[size],
        config.className,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {isPlainLabel ? (
        <MosaicText
          variant={sizeTextVariant[size]}
          weight="600"
          tone={config.textTone}
        >
          {children}
        </MosaicText>
      ) : (
        children
      )}
    </Button>
  );
});
