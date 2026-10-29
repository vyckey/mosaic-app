import { findLifeEvent } from '@/features/me/life-events/mock';
import type { LifeEvent } from '@/features/me/life-events/types';
import { mockMosaicRecords } from '@/features/records/mock';
import type { MosaicRecord } from '@/features/records/types';

import type { LifeStory, StoryChapter, StoryParagraphBlock } from './types';

/**
 * Prototype life story. Every string is an i18n key; every cited record is an
 * id that also exists in the shared records feed mock (the same contract the
 * portrait module uses), so the provenance sheet and the Moment detail page
 * behind it always show the same content.
 */
export const mockLifeStory: LifeStory = {
  titleKey: 'story.cover.title',
  subtitleKey: 'story.cover.subtitle',
  // Abstract nature stand-in on purpose: the cover must not compete with the
  // profile avatar, Moment photos or the year-in-review (doc §2.3)
  coverUri:
    'https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?w=800&q=80',
  // The story was generated a few days ago; feed records newer than this
  // drive the “new material” update hint on the home (doc §7.3)
  lastGeneratedAt: new Date('2026-11-10T00:00:00Z'),
  chapters: [
    {
      id: 'childhood',
      titleKey: 'story.chaptersCopy.childhood.title',
      summaryKey: 'story.chaptersCopy.childhood.summary',
      startYear: 1998,
      endYear: 2014,
      tagKeys: [
        'story.chaptersCopy.childhood.tags.childhood',
        'story.chaptersCopy.childhood.tags.teenage',
      ],
      // Sparse stage (doc §9.1): one short paragraph, one traceable record,
      // no closing reflection and no cover — nothing is invented to fill it
      blocks: [
        // Convention: a paragraph only cites records that are NOT already
        // embedded as a moment below it — the moment is the visible evidence,
        // a link to the same record one line down would be redundant. Era
        // chapters with a single record therefore show the moment inline and
        // no per-paragraph link; the chapter-level link still covers them.
        {
          type: 'paragraph',
          key: 'story.chaptersCopy.childhood.p1',
        },
        { type: 'moment', recordId: 'record-story-childhood' },
      ],
      eventIds: ['life-event-birth'],
      sparse: true,
      order: 1,
    },
    {
      id: 'departure',
      titleKey: 'story.chaptersCopy.departure.title',
      summaryKey: 'story.chaptersCopy.departure.summary',
      startYear: 2015,
      endYear: 2020,
      tagKeys: [
        'story.chaptersCopy.departure.tags.study',
        'story.chaptersCopy.departure.tags.explore',
      ],
      coverUri:
        'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=600&q=80',
      blocks: [
        {
          type: 'paragraph',
          key: 'story.chaptersCopy.departure.p1',
        },
        { type: 'moment', recordId: 'record-story-school' },
        {
          type: 'paragraph',
          key: 'story.chaptersCopy.departure.p2',
        },
        { type: 'moment', recordId: 'record-story-grad' },
        { type: 'paragraph', key: 'story.chaptersCopy.departure.p3' },
      ],
      closingKey: 'story.chaptersCopy.departure.closing',
      eventIds: [
        'life-event-university',
        'life-event-graduation',
        'life-event-first-job',
      ],
      order: 2,
    },
    {
      id: 'direction',
      titleKey: 'story.chaptersCopy.direction.title',
      summaryKey: 'story.chaptersCopy.direction.summary',
      startYear: 2021,
      endYear: 2024,
      tagKeys: [
        'story.chaptersCopy.direction.tags.growth',
        'story.chaptersCopy.direction.tags.change',
      ],
      coverUri:
        'https://images.unsplash.com/photo-1497366216548-37526070297c?w=600&q=80',
      blocks: [
        {
          type: 'paragraph',
          key: 'story.chaptersCopy.direction.p1',
        },
        { type: 'moment', recordId: 'record-story-move' },
        {
          type: 'paragraph',
          key: 'story.chaptersCopy.direction.p2',
        },
        { type: 'moment', recordId: 'record-story-career' },
        { type: 'paragraph', key: 'story.chaptersCopy.direction.p3' },
      ],
      closingKey: 'story.chaptersCopy.direction.closing',
      eventIds: [
        'life-event-gap-year',
        'life-event-move-shanghai',
        'life-event-new-family',
        'life-event-new-career',
      ],
      order: 3,
    },
    {
      id: 'present',
      titleKey: 'story.chaptersCopy.present.title',
      summaryKey: 'story.chaptersCopy.present.summary',
      startYear: 2025,
      // Ongoing stage: the end year stays undefined → renders as “至今”
      tagKeys: [
        'story.chaptersCopy.present.tags.now',
        'story.chaptersCopy.present.tags.future',
      ],
      coverUri:
        'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=600&q=80',
      blocks: [
        {
          type: 'paragraph',
          key: 'story.chaptersCopy.present.p1',
          recordIds: ['record-1', 'record-4'],
        },
        { type: 'moment', recordId: 'record-7' },
        {
          type: 'paragraph',
          key: 'story.chaptersCopy.present.p2',
          // `record-growth-2` stays out: it is embedded as the moment below
          recordIds: ['record-think-1', 'record-plan-2'],
        },
        { type: 'moment', recordId: 'record-growth-2' },
        // Life-event anchors (half marathon, film photography) with no feed
        // record behind them → no citation link is rendered
        { type: 'paragraph', key: 'story.chaptersCopy.present.p3' },
      ],
      closingKey: 'story.chaptersCopy.present.closing',
      eventIds: ['life-event-half-marathon', 'life-event-film-photography'],
      order: 4,
    },
  ],
};

