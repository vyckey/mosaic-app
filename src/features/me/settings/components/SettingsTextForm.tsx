import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import {
  MosaicButton,
  MosaicInput,
  MosaicText,
  MosaicTextArea,
} from '@/components/mosaic';
import { useHaptic } from '@/hooks/use-haptic';
import { useI18n } from '@/i18n/useI18n';

import { SettingsPageShell } from './SettingsPageShell';

export interface SettingsTextFormProps {
  title: string;
  /** Small helper line above the field (limits, cooldowns, …) */
  note?: string;
  initialValue: string;
  placeholder?: string;
  /** Render a multi-line field instead of a single-line input */
  multiline?: boolean;
  /** Allow saving an empty string (e.g. clearing a bio) */
  allowEmpty?: boolean;
  maxLength?: number;
  /** Called with the trimmed draft; the form closes itself after saving. */
  onSave: (value: string) => void;
}

/**
 * Single-task text editor used by the settings tertiary pages.
 *
 * Sheets can host inputs now (`react-native-keyboard-controller` lifts them on
 * Android — see `components/mosaic/sheetKeyboard.ts`), but a dedicated screen
 * is still the calmer home for a focused, single-field task.
 */
export function SettingsTextForm({
  title,
  note,
  initialValue,
  placeholder,
  multiline = false,
  allowEmpty = false,
  maxLength = 60,
  onSave,
}: SettingsTextFormProps) {
  const { t } = useI18n();
  const [draft, setDraft] = useState(initialValue);
  // Committing the edit gets the heavier thud.
  const haptic = useHaptic();

  const canSave = allowEmpty || draft.trim().length > 0;

  const handleSave = () => {
    if (!canSave) {
      return;
    }
    haptic('medium');
    onSave(draft.trim());
    router.back();
  };

  return (
    <SettingsPageShell title={title}>
      <View className="gap-3">
        {note && (
          <MosaicText variant="caption" tone="text-muted" className="px-1">
            {note}
          </MosaicText>
        )}

        {multiline ? (
          <View className="rounded-lg border border-border bg-surface p-card">
            <MosaicTextArea
              value={draft}
              onChangeText={setDraft}
              placeholder={placeholder}
              maxLength={maxLength}
              minHeight={140}
              maxHeight={220}
              autoFocus
            />
          </View>
        ) : (
          <MosaicInput
            value={draft}
            onChangeText={setDraft}
            placeholder={placeholder}
            maxLength={maxLength}
            autoFocus
          />
        )}
      </View>

      <MosaicButton size="lg" onPress={handleSave} disabled={!canSave}>
        {t('common.save')}
      </MosaicButton>
    </SettingsPageShell>
  );
}
