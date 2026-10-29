import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';

import {
  MosaicAICard,
  MosaicButton,
  MosaicScreen,
  MosaicScreenHeader,
  MosaicSectionHeader,
  MosaicText,
} from '@/components/mosaic';
import { RecordsStream } from '@/features/records/components/RecordsStream';
import { useI18n } from '@/i18n/useI18n';

import { findPortraitTrait, getTraitRecords } from './mock';

export interface TraitDetailScreenProps {
  /** Route param: the trait id (`/me/portrait/[traitId]`) */
  traitId: string;
}

/** Relaxed line height for the long-form trait copy (≈1.6) */
const DETAIL_LINE_HEIGHT = 26;

/**
 * Trait detail — the exploration space behind a portrait row (方案 B).
 *
 * Full description first, then every cited record through the shared
 * `RecordsStream` (de-carded feed rows, identical to the Records tab) where
 * each row opens its real record detail, then a chat entry that carries the
 * trait into the Chat tab.
 */
export function TraitDetailScreen({ traitId }: TraitDetailScreenProps) {
  const { t } = useI18n();
  const trait = findPortraitTrait(traitId);

  if (!trait) {
    return (
      <MosaicScreen>
        <MosaicScreenHeader
          title={t('portrait.title')}
          onBack={() => router.back()}
        />
        <View className="flex-1 items-center justify-center px-[18px]">
          <MosaicText variant="body" tone="text-muted">
            {t('portrait.detail.notFound')}
          </MosaicText>
        </View>
      </MosaicScreen>
    );
  }

  const records = getTraitRecords(trait);

  return (
    <MosaicScreen>
      <MosaicScreenHeader
        title={t(trait.titleKey)}
        onBack={() => router.back()}
      />

      <ScrollView
        className="flex-1"
        contentContainerClassName="px-[18px] pb-40 pt-2"
        showsVerticalScrollIndicator={false}
      >
        {/* Body starts at the copy: the trait name and its basis live in the
            header, so no second display title here. */}
        <MosaicText
          variant="body"
          style={{ lineHeight: DETAIL_LINE_HEIGHT }}
        >
          {t(trait.detailKey)}
        </MosaicText>

        {/* Evidence: the real feed rows (RecordsStream, inline mode) — the
            same de-carded entry component as the Records tab, so a cited
            record looks and behaves exactly like it does in the feed. */}
        <View className="mt-8">
          <MosaicSectionHeader
            title={t('portrait.detail.evidence')}
            subtitle={t('portrait.traits.relatedCount', {
              count: records.length,
            })}
            size="md"
            className="mb-3"
          />

          {records.length > 0 ? (
            <RecordsStream records={records} inline />
          ) : (
            <MosaicText variant="caption" tone="text-muted">
              {t('portrait.detail.evidenceEmpty')}
            </MosaicText>
          )}
        </View>

        {/* Chat entry: the trait travels into the conversation as context */}
        <View className="mt-8">
          <MosaicAICard
            sparkles
            title={t('portrait.detail.chat')}
            content={t('portrait.detail.chatHint')}
            footer={
              <MosaicButton
                variant="secondary"
                size="md"
                className="w-full"
                onPress={() => router.push('/chat')}
              >
                {t('portrait.detail.chatCta')}
              </MosaicButton>
            }
          />
        </View>
      </ScrollView>
    </MosaicScreen>
  );
}
