import { useState } from 'react';
import { Switch, View } from 'react-native';

import {
  MosaicActionSheet,
  MosaicListRow,
  MosaicText,
} from '@/components/mosaic';
import { useHaptic } from '@/hooks/use-haptic';
import { useTheme } from '@/hooks/use-theme';

export interface SettingsSwitchRowProps {
  title: string;
  subtitle?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
  accessibilityLabel?: string;
}

/** A list row whose only control is the trailing switch. */
export function SettingsSwitchRow({
  title,
  subtitle,
  value,
  onValueChange,
  disabled = false,
  accessibilityLabel,
}: SettingsSwitchRowProps) {
  const theme = useTheme();
  // Flipping a switch is a pick — the selection tick confirms the change.
  const haptic = useHaptic();

  return (
    <MosaicListRow
      title={title}
      subtitle={subtitle}
      disabled={disabled}
      chevron={false}
      accessibilityLabel={accessibilityLabel}
      trailing={
        <Switch
          value={value}
          onValueChange={(next) => {
            haptic('selection');
            onValueChange(next);
          }}
          disabled={disabled}
          trackColor={{
            false: theme.colors.borderStrong,
            true: theme.colors.primary,
          }}
          thumbColor={theme.colors.surface}
          ios_backgroundColor={theme.colors.borderStrong}
        />
      }
    />
  );
}

export interface SettingsChoiceOption<T extends string> {
  value: T;
  label: string;
}

export interface SettingsChoiceRowProps<T extends string> {
  title: string;
  subtitle?: string;
  value?: string;
  placeholder?: string;
  options: SettingsChoiceOption<T>[];
  onChange: (value: T) => void;
  /** Sheet title; defaults to the row title */
  sheetTitle?: string;
  disabled?: boolean;
}

/**
 * Single-choice row: shows the current label on the right and opens a bottom
 * action sheet. One tap picks the option, applies it and closes the sheet —
 * the same one-tap decision `MosaicActionSheet` is built for, so there is no
 * staged value and no Save step.
 */
export function SettingsChoiceRow<T extends string>({
  title,
  subtitle,
  value,
  placeholder,
  options,
  onChange,
  sheetTitle,
  disabled = false,
}: SettingsChoiceRowProps<T>) {
  const [visible, setVisible] = useState(false);
  // Opening the sheet is a pick; the row itself carries the feedback.
  const haptic = useHaptic();

  // The row renders the localised label, so map it back to the option value
  // that the sheet needs for its trailing check mark.
  const selectedValue =
    options.find((option) => option.label === value)?.value ?? null;

  return (
    <>
      <MosaicListRow
        title={title}
        subtitle={subtitle}
        value={value}
        placeholder={placeholder}
        disabled={disabled}
        onPress={
          disabled
            ? undefined
            : () => {
                haptic('selection');
                setVisible(true);
              }
        }
      />

      <MosaicActionSheet
        visible={visible}
        title={sheetTitle ?? title}
        options={options.map((option) => ({
          value: option.value,
          label: option.label,
        }))}
        value={selectedValue}
        onSelect={(selected) => onChange(selected as T)}
        onClose={() => setVisible(false)}
      />
    </>
  );
}

/** A compact read-only value block used inside detail pages. */
export function SettingsValue({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row items-center justify-between gap-4">
      <MosaicText variant="body" tone="text-muted">
        {label}
      </MosaicText>
      <MosaicText variant="body" className="shrink-0 text-right">
        {value}
      </MosaicText>
    </View>
  );
}
