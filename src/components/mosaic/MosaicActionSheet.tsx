import type { LucideIcon } from 'lucide-react-native';
import { Check } from 'lucide-react-native';
import { forwardRef, Fragment, type ComponentRef, type ReactNode } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { useI18n } from '@/i18n/useI18n';

import { MosaicButton } from './MosaicButton';
import { MosaicSheet } from './MosaicSheet';
import { MosaicText } from './MosaicText';
import { useSheetWindowHeight } from './sheetKeyboard';

/** Primitive identity of an option, echoed back by the selection callbacks. */
export type MosaicActionSheetValue = string | number;

export interface MosaicActionSheetOption {
  /** Identity handed back to `onSelect` / `onValuesChange`. */
  value: MosaicActionSheetValue;
  /** Row label — localised by the caller, never by the sheet. */
  label: string;
  /** Leading lucide icon drawn before the label. */
  icon?: LucideIcon;
  /** Rose label for irreversible rows (delete, sign out, …). */
  destructive?: boolean;
  /** Dimmed row that ignores presses. */
  disabled?: boolean;
}

interface MosaicActionSheetBaseProps {
  visible: boolean;
  /** Backdrop tap / Android back / Cancel — the caller flips `visible`. */
  onClose?: () => void;
  /** The choices, in display order. Keep the list short — it is a sheet, not a menu page. */
  options: MosaicActionSheetOption[];
  /** Header line above the options (rendered by `MosaicSheet`). */
  title?: string;
  /** Muted line under the title. */
  message?: string;
  /**
   * Footer row. Omitted → the default Cancel button (plus a Confirm button
   * in multi mode when `onConfirm` is set); `null` → no footer at all;
   * a node replaces the default entirely.
   */
  footer?: ReactNode;
  /** Test id on the sliding panel. */
  testID?: string;
  className?: string;
}

interface MosaicActionSheetSingleProps {
  /** Pick-one mode (the default). */
  mode?: 'single';
  /** Currently checked option; renders a trailing check mark. */
  value?: MosaicActionSheetValue | null;
  /**
   * Fired when an option is tapped. The sheet dismisses itself right after —
   * the caller still owns `visible` and flips it in `onClose`.
   */
  onSelect?: (value: MosaicActionSheetValue) => void;
}

interface MosaicActionSheetMultiProps {
  /** Toggle-many mode: rows check/uncheck and the sheet stays open. */
  mode: 'multi';
  /** Currently checked options. */
  values?: MosaicActionSheetValue[];
  /** Fired on every toggle with the full next selection. */
  onValuesChange?: (values: MosaicActionSheetValue[]) => void;
  /** When set, a Confirm button joins Cancel in the footer. */
  onConfirm?: () => void;
}

export type MosaicActionSheetProps = MosaicActionSheetBaseProps &
  (MosaicActionSheetSingleProps | MosaicActionSheetMultiProps);

/** Test id of each option row, derived from its value. */
export function actionSheetOptionTestID(value: MosaicActionSheetValue): string {
  return `action-sheet-option-${value}`;
}

/**
 * Bottom action sheet for choosing among a short list of actions. It is the
 * middle step between the other two overlays in the design system:
 *
 * - `MosaicDialog` blocks on a short yes/no confirmation in the centre;
 * - `MosaicSheet` hosts large, scrollable content (forms, pickers, previews);
 * - `MosaicActionSheet` sits at the bottom and answers one tap decision —
 *   `mode="single"` picks an option and closes, `mode="multi"` toggles
 *   several and stays open until Cancel / Confirm.
 *
 * Options are caller-localised strings; the option rows, the selection model
 * and the Cancel / Confirm labels (`common.cancel` / `common.confirm`) live
 * here, while the panel itself — glass chrome, drag handle, backdrop, header,
 * keyboard lift and the wide-window dialog frame — is `MosaicSheet`'s.
 *
 * ```tsx
 * <MosaicActionSheet
 *   visible={open}
 *   title={t('common.more')}
 *   options={[{ value: 'delete', label: t('common.delete'), destructive: true }]}
 *   onSelect={(value) => run(value)}
 *   onClose={() => setOpen(false)}
 * />
 * ```
 */
export const MosaicActionSheet = forwardRef<
  ComponentRef<typeof MosaicSheet>,
  MosaicActionSheetProps
