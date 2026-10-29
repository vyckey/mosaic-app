import { ArrowDown, ArrowRight, ChevronDown } from 'lucide-react-native';
import { useState, type RefObject } from 'react';
import {
  View,
  useWindowDimensions,
  type ScrollViewInstance,
} from 'react-native';

import {
  MosaicAICard,
  MosaicCard,
  MosaicChip,
  MosaicIcon,
  MosaicImage,
  MosaicPressable,
  MosaicScrollView,
  MosaicText,
  useScreenHeaderHeight,
} from '@/components/mosaic';
import { RecordEntry } from '@/features/records/components/entry/RecordEntry';
import { useReadingFontSize } from '@/hooks/use-reading-font-size';
import { useI18n } from '@/i18n/useI18n';

import {
  findStoryRecord,
  getChapterEvents,
  getChapterRecords,
  getParagraphRecords,
} from '../mock';
import type { StoryChapter, StoryParagraphBlock } from '../types';
import {
  ChapterEvidenceSheet,
  type ChapterEvidence,
} from './ChapterEvidenceSheet';

export interface ChapterPageProps {
  chapter: StoryChapter;
  /** Title of whatever page follows this one (next chapter, or the ending) */
  nextTitle: string;
  /** Turn to the next page of the book */
  onNext: () => void;
  /**
   * The parent owns the ref so it can rewind this chapter's scroll when the
   * reader jumps here from the contents page or the chapter nav sheet.
   */
  scrollRef?: RefObject<ScrollViewInstance | null>;
}

/** Big serif stage number on the chapter's opening page (doc §3.3) */
const STAGE_NUMBER_SIZE = 88;

/**
 * One page of the book = one chapter (doc §4).
 *
 * The page opens on a full-screen title leaf — `CHAPTER 01`, the stage
 * number, the title, the year range and the stage keywords — with a
 * “scroll down” cue pinned to its foot. Scrolling reveals the narrative:
 * the chapter summary, an optional representative image, then the blocks in
 * reading order (paragraphs with the important moments interleaved, never
 * dumped at the bottom). It closes with the evidence line — tap it to open
 * the records/life-events sheet — and the turn-to-next-chapter guide.
 */
