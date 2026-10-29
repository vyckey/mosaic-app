import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import {
  MosaicAICard,
  MosaicButton,
  MosaicCard,
  MosaicImage,
  MosaicScreen,
  MosaicScreenHeader,
  MosaicSectionHeader,
  MosaicText,
} from '@/components/mosaic';
import { mockMosaicRecords } from '@/features/records/mock';
import { useI18n } from '@/i18n/useI18n';

import { ChapterListRow } from './components/ChapterListRow';
import {
  getChapterEvents,
  getChapterRecords,
  getStoryNewRecordCount,
  mockLifeStory,
} from './mock';
import type { StoryChapter } from './types';

/** `1998 — 2014` for a closed stage, `2025 — 至今` for the ongoing one */
function formatRange(chapter: StoryChapter, ongoingLabel: string): string {
  const end = chapter.endYear ?? ongoingLabel;
  return `${chapter.startYear} — ${end}`;
}

/**
 * “人生故事” home — the cover of a book, not a dashboard (doc §3.1).
 *
 * Top to bottom: the cover (abstract image + title + record/chapter stats),
 * an update hint when the feed gained records since the last generation
 * (doc §7.3), the chapter table of contents, and the AI explore entry that
 * moves the conversation to the Chat tab. Chapter editing lives outside this
 * MVP round — the update CTA is a prototype acknowledgement.
 */
export function StoryScreen() {
  const { t } = useI18n();
  const story = mockLifeStory;
  const newRecordCount = getStoryNewRecordCount();

  // Prototype stand-in for the update flow: acknowledging the hint dismisses
  // it (a real implementation would regenerate the narrative first).
  const [updateDismissed, setUpdateDismissed] = useState(false);
  const showUpdateHint = newRecordCount > 0 && !updateDismissed;

  const openChapter = (chapterId: string) => {
    router.push({
      pathname: '/me/story/[chapterId]',
      params: { chapterId },
    });
  };

  return (
    <MosaicScreen>
      <MosaicScreenHeader
        title={t(story.titleKey)}
        onBack={() => router.back()}
      />

      <ScrollView
        className="flex-1"
        contentContainerClassName="px-page pb-40 pt-2"
        showsVerticalScrollIndicator={false}
      >
        {/* Cover — a clay-toned book jacket (clay is 人生故事's tone): the
            abstract image stays deliberately non-personal so it never
            competes with the avatar or Moment photos (doc §2.3) */}
        <View className="mt-3">
          <MosaicCard tone="clay">
            <MosaicImage
              source={{ uri: story.coverUri }}
              width="100%"
              aspectRatio={16 / 9}
              radius="lg"
            />
            <MosaicText variant="display" weight="700" className="mt-4">
              {t(story.titleKey)}
            </MosaicText>
            <MosaicText
              variant="caption"
              tone="text-muted"
              className="mt-1"
              style={{ lineHeight: 20 }}
            >
              {t(story.subtitleKey)}
            </MosaicText>
            <View className="mt-3 flex-row flex-wrap gap-x-4 gap-y-1">
              <MosaicText variant="tiny" tone="text-subtle">
                {t('story.cover.records', { count: mockMosaicRecords.length })}
              </MosaicText>
              <MosaicText variant="tiny" tone="text-subtle">
                {t('story.cover.chapters', { count: story.chapters.length })}
              </MosaicText>
            </View>
          </MosaicCard>
        </View>

        {/* New-material hint: records newer than the last generation mean
            the story is ready for an update (doc §7.3) */}
        {showUpdateHint && (
          <View className="mt-6">
            <MosaicAICard
              sparkles
              title={t('story.update.title')}
              content={t('story.update.body', { count: newRecordCount })}
              footer={
                <MosaicButton
                  variant="secondary"
                  size="md"
                  className="w-full"
                  onPress={() => setUpdateDismissed(true)}
                >
                  {t('story.update.cta')}
                </MosaicButton>
              }
            />
          </View>
        )}

        {/* Table of contents: every chapter as a book-TOC row */}
        <View className="mt-8">
          <MosaicSectionHeader
            title={t('story.chapters.title')}
            subtitle={t('story.chapters.subtitle')}
            size="md"
            className="mb-1"
          />

          <View className="border-t border-border">
            {story.chapters.map((chapter) => (
              <ChapterListRow
                key={chapter.id}
                label={t('story.chapters.label', {
                  number: String(chapter.order).padStart(2, '0'),
                })}
                title={t(chapter.titleKey)}
                summary={t(chapter.summaryKey)}
                range={formatRange(chapter, t('story.chapters.ongoing'))}
                tags={chapter.tagKeys.map((key) => t(key))}
                currentLabel={
                  chapter.endYear === undefined
                    ? t('story.chapters.current')
                    : undefined
                }
                meta={[
                  t('story.chapters.recordCount', {
                    count: getChapterRecords(chapter).length,
                  }),
                  t('story.chapters.eventCount', {
                    count: getChapterEvents(chapter).length,
                  }),
                ].join(' · ')}
                onPress={() => openChapter(chapter.id)}
              />
            ))}
          </View>
        </View>

        {/* AI self-exploration entry: one tap carries the story into the
            Chat tab — the page itself never renders a chat composer */}
        <View className="mt-8">
          <MosaicSectionHeader
            title={t('story.explore.title')}
            size="md"
            className="mb-3"
          />

          <MosaicAICard
            tone="lav"
            sparkles
            content={t('story.explore.hint')}
            footer={
              <MosaicButton
                variant="secondary"
                size="md"
                className="w-full"
                onPress={() => router.push('/chat')}
              >
                {t('story.explore.cta')}
              </MosaicButton>
            }
          />

          {/* Mock-data notice: chapters and records are a concept preview */}
          <MosaicText
            variant="tiny"
            tone="text-subtle"
            className="mt-3 text-center"
          >
            {t('story.disclaimer')}
          </MosaicText>
        </View>
      </ScrollView>
    </MosaicScreen>
  );
}
