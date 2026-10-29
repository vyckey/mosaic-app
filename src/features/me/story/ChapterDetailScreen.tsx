import { router } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import {
  MosaicAICard,
  MosaicButton,
  MosaicCard,
  MosaicChip,
  MosaicIcon,
  MosaicPressable,
  MosaicScreen,
  MosaicScreenHeader,
  MosaicSectionHeader,
  MosaicText,
} from '@/components/mosaic';
import { RecordEntry } from '@/features/records/components/entry/RecordEntry';
import type { MosaicRecord } from '@/features/records/types';
import { useI18n } from '@/i18n/useI18n';

import { ChapterRecordsSheet } from './components/ChapterRecordsSheet';
import {
  findStoryChapter,
  findStoryRecord,
  getChapterEvents,
  getChapterRecords,
  getParagraphRecords,
} from './mock';
import type { StoryParagraphBlock } from './types';

export interface ChapterDetailScreenProps {
  /** Route param: the chapter id (`/me/story/[chapterId]`) */
  chapterId: string;
}

/** Long-form narrative line height (doc §4.4 ≈ 16–18px / 1.7–1.9) */
const NARRATIVE_LINE_HEIGHT = 28;

/**
 * One paragraph of the narrative with its optional provenance link.
 *
 * The link is deliberately low-key — a muted underlined caption under the
 * paragraph, not a button — so citations never interrupt the reading flow.
 * Tapping it opens the records in the bottom sheet instead of navigating
 * away, keeping the reader's place in the chapter (doc §5.1).
 */
function NarrativeParagraph({
  block,
  onOpenRecords,
}: {
  block: StoryParagraphBlock;
  onOpenRecords: (records: MosaicRecord[]) => void;
}) {
  const { t } = useI18n();
  const records = getParagraphRecords(block);

  return (
    <View className="mt-4">
      <MosaicText variant="body" style={{ lineHeight: NARRATIVE_LINE_HEIGHT }}>
        {t(block.key)}
      </MosaicText>

      {records.length > 0 && (
        <MosaicPressable
          onPress={() => onOpenRecords(records)}
          accessibilityRole="button"
          accessibilityLabel={t('story.detail.viewRecords', {
            count: records.length,
          })}
          className="mt-1.5 self-start"
        >
          <MosaicText
            variant="tiny"
            tone="text-muted"
            style={{ textDecorationLine: 'underline' }}
          >
            {t('story.detail.viewRecords', { count: records.length })}
          </MosaicText>
        </MosaicPressable>
      )}
    </View>
  );
}

/**
 * Chapter detail — layered reading of one life stage (doc §4).
 *
 * Order: header + chapter meta → 导语 → narrative paragraphs with the
 * important moments (real records) interleaved between them → life-event
 * anchors → the AI's closing reflection → explore entry. Provenance links
 * open the related records in a bottom sheet so the reading position is
 * never lost; the sheet's rows push the real Moment detail behind it.
 *
 * Sparse chapters (doc §9.1) render their short honest narrative plus an
 * invitation to supplement the period — nothing is invented to fill gaps.
 */
