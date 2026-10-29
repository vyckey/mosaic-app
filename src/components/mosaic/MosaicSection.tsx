import React, { forwardRef, type ComponentRef } from 'react';
import { View } from 'react-native';

type BaseViewProps = React.ComponentProps<typeof View>;

export interface MosaicSectionProps extends BaseViewProps {
  spacing?: 'none' | 'sm' | 'md' | 'lg';
}

export const MosaicSection = forwardRef<
  ComponentRef<typeof View>,
  MosaicSectionProps
>(function MosaicSection({ spacing = 'md', className, ...props }, ref) {
  const spacingClassName = {
    none: 'gap-0',
    sm: 'gap-2',
    md: 'gap-4',
    lg: 'gap-6',
  }[spacing];

  return (
    <View
      {...props}
      ref={ref}
      className={['w-full', spacingClassName, className]
        .filter(Boolean)
        .join(' ')}
    />
  );
});
