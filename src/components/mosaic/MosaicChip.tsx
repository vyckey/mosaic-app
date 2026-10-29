import type { LucideIcon } from 'lucide-react-native';
import { X } from 'lucide-react-native';
import { forwardRef, type ComponentRef } from 'react';
import { Pressable, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { useHaptic } from '@/hooks/use-haptic';
import { useI18n } from '@/i18n/useI18n';
import { MosaicText } from './MosaicText';

/** Chip size levels: `sm` is the compact default, `md` is one step larger. */
export type MosaicChipSize = 'sm' | 'md';

export interface MosaicChipProps {
  label: string;
  emoji?: string;
  icon?: LucideIcon;
  /** 选中态：实心鼠尾草 + 白字（原型 .chip.active） */
  active?: boolean;
  /** 传入后可点击；不传则渲染为纯展示标签（原型年度关键词场景） */
  onPress?: () => void;
  /** 右侧删除按钮（最近搜索等可删除标签场景），点击不触发 onPress */
  onRemove?: () => void;
  /** 尺寸档位；默认 sm 保持原有的紧凑外观 */
  size?: MosaicChipSize;
  className?: string;
}

interface ChipSizeConfig {
  /** Horizontal/vertical padding when the chip has no remove button */
  container: string;
  /** Padding when a remove button sits on the right, so the X hugs the edge */
  removable: string;
  text: string;
  /** Icon size token matching the label scale */
  icon: 'xs' | 'sm';
}

const sizeConfig: Record<MosaicChipSize, ChipSizeConfig> = {
  sm: {
    container: 'px-3 py-1.5',
    removable: 'pl-3 pr-1.5 py-1.5',
    text: 'text-tiny',
    icon: 'xs',
  },
  md: {
    container: 'px-3.5 py-2',
    removable: 'pl-3.5 pr-2 py-2',
    text: 'text-caption',
    icon: 'sm',
  },
};

/** 对应原型 .chip：圆角小胶囊，用于筛选 / 标签 / 轻操作 */
export const MosaicChip = forwardRef<
  ComponentRef<typeof View> | ComponentRef<typeof Pressable>,
  MosaicChipProps
>(function MosaicChip(
  {
    label,
    emoji,
    icon,
    active = false,
    onPress,
    onRemove,
    size = 'sm',
    className,
  },
  ref,
) {
  const { t } = useI18n();
  const config = sizeConfig[size];
  // Tapping the pill picks it (selection); removing it is a delete (medium).
  const haptic = useHaptic();
  // Colour class for the emoji/icon glyphs (they take no `tone` of their own).
  // The label must NOT use this: MosaicText always appends its own tone class,
  // so passing `text-primary-foreground` in className would leave two competing
  // colour classes on one element — `.text-text` is generated later in the
  // compiled CSS and wins, rendering the selected label dark. The label
  // switches via `tone` instead, so exactly one colour class is ever present.
  const glyphClassName = active ? 'text-primary-foreground' : 'text-text';

  const rowClassName = [
    'flex-row items-center justify-center gap-1 rounded-full',
    onRemove ? config.removable : config.container,
    active ? 'bg-primary-strong' : 'bg-primary-muted', // sage600: white label 4.8:1
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const content = (
    <>
      {emoji && (
        // Emoji follows the chip's size scale (tiny for sm, caption for md) —
        // the same sizes as the config.text utility this replaces.
        <MosaicText
          variant={size === 'sm' ? 'tiny' : 'caption'}
          tone={active ? 'primary-foreground' : 'text'}
        >
          {emoji}
        </MosaicText>
      )}
      {icon && <Icon as={icon} size={config.icon} className={glyphClassName} />}

      {/* `tone` carries the colour so only one colour class is ever applied */}
      <MosaicText
        variant="caption"
        tone={active ? 'primary-foreground' : 'text'}
        className={config.text}
      >
        {label}
      </MosaicText>

      {onRemove && (
        <Pressable
          onPress={() => {
            haptic('medium');
            onRemove?.();
          }}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={t('common.delete')}
          accessibilityState={{ selected: active }}
          className="pl-0.5 active:opacity-70"
        >
          <Icon as={X} size={config.icon} className={glyphClassName} />
        </Pressable>
      )}
    </>
  );

  if (!onPress) {
    return (
      <View ref={ref} className={rowClassName}>
        {content}
      </View>
    );
  }

  return (
    <Pressable
      ref={ref}
      onPress={() => {
        haptic('selection');
        onPress?.();
      }}
      accessibilityRole="button"
      className={[rowClassName, 'active:opacity-80'].filter(Boolean).join(' ')}
    >
      {content}
    </Pressable>
  );
});
