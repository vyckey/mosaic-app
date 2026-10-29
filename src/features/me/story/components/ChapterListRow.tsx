import { ChevronRight } from 'lucide-react-native';
import { View } from 'react-native';

import {
  MosaicChip,
  MosaicIcon,
  MosaicPressable,
  MosaicText,
} from '@/components/mosaic';

export interface ChapterListRowProps {
  /** Chapter label line, already localized (“CHAPTER 01”) */
  label: string;
  title: string;
  summary: string;
  /** Year range line, already localized (`1998 — 2014` / `2025 — 至今`) */
  range: string;
  /** Stage keywords as chips (童年 · 少年) */
  tags: string[];
  /** Localized “正在经历” accent chip; shown only for the ongoing chapter */
  currentLabel?: string;
  /** Evidence counts line, already localized */
  meta: string;
  onPress: () => void;
}

/**
 * One chapter row of the story home's book-like table of contents.
 *
 * Reads top-down as: chapter label + year range → title → summary → keyword
 * chips + evidence counts, with a chevron marking it as a page you can open.
 * The currently-living chapter carries an extra accent chip (“正在经历”) so
 * the reader always knows where the story currently is.
 */
export function ChapterListRow({
  label,
  title,
  summary,
  range,
  tags,
  currentLabel,
  meta,
  onPress,
}: ChapterListRowProps) {
  return (
    <MosaicPressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      className="flex-row items-start gap-2 border-b border-border py-4"
    >
      <View className="min-w-0 flex-1">
        {/* Chapter label + year range: the TOC's structural line */}
        <View className="flex-row flex-wrap items-center gap-2">
          <MosaicText variant="tiny" tone="text-subtle" weight="600">
            {label}
          </MosaicText>
          <MosaicText variant="tiny" tone="text-subtle">
            {range}
          </MosaicText>
        </View>

        <MosaicText
          variant="title"
          weight="600"
          className="mt-1.5"
          style={{ lineHeight: 26 }}
        >
          {title}
        </MosaicText>

        <MosaicText
          variant="caption"
          tone="text-muted"
          className="mt-1"
          style={{ lineHeight: 20 }}
        >
          {summary}
        </MosaicText>

        <View className="mt-2.5 flex-row flex-wrap items-center gap-2">
          {/* The chapter you're living through right now gets an accent chip
              so the table of contents always shows where the story is */}
          {currentLabel && <MosaicChip label={currentLabel} size="sm" />}
          {tags.map((tag) => (
            <MosaicChip key={tag} label={tag} size="sm" />
          ))}
        </View>

        <MosaicText variant="tiny" tone="text-subtle" className="mt-2">
          {meta}
        </MosaicText>
      </View>

      <MosaicIcon as={ChevronRight} size="sm" tone="text-muted" className="mt-4" />
    </MosaicPressable>
  );
}