export function ChapterDetailScreen({ chapterId }: ChapterDetailScreenProps) {
  const { t } = useI18n();
  const chapter = findStoryChapter(chapterId);
  const [sheetRecords, setSheetRecords] = useState<MosaicRecord[] | null>(null);

  if (!chapter) {
    return (
      <MosaicScreen>
        <MosaicScreenHeader
          title={t('story.title')}
          onBack={() => router.back()}
        />
        <View className="flex-1 items-center justify-center px-page">
          <MosaicText variant="body" tone="text-muted">
            {t('story.detail.notFound')}
          </MosaicText>
        </View>
      </MosaicScreen>
    );
  }

  const records = getChapterRecords(chapter);
  const events = getChapterEvents(chapter);
  const range = `${chapter.startYear} — ${
    chapter.endYear ?? t('story.chapters.ongoing')
  }`;

  return (
    <MosaicScreen>
      <MosaicScreenHeader
        title={t(chapter.titleKey)}
        onBack={() => router.back()}
      />

      <ScrollView
        className="flex-1"
        contentContainerClassName="px-page pb-40 pt-2"
        showsVerticalScrollIndicator={false}
      >
        {/* Chapter meta: structural label + year range + stage keywords */}
        <View className="mt-3">
          <View className="flex-row flex-wrap items-center gap-2">
            <MosaicText variant="tiny" tone="text-subtle" weight="600">
              {t('story.chapters.label', {
                number: String(chapter.order).padStart(2, '0'),
              })}
            </MosaicText>
            <MosaicText variant="tiny" tone="text-subtle">
              {range}
            </MosaicText>
          </View>

          <View className="mt-3 flex-row flex-wrap gap-2">
            {chapter.tagKeys.map((key) => (
              <MosaicChip key={key} label={t(key)} size="md" />
            ))}
          </View>
        </View>

        {/* 导语: the chapter's one-line opening */}
        <MosaicText
          variant="body"
          tone="text-muted"
          className="mt-5"
          style={{ lineHeight: 26 }}
        >
          {t(chapter.summaryKey)}
        </MosaicText>

        {/* Narrative: paragraphs in reading order with the important moments
            (real records) embedded between them — never dumped at the end */}
        <View className="mt-3">
          {chapter.blocks.map((block, index) =>
            block.type === 'paragraph' ? (
              <NarrativeParagraph
                key={`${block.key}-${index}`}
                block={block}
                onOpenRecords={setSheetRecords}
              />
            ) : (
              <MomentBlock
                key={`${block.recordId}-${index}`}
                recordId={block.recordId}
              />
            ),
          )}
        </View>

        {/* Whole-chapter provenance: one low-key link to every record the
            chapter draws on */}
        {records.length > 0 && (
          <MosaicPressable
            onPress={() => setSheetRecords(records)}
            accessibilityRole="button"
            accessibilityLabel={t('story.detail.allRecords')}
            className="mt-5 self-start"
          >
            <MosaicText
              variant="caption"
              tone="text-muted"
              style={{ textDecorationLine: 'underline' }}
            >
              {t('story.detail.allRecords')}
            </MosaicText>
          </MosaicPressable>
        )}

        {/* Life-event anchors of the stage */}
        {events.length > 0 && (
          <View className="mt-8">
            <MosaicSectionHeader
              title={t('story.detail.events')}
              size="md"
              className="mb-1"
            />

            <View className="border-t border-border">
              {events.map((event) => (
                <MosaicPressable
                  key={event.id}
                  onPress={() =>
                    router.push({
                      pathname: '/me/life-events/[id]',
                      params: { id: event.id },
                    })
                  }
                  accessibilityRole="button"
                  accessibilityLabel={event.title}
                  className="flex-row items-center gap-3 border-b border-border py-3"
                >
                  <MosaicText
                    variant="caption"
                    tone="text-subtle"
                    weight="600"
                    className="w-10"
                  >
                    {event.date.year}
                  </MosaicText>
                  <MosaicText variant="body" className="min-w-0 flex-1">
                    {event.title}
                  </MosaicText>
                  <MosaicIcon as={ChevronRight} size="sm" tone="text-muted" />
                </MosaicPressable>
              ))}
            </View>
          </View>
        )}

        {/* Sparse-stage invitation (doc §9.1): an honest gap + a way to
            fill it from memory; the composer is the MVP stand-in for the
            not-yet-built chapter editing flow (page ④) */}
        {chapter.sparse && (
          <View className="mt-8">
            <MosaicCard tone="soft">
              <MosaicText variant="title" weight="600">
                {t('story.detail.sparseTitle')}
              </MosaicText>
              <MosaicText
                variant="body"
                tone="text-muted"
                className="mt-2"
                style={{ lineHeight: 26 }}
              >
                {t('story.detail.sparseBody')}
              </MosaicText>
              <MosaicButton
                variant="secondary"
                size="md"
                className="mt-4 w-full"
                onPress={() => router.push('/create')}
              >
                {t('story.detail.sparseCta')}
              </MosaicButton>
            </MosaicCard>
          </View>
        )}

        {/* AI closing reflection — the layer after the narrative */}
        {chapter.closingKey && (
          <View className="mt-8">
            <MosaicAICard
              sparkles
              title={t('story.detail.closing')}
              content={t(chapter.closingKey)}
            />
          </View>
        )}

        {/* Explore entry: the chapter travels into the Chat tab as context */}
        <View className="mt-8">
          <MosaicAICard
            tone="lav"
            sparkles
            title={t('story.explore.title')}
            content={t('story.explore.chapterHint')}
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
        </View>
      </ScrollView>

      {/* Provenance sheet: reading position survives every hop in and out */}
      <ChapterRecordsSheet
        records={sheetRecords}
        onClose={() => setSheetRecords(null)}
      />
    </MosaicScreen>
  );
}

/** One embedded important moment: the real feed row, tappable to its detail */
function MomentBlock({ recordId }: { recordId: string }) {
  const record = findStoryRecord(recordId);
  if (!record) {
    // Dropped ids render nothing — a citation to a missing record is worse
    // than an absent one (same rule as the evidence lists)
    return null;
  }

  return (
    <View className="my-4">
      <RecordEntry record={record} />
    </View>
  );
}
