import { forwardRef, type ComponentRef } from 'react';
import { Pressable, View } from 'react-native';

import { useHaptic } from '@/hooks/use-haptic';
import { useTheme } from '@/hooks/use-theme';

import { MosaicText } from './MosaicText';

export interface MosaicTabBarOption {
  value: string;
  label: string;
}

export interface MosaicTabBarProps {
  options: readonly MosaicTabBarOption[];
  value?: string;
  onChange?: (value: string) => void;
  className?: string;
  accessibilityLabel?: string;
}

/**
 * Text-only tab bar: simple labels with a colored underline under the active
 * tab. Controlled — the caller owns `value` and reacts to `onChange`.
 */
export const MosaicTabBar = forwardRef<
  ComponentRef<typeof View>,
  MosaicTabBarProps
>(function MosaicTabBar(
  { options, value, onChange, className, accessibilityLabel },
  ref,
) {
  const theme = useTheme();
  // Switching tabs is a pick, not a commit — one selection tick per tap.
  const haptic = useHaptic();

  return (
    <View
      ref={ref}
      className={['flex-row items-end justify-center gap-6', className]
        .filter(Boolean)
        .join(' ')}
      accessibilityLabel={accessibilityLabel}
    >
      {options.map((option) => {
        const active = option.value === value;

        return (
          <Pressable
            key={option.value}
            onPress={
              onChange
                ? () => {
                    if (active) return;
                    haptic('selection');
                    onChange(option.value);
                  }
                : undefined
            }
            disabled={!onChange}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={option.label}
            className="items-center active:opacity-70"
          >
            <MosaicText
              variant="body"
              weight={active ? '600' : '500'}
              tone={active ? 'text' : 'text-muted'}
              numberOfLines={1}
            >
              {option.label}
            </MosaicText>
            <View
              className="mt-1.5 rounded-full"
              style={{
                height: 3,
                width: '100%',
                backgroundColor: active ? theme.colors.primary : 'transparent',
              }}
            />
          </Pressable>
        );
      })}
    </View>
  );
});