/** Route id → chapter; `undefined` for a stale or unknown `/me/story/[id]`. */
export function findStoryChapter(chapterId: string): StoryChapter | undefined {
  return mockLifeStory.chapters.find((chapter) => chapter.id === chapterId);
}

/** Id → record of the shared feed mock; `undefined` for a stale citation */
export function findStoryRecord(recordId: string): MosaicRecord | undefined {
  return mockMosaicRecords.find((record) => record.id === recordId);
}

/**
 * Evidence records of a chapter, in citation order.
 *
 * Resolved against the shared feed mock on purpose (same rule as the
 * portrait): the story never keeps a second copy of record text, so a
 * paragraph link, the sheet behind it and the Moment detail can never drift
 * apart. Ids without a matching record are silently dropped, duplicates from
 * paragraphs and embedded moments are collapsed, and the surviving rows are
 * ordered newest-first so the sheet reads like a timeline.
 */
export function getChapterRecords(chapter: StoryChapter): MosaicRecord[] {
  const ids = chapter.blocks.flatMap((block) =>
    block.type === 'paragraph' ? (block.recordIds ?? []) : [block.recordId],
  );

  return [...new Set(ids)]
    .map((recordId) =>
      mockMosaicRecords.find((record) => record.id === recordId),
    )
    .filter((record): record is MosaicRecord => record !== undefined)
    .sort((a, b) => b.time.getTime() - a.time.getTime());
}

/**
 * Records backing a single narrative paragraph — the set behind its
 * “查看 N 条相关记录” link. Same resolution rules as `getChapterRecords`.
 */
export function getParagraphRecords(block: StoryParagraphBlock): MosaicRecord[] {
  return (block.recordIds ?? [])
    .map((recordId) =>
      mockMosaicRecords.find((record) => record.id === recordId),
    )
    .filter((record): record is MosaicRecord => record !== undefined)
    .sort((a, b) => b.time.getTime() - a.time.getTime());
}

/** Life-event anchors of a chapter, in the chapter's declared order */
export function getChapterEvents(chapter: StoryChapter): LifeEvent[] {
  return chapter.eventIds
    .map((eventId) => findLifeEvent(eventId))
    .filter((event): event is LifeEvent => event !== undefined);
}

/**
 * Feed records recorded after the story was last generated — the “new
 * material” count behind the update hint on the story home (doc §7.3).
 */
export function getStoryNewRecordCount(): number {
  const generatedAt = mockLifeStory.lastGeneratedAt.getTime();
  return mockMosaicRecords.filter(
    (record) => record.time.getTime() > generatedAt,
  ).length;
}
