import type { LucideIcon } from 'lucide-react-native';
import { forwardRef, type ComponentRef, type ReactNode } from 'react';
import { View } from 'react-native';

import { MosaicIcon } from './MosaicIcon';
import { MosaicText } from './MosaicText';

export interface MosaicEmptyProps {
  /** Illustrative glyph drawn in the soft disc above the title. */
  icon?: LucideIcon;
  /** One line naming what is missing, e.g. "No moments yet". */
  title: string;
  /** Optional second line that says what to do about it. */
  description?: string;
  /** Optional CTA slot — usually a `MosaicButton` (or any pressable). */
  action?: ReactNode;
  /** Appended to the container; give it `flex-1` to vertically centre inside a list. */
  className?: string;
}

/**
 * Centered empty-state placeholder for lists, sheets and feature screens.
 *
 * Pure presentation: no copy is built in, so callers keep owning i18n and pass
 * the already-translated strings:
 *
 * ```tsx
 * <MosaicEmpty
 *   icon={ImageIcon}
 *   title={t('moment.photosEmpty')}
 *   action={<MosaicButton onPress={pick}>{t('common.add')}</MosaicButton>}
 * />
 * ```
 *
 * Without `className="flex-1"` the block sizes to its content — that is the
 * right shape inside a scroll view, while a fixed-height list container should
 * stretch it so the disc, title and CTA line up in the middle.
 */
export const MosaicEmpty = forwardRef<
  ComponentRef<typeof View>,
  MosaicEmptyProps
>(function MosaicEmpty({ icon, title, description, action, className }, ref) {
  return (
    <View
      ref={ref}
      className={[
        'items-center justify-center px-6 py-12',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {icon && (
        // The disc gives the glyph a home so empties read as one family:
        // solid surface-muted only, the icon itself carries the muted tone.
        <View className="h-14 w-14 items-center justify-center rounded-full bg-surface-muted">
          <MosaicIcon as={icon} size="lg" tone="text-muted" />
        </View>
      )}

      <MosaicText variant="subtitle" weight="600" className="mt-4 text-center">
        {title}
      </MosaicText>

      {description && (
        <MosaicText
          variant="body"
          tone="text-muted"
          className="mt-2 max-w-content text-center"
        >
          {description}
        </MosaicText>
      )}

      {action && <View className="mt-5">{action}</View>}
    </View>
  );
});
