import React, { forwardRef, type ComponentRef } from 'react';

import { Button } from '@/components/ui/button';

import {
  glassRimStyle,
  glassSurfaceClassName,
  MosaicGlass,
} from './MosaicGlass';

type BaseButtonProps = React.ComponentProps<typeof Button>;

export interface MosaicIconButtonProps extends Omit<
  BaseButtonProps,
  'variant' | 'size' | 'children'
> {
  children?: React.ReactNode;
  /**
   * soft = prototype .iconbtn (light sage fill, drawn as a circle);
   * surface = solid `surface` disc + hairline border (toolbars and content
   * areas over a flat page background, where glass has nothing to blur and
   * disappears);
   * glass = circular liquid-glass surface (transparent, for chrom floating over
   * images, maps or scrolling content, and for screen-header controls on the
   * header's semi-transparent band).
   */
  variant?: 'soft' | 'primary' | 'ghost' | 'surface' | 'glass';
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

type SolidVariant = Exclude<
  NonNullable<MosaicIconButtonProps['variant']>,
  'glass'
>;

const variantClassName: Record<SolidVariant, string> = {
  soft: 'bg-primary-muted data-[active=true]:bg-primary-soft',
  primary: 'bg-primary data-[active=true]:bg-primary-strong',
  ghost: 'bg-transparent data-[active=true]:bg-primary-muted',
  surface:
    'border border-border bg-surface data-[active=true]:bg-primary-muted',
};

/**
 * Sizes carry no radius: every icon button is a circle (rounded-full sits on
 * each branch) — the "controls = capsule" rule of the unified radius system.
 * sm/md/lg heights match MosaicButton's sm/md/lg (32/44/50) so one size name
 * means one height across the button family;
 * xl is the floating create button (64 = tab bar height).
 */
const sizeClassName: Record<
  NonNullable<MosaicIconButtonProps['size']>,
  string
> = {
  sm: 'h-8 w-8',
  md: 'h-11 w-11',
  lg: 'h-control w-control',
  xl: 'h-16 w-16',
};

export const MosaicIconButton = forwardRef<
  ComponentRef<typeof Button>,
  MosaicIconButtonProps
>(function MosaicIconButton(
  { variant = 'soft', size = 'md', className, children, ...props },
  ref,
) {
  // Liquid-glass variant: a circular glass layer paints behind the icon.
  if (variant === 'glass') {
    return (
      <Button
        ref={ref}
        {...props}
        variant="ghost"
        size="default"
        className={[
          'items-center justify-center overflow-hidden rounded-full bg-transparent p-0',
          sizeClassName[size],
          'data-[active=true]:bg-primary-muted',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
      >
        <MosaicGlass className={glassSurfaceClassName} style={glassRimStyle} />
        {children}
      </Button>
    );
  }

  return (
    <Button
      ref={ref}
      {...props}
      variant="ghost"
      size="default"
      className={[
        'items-center justify-center rounded-full p-0',
        sizeClassName[size],
        variantClassName[variant],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {children}
    </Button>
  );
});
