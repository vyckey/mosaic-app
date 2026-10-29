import { View } from 'react-native';

import {
  MosaicAICard,
  MosaicButton,
  MosaicScrollView,
  MosaicText,
} from '@/components/mosaic';

export interface BookEntrancePageProps {
  /** Already-localized book title */
  title: string;
  /** Already-localized cover subtitle */
  subtitle: string;
  /** Already-localized “已记录 N 个生活片段” stat line */
  recordsLabel: string;
  /** Already-localized “N 个章节” stat line */
  chaptersLabel: string;
  /** New-material count since the last generation; `undefined` hides the hint */
  updateCount?: number;
  /** Already-localized update card title */
  updateTitle?: string;
  /** Already-localized update body (already contains the count) */
  updateBody?: string;
  /** Already-localized update CTA */
  updateCta?: string;
  onUpdateDismiss?: () => void;
  /** Already-localized “进入” label on the primary button */
  enterLabel: string;
  /** Turn past this page to the full-bleed cover */
  onEnter: () => void;
}

/**
 * Page 0 of the book: the doorway.
 *
 * Sits in front of the jacket and carries everything that is *about* the book
 * rather than *in* it — the title block, the stats, and the update hint (doc
 * §7.3) — plus the single “进入” action that turns to the cover. Keeping the
 * update card here means the jacket page itself stays a pure image: no card,
 * no button, nothing to distract from the cover filling the screen.
 */
export function BookEntrancePage({
  title,
  subtitle,
  recordsLabel,
  chaptersLabel,
  updateCount,
  updateTitle,
  updateBody,
  updateCta,
  onUpdateDismiss,
  enterLabel,
  onEnter,
}: BookEntrancePageProps) {
  const showUpdate =
    updateCount !== undefined &&
    updateCount > 0 &&
    Boolean(updateTitle) &&
    Boolean(updateBody) &&
    Boolean(updateCta);

  return (
    <MosaicScrollView
      className="flex-1"
      contentContainerClassName="grow justify-end px-page pb-12"
      showsVerticalScrollIndicator={false}
    >
      {/* Title block: what the reader is about to open */}
      <View className="grow justify-center">
        <MosaicText
          variant="headline"
          weight="700"
          style={{ fontSize: 34, lineHeight: 42 }}
        >
          {title}
        </MosaicText>
        <MosaicText
          variant="body"
          tone="text-muted"
          className="mt-2"
          style={{ lineHeight: 24 }}
        >
          {subtitle}
        </MosaicText>
        <View className="mt-4 flex-row flex-wrap gap-x-4 gap-y-1">
          <MosaicText variant="tiny" tone="text-subtle">
            {recordsLabel}
          </MosaicText>
          <MosaicText variant="tiny" tone="text-subtle">
            {chaptersLabel}
          </MosaicText>
        </View>
      </View>

      {/* New material since the last generation (doc §7.3) */}
      {showUpdate && (
        <View className="mb-5">
          <MosaicAICard
            sparkles
            title={updateTitle}
            content={updateBody}
            footer={
              <MosaicButton
                variant="secondary"
                size="md"
                className="w-full"
                onPress={onUpdateDismiss}
              >
                {updateCta}
              </MosaicButton>
            }
          />
        </View>
      )}

      {/* The one action on this page: open the book */}
      <MosaicButton
        variant="primary"
        size="lg"
        className="w-full"
        onPress={onEnter}
        accessibilityLabel={enterLabel}
      >
        {enterLabel}
      </MosaicButton>
    </MosaicScrollView>
  );
}