export function ChapterPage({
  chapter,
  nextTitle,
  onNext,
  scrollRef,
}: ChapterPageProps) {
  const { t } = useI18n();
  const { height: windowHeight } = useWindowDimensions();
  const headerHeight = useScreenHeaderHeight();
  const { fontSize, lineHeight } = useReadingFontSize();
  const [sheet, setSheet] = useState<{
    evidence: ChapterEvidence;
    title?: string;
  } | null>(null);

  const number = String(chapter.order).padStart(2, '0');
  const range = `${chapter.startYear} — ${
    chapter.endYear ?? t('story.chapters.ongoing')
  }`;
  const records = getChapterRecords(chapter);
  const events = getChapterEvents(chapter);

  // The title leaf fills the first screenful minus the floating header, with
  // a sliver of the narrative left visible so the page reads as scrollable.
  const leafHeight = windowHeight - headerHeight - 32;

  const openRecords = (evidence: ChapterEvidence, title?: string) =>
    setSheet({ evidence, title });

  return (
    <>
      <MosaicScrollView
        ref={scrollRef}
        className="flex-1"
        contentContainerClassName="px-page pb-16"
        showsVerticalScrollIndicator={false}
      >
        {/* ── Title leaf ─────────────────────────────────────────── */}
        <View
          style={{ minHeight: leafHeight }}
          className="justify-between pb-6 pt-2"
        >
          <View>
            <MosaicText
              variant="tiny"
              tone="text-subtle"
              weight="600"
              style={{ letterSpacing: 2 }}
            >
              {t('story.chapters.label', { number })}
            </MosaicText>

            <MosaicText
              variant="headline"
              tone="text-subtle"
              weight="700"
              style={{
                fontSize: STAGE_NUMBER_SIZE,
                lineHeight: STAGE_NUMBER_SIZE + 8,
              }}
              className="mt-1"
            >
              {number}
            </MosaicText>

            <MosaicText
              variant="headline"
              weight="600"
              style={{ fontSize: 36, lineHeight: 44 }}
              className="mt-4"
            >
              {t(chapter.titleKey)}
            </MosaicText>

            <MosaicText variant="caption" tone="text-muted" className="mt-6">
              {range}
            </MosaicText>

            {chapter.tagKeys.length > 0 && (
              <View className="mt-6 flex-row flex-wrap gap-2">
                {chapter.tagKeys.map((key) => (
                  <MosaicText variant="caption" >{t(key)}</MosaicText>
                  // <MosaicChip key={key} label={t(key)} size="md" />
                ))}
              </View>
            )}
          </View>

          {/* Reading cue pinned to the foot of the leaf */}
          <View className="items-center gap-1.5">
            <MosaicIcon as={ArrowDown} size="sm" tone="text-muted" />
            <MosaicText variant="tiny" tone="text-subtle">
              {t('story.book.scrollHint')}
            </MosaicText>
          </View>
        </View>

        {/* ── Narrative ──────────────────────────────────────────── */}
        <MosaicText
          variant="body"
          tone="text-muted"
          style={{ fontSize, lineHeight: Math.round(lineHeight * 0.95) }}
        >
          {t(chapter.summaryKey)}
        </MosaicText>

        {/* Representative image: only chapters with enough material carry
            one (doc §3.3 — never forced) */}
        {chapter.coverUri && (
          <View className="mt-5">
            <MosaicImage
              source={{ uri: chapter.coverUri }}
              width="100%"
              aspectRatio={16 / 9}
              radius="lg"
            />
          </View>
        )}

        <View className="mt-2">
          {chapter.blocks.map((block, index) =>
            block.type === 'paragraph' ? (
              <NarrativeParagraph
                key={`${block.key}-${index}`}
                block={block}
                fontSize={fontSize}
                lineHeight={lineHeight}
                onOpenRecords={(evidence) =>
                  openRecords(evidence, t('story.detail.sheetTitle'))
                }
              />
            ) : (
              <MomentBlock
                key={`${block.recordId}-${index}`}
                recordId={block.recordId}
              />
            ),
          )}
        </View>

        {/* Sparse-stage invitation (doc §9.1): an honest gap + a way to
            fill it from memory */}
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
                style={{ fontSize, lineHeight }}
              >
                {t('story.detail.sparseBody')}
              </MosaicText>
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
          />
        </View>

        {/* ── Evidence line ──────────────────────────────────────── */}
        {(records.length > 0 || events.length > 0) && (
          <MosaicPressable
            onPress={() =>
              openRecords({ records, events }, t('story.book.evidenceTitle'))
            }
            accessibilityRole="button"
            accessibilityLabel={t('story.book.evidence', {
              records: records.length,
              events: events.length,
            })}
            className="mt-8 flex-row items-center justify-between gap-3 rounded-xl border border-border px-4 py-3.5"
          >
            <MosaicText
              variant="caption"
              tone="text-muted"
              className="min-w-0 flex-1"
              style={{ lineHeight: 20 }}
            >
              {t('story.book.evidence', {
                records: records.length,
                events: events.length,
              })}
            </MosaicText>
            <MosaicIcon as={ChevronDown} size="sm" tone="text-muted" />
          </MosaicPressable>
        )}

        {/* ── Turn the page ──────────────────────────────────────── */}
        <MosaicPressable
          onPress={onNext}
          accessibilityRole="button"
          accessibilityLabel={t('story.book.nextChapter')}
          className="mt-6 items-center gap-2 py-4"
        >
          <MosaicText variant="tiny" tone="text-subtle">
            {t('story.book.nextChapter')}
          </MosaicText>
          <View className="flex-row items-center gap-1.5">
            <MosaicText
              variant="title"
              weight="600"
              numberOfLines={1}
              className="max-w-[80%]"
            >
              {nextTitle}
            </MosaicText>
            <MosaicIcon as={ArrowRight} size="sm" tone="primary" />
          </View>
        </MosaicPressable>
      </MosaicScrollView>

      {/* Provenance sheet: reading position survives every hop in and out */}
      <ChapterEvidenceSheet
        evidence={sheet?.evidence ?? null}
        title={sheet?.title}
        onClose={() => setSheet(null)}
      />
    </>
  );
}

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
  fontSize,
  lineHeight,
  onOpenRecords,
}: {
  block: StoryParagraphBlock;
  fontSize: number;
  lineHeight: number;
  onOpenRecords: (evidence: ChapterEvidence) => void;
}) {
  const { t } = useI18n();
  const records = getParagraphRecords(block);

  return (
    <View className="mt-3">
      <MosaicText variant="body" style={{ fontSize, lineHeight }}>
        {t(block.key)}
      </MosaicText>

      {records.length > 0 && (
        <MosaicPressable
          onPress={() => onOpenRecords({ records, events: [] })}
          accessibilityRole="button"
          accessibilityLabel={t('story.detail.viewRecords', {
            count: records.length,
          })}
          className="mt-1.5 self-start"
        >
          <MosaicText
            variant="caption"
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
