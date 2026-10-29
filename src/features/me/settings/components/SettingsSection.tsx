import type { ReactNode } from 'react';
import { View } from 'react-native';

import {
  MosaicCard,
  MosaicList,
  MosaicText,
  type MosaicCardPadded,
} from '@/components/mosaic';

export interface SettingsSectionProps {
  /** iOS-style group label above the card */
  title?: string;
  /** Helper text under the card */
  description?: string;
  children: ReactNode;
  className?: string;
  /** Card inner padding level; use `none` for edge-to-edge rows */
  padded?: MosaicCardPadded;
}

/**
 * One grouped settings section: optional label, a card-wrapped list and an
 * optional caption. Keeps every settings page on the same iOS-like rhythm.
 */
export function SettingsSection({
  title,
  description,
  children,
  className,
  padded = 'card',
}: SettingsSectionProps) {
  return (
    <View className={['gap-2', className].filter(Boolean).join(' ')}>
      {title && (
        <MosaicText
          variant="caption"
          tone="text-muted"
          weight="500"
          className="px-1"
        >
          {title}
        </MosaicText>
      )}

      <MosaicCard padded={padded}>
        <MosaicList>{children}</MosaicList>
      </MosaicCard>

      {description && (
        <MosaicText variant="caption" tone="text-subtle" className="px-1">
          {description}
        </MosaicText>
      )}
    </View>
  );
}