>(function MosaicActionSheet(props, ref) {
  const {
    visible,
    onClose,
    title,
    message,
    footer,
    testID,
    className,
  } = props;
  const { t } = useI18n();
  // The Modal is a full-screen window, but `useWindowDimensions()` reports the
  // area left after the system bars — see `useSheetWindowHeight`. The option
  // list caps itself at half of that so the footer never leaves the screen.
  const height = useSheetWindowHeight();

  // Normalise both modes into one selection model: the rows and callbacks
  // below then read plain locals. `isMulti` is a const alias of the `mode`
  // discriminant, so TypeScript narrows the props union through it.
  const mode = props.mode ?? 'single';
  const isMulti = props.mode === 'multi';
  const selectedValues: MosaicActionSheetValue[] = isMulti
    ? props.values ?? []
    : props.value != null
      ? [props.value]
      : [];
  const onSelect = isMulti ? undefined : props.onSelect;
  const onValuesChange = isMulti ? props.onValuesChange : undefined;
  const onConfirm = isMulti ? props.onConfirm : undefined;
  const { options } = props;

  const handleOptionPress = (option: MosaicActionSheetOption) => {
    if (option.disabled) {
      return;
    }

    if (mode === 'multi') {
      const next = selectedValues.includes(option.value)
        ? selectedValues.filter((value) => value !== option.value)
        : [...selectedValues, option.value];
      onValuesChange?.(next);
      return;
    }

    // A single-mode tap is the decision itself: report it, then dismiss.
    onSelect?.(option.value);
    onClose?.();
  };

  const defaultFooter =
    mode === 'multi' && onConfirm ? (
      <View className="flex-row gap-2.5">
        <MosaicButton
          testID="action-sheet-cancel"
          variant="secondary"
          className="flex-1"
          onPress={onClose}
        >
          {t('common.cancel')}
        </MosaicButton>
        <MosaicButton
          testID="action-sheet-confirm"
          variant="primary"
          className="flex-1"
          onPress={onConfirm}
        >
          {t('common.confirm')}
        </MosaicButton>
      </View>
    ) : (
      <MosaicButton
        testID="action-sheet-cancel"
        variant="secondary"
        className="w-full"
        onPress={onClose}
      >
        {t('common.cancel')}
      </MosaicButton>
    );

  const resolvedFooter = footer === undefined ? defaultFooter : footer;

  const optionRows = options.map((option, index) => {
    const selected = selectedValues.includes(option.value);
    const interactive = !option.disabled;

    const row = (
      <Pressable
        testID={actionSheetOptionTestID(option.value)}
        onPress={() => handleOptionPress(option)}
        disabled={option.disabled}
        accessibilityRole="button"
        accessibilityState={{ disabled: !interactive, selected }}
        className={[
          'min-h-12 flex-row items-center gap-3 px-4 py-3',
          interactive && 'active:opacity-70',
          !interactive && 'opacity-40',
          // The checked row reads as a filled band (sage tint, theme-aware)
          // rather than an outlined box, so the group needs no border. The
          // band keeps its own radius (same `rounded-md` treatment as a
          // selected MosaicListRow) so its ends read as a pill, not a slab.
          selected && !option.disabled && 'rounded-md bg-primary',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {option.icon && (
          <View className="shrink-0">
            <Icon
              as={option.icon}
              size="sm"
              className={option.destructive ? 'text-danger' : 'text-primary'}
            />
          </View>
        )}

        <MosaicText
          variant="body"
          tone={
            option.disabled
              ? 'text-disabled'
              : option.destructive
                ? 'danger'
                : 'text'
          }
          weight="500"
          numberOfLines={1}
          className="flex-1"
        >
          {option.label}
        </MosaicText>

        {/* Sage check stays an icon (icons keep sage500 per the contrast pass). */}
        {selected && (
          <View className="shrink-0">
            <Icon as={Check} size="sm" className="text-primary" />
          </View>
        )}
      </Pressable>
    );

    // Hairline divider between rows inside the rounded option group.
    return (
      <Fragment key={option.value}>
        {index > 0 && <View className="h-px bg-border" />}
        {row}
      </Fragment>
    );
  });

  return (
    <MosaicSheet
      ref={ref}
      visible={visible}
      onClose={onClose}
      title={title}
      // The option list scrolls inside the panel; everything else (header,
      // message, footer) stays pinned, which is what `scrollable` would
      // otherwise wrap around the whole content.
      scrollable={false}
      footer={resolvedFooter}
      testID={testID}
      // The sheet's backdrop keeps this component's test-id contract.
      scrimTestID="action-sheet-backdrop"
      className={className}
    >
      {message && (
        <MosaicText variant="caption" tone="text-muted" className="mb-3">
          {message}
        </MosaicText>
      )}

      {options.length > 0 && (
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          style={{ maxHeight: height * 0.5 }}
        >
          {/* Borderless list: the glass panel behind it is the frame,
              rows are separated by hairlines only. */}
          <View className="overflow-hidden rounded-xl">{optionRows}</View>
        </ScrollView>
      )}
    </MosaicSheet>
  );
});
