import { View } from 'react-native';

import {
  MosaicChip,
  MosaicPressable,
  MosaicSheet,
  MosaicText,
} from '@/components/mosaic';
import { useI18n } from '@/i18n/useI18n';

export interface ChapterNavEntry {
  id: string;
  /** Two-digit chapter number (`01`) */
  number: string;
  title: string;
  /** Year range line, already localized */
  range: string;
  currentLabel?: string;
}

export interface ChapterNavSheetProps {
  visible: boolean;
  chapters: ChapterNavEntry[];
  /** Id of the chapter the reader is on, highlighted in the list */
  activeChapterId?: string;
  onSelect: (chapterId: string) => void;
  onClose: () => void;
}

/**
 * Quick chapter navigation behind the header's chapters action.
 *
 * Deliberately a sheet rather than a menu: it overlays the page the reader is
 * on without losing their place — picking a chapter closes the sheet and the
 * book turns to that page.
 */
export function ChapterNavSheet({
  visible,
  chapters,
  activeChapterId,
  onSelect,
  onClose,
}: ChapterNavSheetProps) {
  const { t } = useI18n();

  return (
    <MosaicSheet visible={visible} onClose={onClose} title={t('story.book.navTitle')}>
      <View className="border-t border-border">
        {chapters.map((chapter) => {
          const active = chapter.id === activeChapterId;

          return (
            <MosaicPressable
              key={chapter.id}
              onPress={() => onSelect(chapter.id)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={chapter.title}
              className="flex-row items-center gap-3 border-b border-border py-3.5"
            >
              <MosaicText
                variant="caption"
                tone={active ? 'primary' : 'text-subtle'}
                weight="600"
                className="w-6"
              >
                {chapter.number}
              </MosaicText>

              <MosaicText
                variant="body"
                tone={active ? 'primary' : 'text'}
                className="min-w-0 flex-1"
                numberOfLines={1}
              >
                {chapter.title}
              </MosaicText>

              {chapter.currentLabel && (
                <MosaicChip label={chapter.currentLabel} size="sm" />
              )}

              <MosaicText variant="tiny" tone="text-subtle">
                {chapter.range}
              </MosaicText>
            </MosaicPressable>
          );
        })}
      </View>
    </MosaicSheet>
  );
}
