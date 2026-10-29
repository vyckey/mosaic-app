import { View, type ScrollViewProps } from 'react-native';

import {
  MosaicAICard,
  MosaicButton,
  MosaicScrollView,
} from '@/components/mosaic';

export interface BookEntrancePageProps {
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
  /** Forwarded so the screen can hide its floating header on scroll. */
  onScroll?: ScrollViewProps['onScroll'];
}

/**
 * Page 0 of the book: the doorway.
 *
 * Deliberately sparse — the book's title block lives on the cover (that is
 * what a jacket shows), so this page carries only what is *about* the book
 * rather than *in* it: the update hint (doc §7.3) and the single “进入”
 * action that turns to the cover. Keeping the update card here also keeps
 * the jacket page a pure image: no card, no button, nothing to distract
 * from the cover filling the screen.
 */
export function BookEntrancePage({
  updateCount,
  updateTitle,
  updateBody,
  updateCta,
  onUpdateDismiss,
  enterLabel,
  onEnter,
  onScroll,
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
      contentContainerClassName="grow items-center justify-center px-page pb-16"
      onScroll={onScroll}
      showsVerticalScrollIndicator={false}
    >
      {/* Everything on this page reads as one unit: the update, then the door */}
      <View className="w-full max-w-[26rem] gap-5">
        {showUpdate && (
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
      </View>
    </MosaicScrollView>
  );
}
