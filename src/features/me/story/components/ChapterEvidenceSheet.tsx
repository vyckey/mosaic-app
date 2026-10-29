import { router } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { Fragment } from 'react';
import { View } from 'react-native';

import {
  MosaicDivider,
  MosaicIcon,
  MosaicPressable,
  MosaicSheet,
  MosaicText,
} from '@/components/mosaic';
import { RecordEntry } from '@/features/records/components/entry/RecordEntry';
import type { MosaicRecord } from '@/features/records/types';
import type { LifeEvent } from '@/features/me/life-events/types';
import { useI18n } from '@/i18n/useI18n';

export interface ChapterEvidence {
  /** Chapter records, newest-first */
  records: MosaicRecord[];
  /** Life-event anchors of the chapter, in the chapter's declared order */
  events: LifeEvent[];
}

export interface ChapterEvidenceSheetProps {
  /** Evidence to show; the sheet renders nothing while null/empty */
  evidence: ChapterEvidence | null;
  /** Sheet heading; defaults to the chapter-level “本章依据” label */
  title?: string;
  onClose: () => void;
}

/** `yyyy/MM` of a record's instant, in the device's local timezone */
const formatMonth = (date: Date) =>
  `${date.getFullYear()}/${String(date.getMonth() + 1).padStart(2, '0')}`;

/**
 * Bottom sheet behind a chapter's “本章依据 x 条记录 x 件人生大事” line (doc §5.1).
 *
 * A bottom sheet instead of a pushed page on purpose: the reader keeps their
 * place in the narrative — closing the sheet drops them back at the exact
 * paragraph they were reading. Two sections, records first: the records reuse
 * the real `RecordEntry` (same look as the Records tab), and a tap closes the
 * sheet *first* and only then pushes the Moment detail, so the detail never
 * opens buried behind the modal. Life events push their own detail the same
 * way.
 */
export function ChapterEvidenceSheet({
  evidence,
  title,
  onClose,
}: ChapterEvidenceSheetProps) {
  const { t } = useI18n();

  if (!evidence || (evidence.records.length === 0 && evidence.events.length === 0)) {
    return null;
  }

  const { records, events } = evidence;

  // The list arrives newest-first; the range reads chronologically
  // (oldest — newest), so start at the tail.
  const newest = records[0];
  const oldest = records[records.length - 1];

  return (
    <MosaicSheet
      visible
      onClose={onClose}
      title={title ?? t('story.book.evidenceTitle')}
    >
      {/* Records: count + date span give enough context to trust the citation
          without leaving the sheet */}
      {records.length > 0 && (
        <View>
          <View className="mb-2 flex-row flex-wrap items-center gap-2">
            <MosaicText variant="caption" weight="600">
              {t('story.detail.sheetTitle')}
            </MosaicText>
            <MosaicText variant="caption" tone="text-muted">
              {t('story.detail.sheetCount', { count: records.length })}
            </MosaicText>
            <MosaicText variant="caption" tone="text-subtle">
              {t('story.detail.sheetRange', {
                start: formatMonth(oldest.time),
                end: formatMonth(newest.time),
              })}
            </MosaicText>
          </View>

          {/* Rows render through the shared `RecordEntry` (same look as the
              Records tab) with an explicit press handler: close the sheet
              first, then push the Moment detail. Hairline separators mirror
              `RecordsStream`. */}
          {records.map((record, index) => (
            <Fragment key={record.id}>
              {index > 0 && (
                <View className="py-5">
                  <MosaicDivider />
                </View>
              )}
              <RecordEntry
                record={record}
                onPress={() => {
                  onClose();
                  if (record.type === 'moment') {
                    router.push({
                      pathname: '/records/moment/[recordId]',
                      params: { recordId: record.id },
                    });
                  }
                }}
              />
            </Fragment>
          ))}
        </View>
      )}

      {/* Life-event anchors: same close-then-push contract as the records */}
      {events.length > 0 && (
        <View className={records.length > 0 ? 'mt-6' : undefined}>
          <MosaicText variant="caption" weight="600" className="mb-1">
            {t('story.detail.events')}
          </MosaicText>

          <View className="border-t border-border">
            {events.map((event) => (
              <MosaicPressable
                key={event.id}
                onPress={() => {
                  onClose();
                  router.push({
                    pathname: '/me/life-events/[id]',
                    params: { id: event.id },
                  });
                }}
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
    </MosaicSheet>
  );
}
