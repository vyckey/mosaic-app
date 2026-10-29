import { View } from 'react-native';

import {
  MosaicAICard,
  MosaicChip,
  MosaicSectionHeader,
} from '@/components/mosaic';
import { useI18n } from '@/i18n/useI18n';

interface TodayInsightProps {
  title?: string;
  highlight?: string;
  detail?: string;
  onAccurate?: () => void;
  onChat?: () => void;
}

/**
 * Home's AI insight block: section header plus the shared AI card — the
 * highlight/detail copy is the card body, the feedback chips live in the
 * card footer.
 */
export function TodayInsight({
  highlight,
  detail,
  onAccurate,
  onChat,
}: TodayInsightProps) {
  const { t } = useI18n();

  const resolvedHighlight = highlight ?? t('home.insightHighlight');
  const resolvedDetail = detail ?? t('home.insightDetail');

  return (
    <View>
      <MosaicSectionHeader
        title={t('home.aiInsight')}
        size="md"
        className="mb-3"
      />

      <MosaicAICard
        content={[resolvedHighlight, resolvedDetail]}
        footer={
          <View className="flex-row gap-2 justify-end">
            <MosaicChip label={t('home.accurate')} active={true} onPress={onAccurate} />
            <MosaicChip label={t('home.chatMore')} onPress={onChat} />
          </View>
        }
      />
    </View>
  );
}
