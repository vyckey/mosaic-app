import type { LucideIcon } from 'lucide-react-native';
import { forwardRef, type ComponentRef } from 'react';
import { View } from 'react-native';

import { Icon } from '@/components/ui/icon';

import { MosaicText } from './MosaicText';

export interface MosaicIconBadgeProps {
  /** 二选一：矢量图标 */
  icon?: LucideIcon;
  /** 二选一：emoji（原型 .emoji 记录图标块） */
  emoji?: string;
  size?: 'sm' | 'md';
  tone?: 'sage' | 'soft';
  className?: string;
}

const sizeClassName = {
  sm: 'h-8 w-8 rounded-md',
  md: 'h-9 w-9 rounded-md',
};

const toneClassName = {
  sage: 'bg-primary-muted',
  soft: 'bg-primary-soft',
};

export const MosaicIconBadge = forwardRef<
  ComponentRef<typeof View>,
  MosaicIconBadgeProps
>(function MosaicIconBadge(
  { icon, emoji, size = 'md', tone = 'sage', className },
  ref,
) {
  return (
    <View
      ref={ref}
      className={[
        'items-center justify-center',
        sizeClassName[size],
        toneClassName[tone],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {emoji ? (
        // Emoji sizes mirror the old raw classes: text-base (16) for sm,
        // text-lg (18) for md — body/subtitle tokens are the same sizes.
        <MosaicText variant={size === 'sm' ? 'body' : 'subtitle'}>
          {emoji}
        </MosaicText>
      ) : icon ? (
        <Icon as={icon} size="sm" className="text-primary-strong" />
      ) : null}
    </View>
  );
});
