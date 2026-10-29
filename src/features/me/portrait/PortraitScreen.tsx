import { router } from 'expo-router';
import { View } from 'react-native';

import {
  MosaicAICard,
  MosaicButton,
  MosaicChip,
  MosaicScreen,
  MosaicScreenHeader,
  MosaicScrollView,
  MosaicSectionHeader,
  MosaicText,
} from '@/components/mosaic';
import { useI18n } from '@/i18n/useI18n';

import { PortraitAvatar } from './components/PortraitAvatar';
import { TraitRow } from './components/TraitRow';
import { getTraitRecords, mockPortrait } from './mock';

/**
 * “My Portrait” second-level page — the summary of the user's self-knowledge.
 *
 * Three blocks only (MVP): the persona hero (avatar + keyword chips), the AI's
 * overall reading, and the core traits. Each trait is a hairline list row in
 * the “描述 + 证据数量” form (方案 A) that opens the trait detail page, where
 * the actual records are shown (方案 B); the home stays a digest, the detail
 * page is the exploration space.
 */
export function PortraitScreen() {
  const { t } = useI18n();
  const portrait = mockPortrait;

  const openTrait = (traitId: string) => {
    router.push({
      pathname: '/me/portrait/[traitId]',
      params: { traitId },
    });
  };

  return (
    <MosaicScreen>
      <MosaicScreenHeader
        title={t(portrait.titleKey)}
        onBack={() => router.back()}
      />

      <MosaicScrollView
        className="flex-1"
        contentContainerClassName="px-page pb-40"
        showsVerticalScrollIndicator={false}
      >
        {/* Block 1 — persona identity: avatar + name (the page title lives in
            the header, so the body starts straight at the persona), with the
            AI's keyword impressions as chips below */}
        <View className="mt-3 flex-row items-center gap-4">
          <PortraitAvatar name={t(portrait.personaNameKey)} />
          <View className="min-w-0 flex-1">
            <MosaicText variant="display" weight="700">
              {t(portrait.personaNameKey)}
            </MosaicText>
            <MosaicText
              variant="caption"
              tone="text-muted"
              className="mt-1"
              style={{ lineHeight: 20 }}
            >
              {t(portrait.personaLabelKey)}
            </MosaicText>
          </View>
        </View>

        <View className="mt-4 flex-row flex-wrap gap-2">
          {portrait.impressionKeys.map((key) => (
            <MosaicChip key={key} label={t(key)} size="md" />
          ))}
        </View>

        {/* Block 2 — AI 对你的理解 */}
        <View className="mt-8">
          <MosaicSectionHeader
            title={t('portrait.understanding.title')}
            size="md"
            className="mb-3"
          />

          <MosaicAICard
            tone="sage"
            content={portrait.understandingKeys.map((key) => t(key))}
          />
        </View>

        {/* Block 3 — core traits: description + evidence count (方案 A) */}
        <View className="mt-8">
          <MosaicSectionHeader
            title={t('portrait.traits.title')}
            subtitle={t('portrait.traits.count', {
              count: portrait.traits.length,
            })}
            size="md"
            className="mb-3"
          />

          {/* De-carded list: each row is separated by a hairline, and the
              list itself closes with a matching bottom rule. */}
          <View className="mt-3 border-b border-border">
            {portrait.traits.map((trait) => (
              <TraitRow
                key={trait.id}
                title={t(trait.titleKey)}
                summary={t(trait.summaryKey)}
                relatedLabel={t('portrait.traits.relatedCount', {
                  count: getTraitRecords(trait).length,
                })}
                onPress={() => openTrait(trait.id)}
              />
            ))}
          </View>
        </View>

        {/* AI self-exploration entry: one tap moves the conversation to the
            Chat tab (the portrait itself never renders a chat composer). */}
        <View className="mt-8">
          <MosaicSectionHeader
            title={t(portrait.exploreTitleKey)}
            size="md"
            className="mb-3"
          />

          <MosaicAICard
            tone="lav"
            sparkles
            title={t(portrait.exploreQuestionKey)}
            titleVariant="body"
            content={t(portrait.exploreHintKey)}
            footer={
              <MosaicButton
                variant="secondary"
                size="md"
                className="w-full"
                onPress={() => router.push('/chat')}
              >
                {t(portrait.exploreCtaKey)}
              </MosaicButton>
            }
          />

          {/* Mock-data notice stays on the page: the traits are a concept
              preview, not a real analysis of the user's records. */}
          <MosaicText
            variant="caption"
            tone="text-subtle"
            className="mt-3 text-center"
          >
            {t(portrait.disclaimerKey)}
          </MosaicText>
        </View>
      </MosaicScrollView>
    </MosaicScreen>
  );
}
