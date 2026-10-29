import { ArrowRight } from 'lucide-react-native';
import { View, type ScrollViewProps } from 'react-native';

import {
  MosaicIcon,
  MosaicPressable,
  MosaicScrollView,
  MosaicText,
} from '@/components/mosaic';
import { useReadingFontSize } from '@/hooks/use-reading-font-size';

export interface BookPrefacePageProps {
  /** Already-localized `PREFACE` eyebrow */
  eyebrow: string;
  /** Already-localized preface heading (序言 / Preface) */
  title: string;
  /** Already-localized preface paragraphs, in reading order */
  paragraphs: string[];
  /** Signature line under the last paragraph */
  sign: string;
  /** Already-localized guide to the table of contents */
  cta: string;
  onContinue: () => void;
  /** Forwarded so the screen can hide its floating header on scroll. */
  onScroll?: ScrollViewProps['onScroll'];
}

/**
 * Page 1 of the book: the preface, between the cover and the contents.
 *
 * A book opens with a short note about what the reader is holding before the
 * table of contents — this is that page. It is pure narrative: the reading
 * font size applies here too, and the only interactive element is the guide
 * that turns to the contents.
 */
export function BookPrefacePage({
  eyebrow,
  title,
  paragraphs,
  sign,
  cta,
  onContinue,
  onScroll,
}: BookPrefacePageProps) {
  const { fontSize, lineHeight } = useReadingFontSize();

  return (
    <MosaicScrollView
      className="flex-1"
      contentContainerClassName="px-page pb-12"
      onScroll={onScroll}
      showsVerticalScrollIndicator={false}
    >
      <View className="mt-3">
        <MosaicText
          variant="tiny"
          tone="text-subtle"
          weight="600"
          style={{ letterSpacing: 2 }}
        >
          {eyebrow}
        </MosaicText>
        <MosaicText
          variant="headline"
          weight="600"
          style={{ fontSize: 36, lineHeight: 44 }}
          className="mt-6"
        >
          {title}
        </MosaicText>

        <View className="mt-16 gap-4">
          {paragraphs.map((paragraph) => (
            <MosaicText key={paragraph} variant="body" style={{ fontSize, lineHeight }}>
              {paragraph}
            </MosaicText>
          ))}
        </View>

        <MosaicText
          variant="caption"
          tone="text-subtle"
          className="mt-8 text-right"
        >
          {sign}
        </MosaicText>
      </View>

      <MosaicPressable
        onPress={onContinue}
        accessibilityRole="button"
        accessibilityLabel={cta}
        className="mt-10 flex-row items-center justify-center gap-1.5 self-center rounded-full px-5 py-3"
      >
        <MosaicText variant="caption" tone="text-muted">
          {cta}
        </MosaicText>
        <MosaicIcon as={ArrowRight} size="sm" tone="text-muted" />
      </MosaicPressable>
    </MosaicScrollView>
  );
}
