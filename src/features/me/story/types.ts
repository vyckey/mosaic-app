/**
 * One chapter of the life story: a life stage, not a mechanical time slice.
 *
 * Copy is stored as i18n keys (never raw strings) so the whole feature follows
 * the app-wide "all user-facing text goes through `t()`" rule, matching the
 * portrait module's convention.
 */

/** A narrative paragraph; `recordIds` are the records backing it (doc §5.1) */
export interface StoryParagraphBlock {
  type: 'paragraph';
  /** i18n key of the paragraph text */
  key: string;
  /**
   * Records this paragraph is drawn from. When present the paragraph gets a
   * low-key “查看 N 条相关记录” link opening the provenance sheet; omitted
   * paragraphs render plain (no citation is invented).
   */
  recordIds?: string[];
}

/** An important moment embedded inline in the narrative — a real record (doc §4.1) */
export interface StoryMomentBlock {
  type: 'moment';
  /** Id of a record in the shared feed mock; taps open its Moment detail */
  recordId: string;
}

/**
 * Reading-order block of a chapter: paragraphs with the important moments
 * interleaved between them (doc §4.4 — moments go *inside* the body text,
 * never dumped at the bottom).
 */
export type StoryBlock = StoryParagraphBlock | StoryMomentBlock;

export interface StoryChapter {
  /** Stable id — also the route param of `/me/story/[chapterId]` */
  id: string;
  /** i18n key of the chapter title, e.g. 成长的岁月 */
  titleKey: string;
  /** i18n key of the one-line summary: home card line + detail 导语 */
  summaryKey: string;
  /** First calendar year of the stage; always present */
  startYear: number;
  /** Last calendar year; `undefined` means the stage is still ongoing (至今) */
  endYear?: number;
  /** i18n keys of the stage keywords shown as chips (童年 · 少年) */
  tagKeys: string[];
  /**
   * Optional representative image — only set when the stage has enough
   * material (doc §3.3: chapters are not forced to carry a picture).
   */
  coverUri?: string;
  /** Narrative in reading order: paragraphs with moments interleaved */
  blocks: StoryBlock[];
  /** i18n key of the closing “回看这一章” reflection; omitted on sparse chapters */
  closingKey?: string;
  /** Ids of related life events (人生大事 anchors) */
  eventIds: string[];
  /**
   * Sparse-stage treatment (doc §9.1): short narrative, no speculation, and
   * an invitation to supplement the period with the user's own memory.
   */
  sparse?: boolean;
  /** Display order (1-based); chapters render in this order on the home */
  order: number;
}

/** Root shape of the story: a book cover + the ordered chapters */
export interface LifeStory {
  /** i18n key of the cover title (我的人生故事) */
  titleKey: string;
  /** i18n key of the cover subtitle (一部仍在书写的故事) */
  subtitleKey: string;
  /** Abstract cover image — deliberately not a user photo (doc §2.3) */
  coverUri: string;
  /** When the narrative was last generated — drives the update hint (doc §7.3) */
  lastGeneratedAt: Date;
  /** Chapters in display order */
  chapters: StoryChapter[];
}
