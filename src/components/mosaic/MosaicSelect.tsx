import { Check } from 'lucide-react-native';
import {
  forwardRef,
  type ComponentRef,
  type ReactElement,
  type Ref,
} from 'react';
import { Pressable, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { useHaptic } from '@/hooks/use-haptic';
import { useI18n } from '@/i18n/useI18n';

import { MosaicButton } from './MosaicButton';
import { MosaicText } from './MosaicText';

export interface MosaicSelectProps<T extends string> {
  /** 可选项列表 */
  options: { label: string; value: T }[];
  /** 暂存的选中值，状态由使用方持有 */
  stagedValue?: T;
  /** 点击选项时回调，使用方更新暂存值 */
  onStage?: (value: T) => void;
  /** 点击「保存」时回调，使用方提交暂存值并关闭弹层 */
  onSave?: () => void;
  className?: string;
}

/** select 式选项面板：点选仅暂存，「保存」时经 onSave 提交；通常置于 MosaicSheet 内 */
function MosaicSelectRender<T extends string>(
  { options, stagedValue, onStage, onSave, className }: MosaicSelectProps<T>,
  ref: Ref<ComponentRef<typeof View>>,
) {
  const { t } = useI18n();
  // The save button commits the staged value — a commit, so the heavier thud.
  const haptic = useHaptic();

  return (
    <View ref={ref} className={['w-full', className].filter(Boolean).join(' ')}>
      <View className="w-full gap-1">
        {options.map((option) => {
          const isSelected = stagedValue === option.value;
          return (
            <Pressable
              key={option.value}
              onPress={() => onStage?.(option.value)}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              className={[
                // Solid tokens only: `active:bg-accent/50` never painted on
                // native (the `/50` alpha compiles to `color-mix()`, which
                // NativeWind can't apply to a Pressable), and `bg-accent` is
                // the legacy shadcn alias for `primary-muted`.
                'w-full flex-row items-center justify-between rounded-sm px-3 py-3 active:bg-primary-soft',
                isSelected ? 'bg-primary-muted' : '',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              <MosaicText variant="body">{option.label}</MosaicText>
              {isSelected && (
                <Icon as={Check} size="sm" className="shrink-0 text-primary" />
              )}
            </Pressable>
          );
        })}
      </View>

      <MosaicButton
        variant="primary"
        size="lg"
        onPress={() => {
          haptic('medium');
          onSave?.();
        }}
        className="mt-3 w-full"
      >
        {t('common.save')}
      </MosaicButton>
    </View>
  );
}

/**
 * `forwardRef` erases a function's type parameters, so the generic render
 * function above is re-exposed through a cast: call sites keep inferring `T`
 * from `options` while the component still forwards its ref to the root View.
 */
export const MosaicSelect = forwardRef(MosaicSelectRender) as <T extends string>(
  props: MosaicSelectProps<T> & { ref?: Ref<ComponentRef<typeof View>> },
) => ReactElement;
