import { Children, forwardRef, type ComponentRef, type ReactNode } from 'react';
import { View } from 'react-native';

import { MosaicText } from './MosaicText';

export interface MosaicStatProps {
  /** 大号数值，如「7.3」「892」 */
  value: string;
  /** 数值下方小字说明（原型 .stat .tiny） */
  label?: string;
  className?: string;
}

/** 对应原型 .stat：浅底数据块 */
export const MosaicStat = forwardRef<
  ComponentRef<typeof View>,
  MosaicStatProps
>(function MosaicStat({ value, label, className }, ref) {
  return (
    <View
      ref={ref}
      className={[
        'items-center rounded-md bg-surface-muted px-3 py-3',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <MosaicText variant="title" weight="700">
        {value}
      </MosaicText>
      {label && (
        <MosaicText variant="tiny" tone="text-muted" className="mt-0.5">
          {label}
        </MosaicText>
      )}
    </View>
  );
});

export interface MosaicStatGridProps {
  /** 子项（通常是 MosaicStat），自动均分一行 */
  children: ReactNode;
  className?: string;
}

/** 对应原型 .stats：横向均分的数据块行 */
export const MosaicStatGrid = forwardRef<
  ComponentRef<typeof View>,
  MosaicStatGridProps
>(function MosaicStatGrid({ children, className }, ref) {
  return (
    <View
      ref={ref}
      className={['flex-row gap-2.5', className].filter(Boolean).join(' ')}
    >
      {Children.map(children, (child, index) => (
        <View key={index} className="flex-1">
          {child}
        </View>
      ))}
    </View>
  );
});
