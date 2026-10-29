import { View } from 'react-native';

import {
  MosaicList,
  MosaicListRow,
  MosaicSectionHeader,
  MosaicText,
} from '@/components/mosaic';
import { useI18n } from '@/i18n/useI18n';

import type { TodayFragment } from '../types';

interface TodayFragmentsProps {
  fragments: TodayFragment[];
  onPress?: (fragment: TodayFragment) => void;
  /** Opens the stream filtered to today's fragments. */
  onViewAll?: () => void;
}

export function TodayFragments({
  fragments,
  onPress,
  onViewAll,
}: TodayFragmentsProps) {
  const { t } = useI18n();

  const visibleFragments = fragments.slice(0, 3);

  return (
    <View>
      <MosaicSectionHeader
        title={t('home.fragmentsTitle')}
        subtitle={t('home.fragmentsSubtitle', { count: fragments.length })}
        size="md"
        actionLabel={t('home.viewAll')}
        onAction={onViewAll}
        className="mb-1"
      />

      <MosaicList>
        {visibleFragments.map((fragment) => (
          <MosaicListRow
            key={fragment.id}
            leading={
              <View className="h-9 w-9 items-center justify-center rounded-md bg-primary-muted">
                <MosaicText variant="subtitle">{fragment.emoji}</MosaicText>
              </View>
            }
            title={fragment.content}
            subtitle={`${fragment.time} · ${fragment.type}`}
            onPress={() => onPress?.(fragment)}
          />
        ))}
      </MosaicList>
    </View>
  );
}
