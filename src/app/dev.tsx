import { router } from 'expo-router';

import {
  MosaicButton,
  MosaicScreen,
  MosaicScreenHeader,
  MosaicScrollView,
  MosaicText,
} from '@/components/mosaic';
import { mockMomentRecord } from '@/features/records/moment/mock';
import { useI18n } from '@/i18n/useI18n';

/** Prototype/dev-stage entry list for walking through screens one by one */
export default function DevScreen() {
  const { t } = useI18n();

  return (
    <MosaicScreen>
      <MosaicScreenHeader
        title={t('dev.title')}
        onBack={() => router.back()}
      />

      <MosaicScrollView
        className="flex-1"
        contentContainerClassName="px-page pb-10"
        showsVerticalScrollIndicator={false}
      >
        <MosaicText variant="caption" tone="text-muted" className="mb-2 mt-4">
          {t('dev.moment')}
        </MosaicText>
        <MosaicButton
          variant="secondary"
          className="mb-2.5 w-full"
          onPress={() =>
            router.push({
              pathname: '/records/moment/[recordId]',
              params: { recordId: mockMomentRecord.record_id },
            })
          }
        >
          {t('dev.momentDetail')}
        </MosaicButton>
        <MosaicButton
          variant="secondary"
          className="w-full"
          onPress={() => router.push('/moment')}
        >
          {t('dev.momentEdit')}
        </MosaicButton>

        <MosaicText variant="caption" tone="text-muted" className="mb-2 mt-4">
          {t('dev.themeTokens')}
        </MosaicText>
        <MosaicButton
          variant="secondary"
          className="w-full"
          onPress={() => router.push('/dev/theme-tokens')}
        >
          {t('dev.themeTokensSubtitle')}
        </MosaicButton>
      </MosaicScrollView>
    </MosaicScreen>
  );
}
