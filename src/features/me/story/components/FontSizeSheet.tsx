import { MosaicSegmentedControl, MosaicSheet, MosaicText } from '@/components/mosaic';
import { useReadingFontSize } from '@/hooks/use-reading-font-size';
import { useI18n } from '@/i18n/useI18n';
import { useSettingsStore, type FontSizePreference } from '@/stores/use-settings-store';

export interface FontSizeSheetProps {
  visible: boolean;
  onClose: () => void;
}

/**
 * Text-size control behind the header's `Aa` action.
 *
 * Writes the global `appearance.fontSize` preference — the same switch the
 * Appearance settings page owns — so the choice persists and stays in sync
 * with Settings. Only long-form narrative consumes it for now (see
 * `useReadingFontSize`); the preview paragraph is rendered at the resulting
 * metrics so the effect is visible before closing the sheet.
 */
export function FontSizeSheet({ visible, onClose }: FontSizeSheetProps) {
  const { t } = useI18n();
  const preference = useSettingsStore((state) => state.appearance.fontSize);
  const setAppearance = useSettingsStore((state) => state.setAppearance);
  const { fontSize, lineHeight } = useReadingFontSize();

  return (
    <MosaicSheet visible={visible} onClose={onClose} title={t('story.book.fontTitle')}>
      <MosaicSegmentedControl
        accessibilityLabel={t('story.book.fontTitle')}
        value={preference}
        options={[
          { value: 'small', label: t('settings.appearance.fontSmall') },
          { value: 'standard', label: t('settings.appearance.fontStandard') },
          { value: 'large', label: t('settings.appearance.fontLarge') },
        ]}
        onChange={(value) =>
          setAppearance({ fontSize: value as FontSizePreference })
        }
      />

      <MosaicText
        variant="body"
        tone="text-muted"
        className="mt-4"
        style={{ fontSize, lineHeight }}
      >
        {t('story.book.fontPreview')}
      </MosaicText>
    </MosaicSheet>
  );
}
