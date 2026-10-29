import { View, type ScrollViewProps } from 'react-native';

import { MosaicButton, MosaicScrollView, MosaicText } from '@/components/mosaic';

export interface BookEndingPageProps {
  /** Already-localized “未完待续” */
  title: string;
  /** Already-localized one-line explanation under the title */
  body: string;
  /** Already-localized CTA labels */
  supplementLabel: string;
  chatLabel: string;
  closeLabel: string;
  onSupplement: () => void;
  onChat: () => void;
  onCloseBook: () => void;
  /** Forwarded so the screen can hide its floating header on scroll. */
  onScroll?: ScrollViewProps['onScroll'];
}

/**
 * Last page of the book: the back cover.
 *
 * The story is explicitly unfinished — this chapter is not written yet and
 * future logs become new pages — so the three exits are all forward-looking:
 * add a memory, talk it through with AI, or close the book.
 */
export function BookEndingPage({
  title,
  body,
  supplementLabel,
  chatLabel,
  closeLabel,
  onSupplement,
  onChat,
  onCloseBook,
  onScroll,
}: BookEndingPageProps) {
  return (
    <MosaicScrollView
      className="flex-1"
      contentContainerClassName="grow items-center justify-center px-page pb-24"
      onScroll={onScroll}
      showsVerticalScrollIndicator={false}
    >
      <MosaicText
        variant="headline"
        weight="600"
        style={{ fontSize: 36, lineHeight: 44 }}
        className="text-center"
      >
        {title}
      </MosaicText>

      <MosaicText
        variant="body"
        tone="text-muted"
        className="mt-4 max-w-[30rem] text-center"
        style={{ lineHeight: 28 }}
      >
        {body}
      </MosaicText>

      <View className="mt-10 w-full max-w-[22rem] gap-3">
        <MosaicButton variant="primary" size="lg" onPress={onSupplement}>
          {supplementLabel}
        </MosaicButton>
        <MosaicButton variant="secondary" size="lg" onPress={onChat}>
          {chatLabel}
        </MosaicButton>
        <MosaicButton variant="ghost" size="lg" onPress={onCloseBook}>
          {closeLabel}
        </MosaicButton>
      </View>
    </MosaicScrollView>
  );
}
