import React from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { cardStyle } from './styles';
import type { VariantProps } from '@gluestack-ui/utils/nativewind-utils';

type ICardProps = React.ComponentPropsWithoutRef<'div'> & 
  VariantProps<typeof cardStyle> & { 
    className?: string;
    size?: 'default' | 'sm';
  };

const Card = React.forwardRef<HTMLDivElement, ICardProps>(function Card(
  { className, size = 'default', style, ...props },
  ref
) {
  return (
    <div
      className={cardStyle({ size, class: className })}
      // React Native allows `style` to be an array (or a falsy entry), but a
      // raw <div> cannot take one: React DOM iterates the array's indices and
      // throws "Indexed property setter is not supported" when it writes to
      // CSSStyleDeclaration. Flatten to a single object so RN-style callers
      // (e.g. MosaicCard) work on web; `?? undefined` drops the null that
      // flatten() returns for empty input.
      style={
        (StyleSheet.flatten(style as StyleProp<ViewStyle>) ??
          undefined) as React.CSSProperties | undefined
      }
      {...props}
      ref={ref}
    />
  );
});

Card.displayName = 'Card';

export { Card };
