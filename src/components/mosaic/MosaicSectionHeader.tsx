import type { LucideIcon } from 'lucide-react-native';
import { ChevronRight, MoreHorizontal } from 'lucide-react-native';
import { forwardRef, type ComponentRef } from 'react';
import { View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { useI18n } from '@/i18n/useI18n';

import { MosaicIconButton } from './MosaicIconButton';
import { MosaicPressable } from './MosaicPressable';
import { MosaicText, type MosaicTextVariant } from './MosaicText';

export type MosaicSectionHeaderSize = 'sm' | 'md' | 'lg' | 'xl';

/**
 * Text sizes are rendered through MosaicText (plain RN Text) on purpose:
 * gluestack's Text merges className with tailwind-variants, which treats
 * custom `text-<size>` classes as text colors and drops them, leaving the
 * default `text-base` (16px) and making the `size` prop a no-op.
 */
const titleVariant: Record<MosaicSectionHeaderSize, MosaicTextVariant> = {
  sm: 'body',
  md: 'title',
  lg: 'display',
  xl: 'headline',
};

export interface MosaicSectionHeaderProps {
  title: string;
  /** 副标题，如「5 块拼图」（原型 .muted） */
  subtitle?: string;
  /** 标题字号：sm 16px / md 20px（默认）/ lg 28px / xl 36px */
  size?: MosaicSectionHeaderSize;
  icon?: LucideIcon;
  /**
   * 右侧文字操作（如「查看全部」）。传入后优先于 actionIcon 渲染为文字链接；
   * 右侧没有操作时不显示任何内容。
   */
  actionLabel?: string;
  /** 传入 onAction 即显示右侧按钮；actionIcon 默认 MoreHorizontal */
  actionIcon?: LucideIcon;
  onAction?: () => void;
  actionAccessibilityLabel?: string;
  /** 底部分隔线（卡片内「标题 + 列表」结构，原型 listcard header） */
  divider?: boolean;
  className?: string;
}

export const MosaicSectionHeader = forwardRef<
  ComponentRef<typeof View>,
  MosaicSectionHeaderProps
>(function MosaicSectionHeader(
  {
    title,
    subtitle,
    size = 'md',
    icon,
    actionLabel,
    actionIcon = MoreHorizontal,
    onAction,
    actionAccessibilityLabel,
    divider = false,
    className,
  },
  ref,
) {
  const { t } = useI18n();
  const resolvedActionLabel =
    actionAccessibilityLabel ?? actionLabel ?? t('common.more');

  return (
    <View
      ref={ref}
      className={[
        'flex-row items-center justify-between gap-3',
        divider && 'mb-3 border-b border-border pb-3',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <View className="min-w-0 flex-1 flex-row items-center gap-2">
        {icon && <Icon as={icon} size="sm" className="text-primary" />}

        <View className="min-w-0 flex-1">
          <MosaicText
            variant={titleVariant[size]}
            weight={size === 'sm' ? '600' : undefined}
          >
            {title}
          </MosaicText>
          {subtitle && (
            <MosaicText variant="caption" tone="text-muted" className="mt-0.5">
              {subtitle}
            </MosaicText>
          )}
        </View>
      </View>

      {onAction &&
        (actionLabel ? (
          <MosaicPressable
            onPress={onAction}
            accessibilityLabel={resolvedActionLabel}
            className="flex-row items-center gap-0.5"
          >
            <MosaicText variant="caption" tone="text-muted">
              {actionLabel}
            </MosaicText>
            <Icon as={ChevronRight} size="2xs" className="text-text-muted" />
          </MosaicPressable>
        ) : (
          <MosaicIconButton
            variant="ghost"
            size="sm"
            onPress={onAction}
            accessibilityLabel={resolvedActionLabel}
          >
            <Icon as={actionIcon} size="sm" className="text-text-muted" />
          </MosaicIconButton>
        ))}
    </View>
  );
},
);
