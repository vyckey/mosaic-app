import {
  MosaicMediaCard,
  MosaicText,
  type MosaicMediaCardProps,
} from '@/components/mosaic';
import { useI18n } from '@/i18n/useI18n';

import type {
  MosaicMomentRecord,
  MosaicMoodRecord,
  MosaicRecord,
} from '../../types';

export interface RecordCardProps
  extends Omit<MosaicMediaCardProps, 'image' | 'content' | 'meta'> {
  record: MosaicRecord;
}

const pad2 = (value: number) => String(value).padStart(2, '0');

/** Local `yyyy/MM/dd` label shown in the card's metadata line. */
function formatCardDate(date: Date): string {
  return `${date.getFullYear()}/${pad2(date.getMonth() + 1)}/${pad2(date.getDate())}`;
}

/** Keep the record's emoji at the head of its paragraph, when present. */
function withEmoji(
  emoji: string | undefined,
  content: string | undefined,
): string {
  return [emoji, content]
    .filter((part): part is string => Boolean(part))
    .join(' ');
}

/**
 * Compose the generic meta line: local date, then the location's address
 * (falling back to its name when there is no address). Either part may be
 * absent, but the date is always shown.
 */
function formatRecordMeta(record: MosaicRecord): string {
  const location = record.location;
  const place = location?.address ?? location?.name;
  return [formatCardDate(record.time), place].filter(Boolean).join(' · ');
}

/** First uploaded photo; other photos and video entries are ignored. */
function firstPhoto(record: MosaicMomentRecord) {
  return record.media?.find((item) => item.kind === 'image');
}

function MomentCard({
  record,
  cardProps,
}: {
  record: MosaicMomentRecord;
  cardProps: Omit<MosaicMediaCardProps, 'image' | 'content' | 'meta'>;
}) {
  const cover = firstPhoto(record);

  return (
    <MosaicMediaCard
      {...cardProps}
      image={cover ? { uri: cover.url } : undefined}
      content={withEmoji(record.emoji, record.content)}
      meta={formatRecordMeta(record)}
    />
  );
}

function MoodCard({
  record,
  cardProps,
}: {
  record: MosaicMoodRecord;
  cardProps: Omit<MosaicMediaCardProps, 'image' | 'content' | 'meta'>;
}) {
  return (
    <MosaicMediaCard
      {...cardProps}
      content={withEmoji(record.emoji, record.content)}
      meta={formatRecordMeta(record)}
    />
  );
}

/**
 * RecordCard — feature-level presentation of a record using the responsive
 * `MosaicMediaCard`. Type-specific differences live here:
 *
 * - moment: first photo (if any) as the cover, followed by emoji + content;
 * - mood: no media, just the emoji + optional content.
 *
 * All cards share the same `date · address` metadata and a footer that invites
 * the reader to open the record (unless the caller supplies its own footer).
 * Add a new branch and body component (for example writing) when the record
 * union grows.
 */
export function RecordCard({
  record,
  footer,
  ...cardProps
}: RecordCardProps) {
  const { t } = useI18n();
  const defaultFooter = (
    <MosaicText
      variant="caption"
      tone="primary"
      weight="500"
      className="text-center"
    >
      {t('records.viewRecord')}
    </MosaicText>
  );
  const resolvedProps = {
    ...cardProps,
    footer: footer === undefined ? defaultFooter : footer,
  };

  switch (record.type) {
    case 'moment':
      return <MomentCard record={record} cardProps={resolvedProps} />;
    case 'mood':
      return <MoodCard record={record} cardProps={resolvedProps} />;
  }

  // Adding another member to the MosaicRecord union makes this assignment
  // fail compilation until its type-specific card branch above is added.
  const exhaustive: never = record;
  void exhaustive;
  return null;
}
