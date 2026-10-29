import { router } from 'expo-router';
import { ArrowDown, ArrowRight, ChevronDown } from 'lucide-react-native';
import { useCallback, useState, type RefObject } from 'react';
import {
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
  type ScrollViewProps,
  type ScrollViewInstance,
} from 'react-native';

import {
  MosaicAICard,
  MosaicCard,
  MosaicIcon,
  MosaicImage,
  MosaicPressable,
  MosaicScrollView,
  MosaicText,
  useScreenHeaderHeight,
} from '@/components/mosaic';
import { RecordCard } from '@/features/records/components/cards/RecordCard';
import { useReadingFontSize } from '@/hooks/use-reading-font-size';
import { useI18n } from '@/i18n/useI18n';
import { typography } from '@/theme';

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
  /** Sequence number of the next chapter; omitted when the ending follows */
  nextChapterNumber?: number;
  /** Turn to the next page of the book */
  onNext: () => void;
  /**
   * The parent owns the ref so it can rewind this chapter's scroll when the
   * reader jumps here from the contents page or the chapter nav sheet.
   */
  scrollRef?: RefObject<ScrollViewInstance | null>;
  /** Forwarded so the screen can hide its floating header on scroll. */
  onScroll?: ScrollViewProps['onScroll'];
}

/** Big serif stage number on the chapter's opening page (doc §3.3) */
const STAGE_NUMBER_SIZE = 88;
const STAGE_NUMBER_LINE_HEIGHT = STAGE_NUMBER_SIZE + 8;

/**
 * Space below the title leaf reserved for a peek at the narrative:
 * MosaicScrollView's 8pt header spacing plus 24pt of the summary.
 */
const LEAF_HEIGHT_RESERVE = 32;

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
  nextChapterNumber,
  onNext,
  scrollRef,
  onScroll,
}: ChapterPageProps) {
  const { t } = useI18n();
  const { height: windowHeight } = useWindowDimensions();
  const headerHeight = useScreenHeaderHeight();
  const { fontSize, lineHeight } = useReadingFontSize();
  const [sheet, setSheet] = useState<{
    evidence: ChapterEvidence;
    title?: string;
  } | null>(null);
  const [viewportHeight, setViewportHeight] = useState(windowHeight);

  const number = String(chapter.order).padStart(2, '0');
  const nextChapterLabel =
    nextChapterNumber === undefined
      ? undefined
      : t('story.book.nextChapterLabel', {
          number: String(nextChapterNumber).padStart(2, '0'),
        });
  const range = `${chapter.startYear} — ${
    chapter.endYear ?? t('story.chapters.ongoing')
  }`;
  const records = getChapterRecords(chapter);
  const events = getChapterEvents(chapter);
  const evidenceLabel = t('story.book.evidence', {
    records: records.length,
    events: events.length,
  });

  // The title leaf fills the visible viewport minus the floating header, with
  // a sliver of the narrative left visible so the page reads as scrollable.
  // Measuring the scroller keeps this correct in split view too.
  const leafHeight = Math.max(
    viewportHeight - headerHeight - LEAF_HEIGHT_RESERVE,
    0,
  );

  const handleViewportLayout = useCallback((event: LayoutChangeEvent) => {
    setViewportHeight(event.nativeEvent.layout.height);
  }, []);

  const openRecords = useCallback(
    (evidence: ChapterEvidence, title?: string) =>
      setSheet({ evidence, title }),
    [],
  );

  const openParagraphRecords = useCallback(
    (evidence: ChapterEvidence) =>
      openRecords(evidence, t('story.detail.sheetTitle')),
    [openRecords, t],
  );

  const closeEvidenceSheet = useCallback(() => setSheet(null), []);

  // The destination is part of the label: the visible chapter number and
  // title would otherwise be suppressed by the button's accessible name.
  const nextPageAccessibilityLabel = [
    t('story.book.nextChapter'),
    nextChapterLabel,
    nextTitle,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <>
      <MosaicScrollView
        ref={scrollRef}
        testID="chapter-scroll"
        className="flex-1"
        contentContainerClassName="px-page pb-16"
        onLayout={handleViewportLayout}
        onScroll={onScroll}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Title leaf ─────────────────────────────────────────── */}
        <View
          testID="chapter-title-leaf"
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
                lineHeight: STAGE_NUMBER_LINE_HEIGHT,
              }}
              className="mt-1"
            >
              {number}
            </MosaicText>

            <MosaicText
              variant="headline"
              weight="600"
              style={{
                fontSize: typography.headline.fontSize,
                lineHeight: typography.headline.lineHeight,
              }}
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
                  <MosaicText key={key} variant="caption">
                    {t(key)}
                  </MosaicText>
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
              radius={0}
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
                onOpenRecords={openParagraphRecords}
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
            accessibilityLabel={evidenceLabel}
            className="mt-8 flex-row items-center justify-between gap-3 px-4 py-3.5"
          >
            <MosaicText
              variant="caption"
              tone="primary"
              className="min-w-0 flex-1"
              style={{ lineHeight: typography.caption.lineHeight }}
            >
              {evidenceLabel}
            </MosaicText>
            <MosaicIcon as={ChevronDown} size="sm" tone="primary" />
          </MosaicPressable>
        )}

        {/* ── Turn the page ──────────────────────────────────────── */}
        <MosaicCard
          tone="clay"
          onPress={onNext}
          accessibilityLabel={nextPageAccessibilityLabel}
          className="mt-6"
        >
          <View className="flex-row items-center justify-between gap-3">
            <View className="min-w-0 flex-1 gap-2">
              {nextChapterLabel ? (
                <MosaicText
                  variant="tiny"
                  tone="text-muted"
                  weight="400"
                  style={{ letterSpacing: 2 }}
                >
                  {nextChapterLabel}
                </MosaicText>
              ) : null}
              <MosaicText
                variant="body"
                weight="400"
                numberOfLines={1}
              >
                {nextTitle}
              </MosaicText>
            </View>
            <MosaicIcon as={ArrowRight} size="sm" tone="primary" />
          </View>
        </MosaicCard>
      </MosaicScrollView>

      {/* Provenance sheet: reading position survives every hop in and out */}
      <ChapterEvidenceSheet
        evidence={sheet?.evidence ?? null}
        title={sheet?.title}
        onClose={closeEvidenceSheet}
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

/** One embedded important moment: the shared record card, tappable to its detail */
function MomentBlock({ recordId }: { recordId: string }) {
  const record = findStoryRecord(recordId);
  if (!record) {
    // Dropped ids render nothing — a citation to a missing record is worse
    // than an absent one (same rule as the evidence lists)
    return null;
  }

  return (
    <View className="my-4">
      <RecordCard
        record={record}
        radius="none"
        testID={`book-moment-${record.id}`}
        onPress={
          record.type === 'moment'
            ? () =>
                router.push({
                  pathname: '/records/moment/[recordId]',
                  params: { recordId: record.id },
                })
            : undefined
        }
      />
    </View>
  );
}
