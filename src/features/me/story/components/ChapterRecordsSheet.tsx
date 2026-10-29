import { router } from 'expo-router';
import { Fragment } from 'react';
import { View } from 'react-native';

import { MosaicDivider, MosaicSheet, MosaicText } from '@/components/mosaic';
import { RecordEntry } from '@/features/records/components/entry/RecordEntry';
import type { MosaicRecord } from '@/features/records/types';
import { useI18n } from '@/i18n/useI18n';

export interface ChapterRecordsSheetProps {
  /** Chapter records to show; the sheet renders nothing while null/empty */
  records: MosaicRecord[] | null;
  onClose: () => void;
}

/** `yyyy/MM` of a record's instant, in the device's local timezone */
const formatMonth = (date: Date) =>
  `${date.getFullYear()}/${String(date.getMonth() + 1).padStart(2, '0')}`;

/**
 * Provenance sheet behind a chapter's “查看 N 条相关记录” links (doc §5.1).
 *
 * A bottom sheet instead of a pushed page on purpose: the reader keeps their
 * place in the narrative — closing the sheet drops them back at the exact
 * paragraph they were reading. Rows reuse the real `RecordEntry`, and a tap
 * closes the sheet *first* and only then pushes the Moment detail, so the
 * detail page never opens buried behind the modal. Backing out of the detail
 * returns to the chapter with its scroll position intact.
 */
export function ChapterRecordsSheet({
  records,
  onClose,
}: ChapterRecordsSheetProps) {
  const { t } = useI18n();

  if (!records || records.length === 0) {
    return null;
  }

  // The list arrives newest-first; the range reads chronologically
  // (oldest — newest), so start at the tail.
  const newest = records[0];
  const oldest = records[records.length - 1];

  return (
    <MosaicSheet visible onClose={onClose} title={t('story.detail.sheetTitle')}>
      {/* Count + date span: enough context to trust the citation without
          leaving the sheet */}
      <View className="mb-2 flex-row flex-wrap items-center gap-2">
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
          Records tab) with an explicit press handler: close the sheet first,
          then push the Moment detail, so the detail never opens buried
          behind the modal. Hairline separators mirror `RecordsStream`. */}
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
    </MosaicSheet>
  );
}
