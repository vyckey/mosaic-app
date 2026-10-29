import { useWindowDimensions } from 'react-native';
import type { ViewStyle } from 'react-native';
import { useKeyboardState } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * Host style for the keyboard avoider of a bottom sheet.
 *
 * The avoider measures its lift as
 * `view bottom − (window height − keyboard height)`, where "view bottom" comes
 * from its own layout *relative to the parent*. A wrapper that is only as tall
 * as the panel therefore reports the panel height instead of the screen
 * bottom, and a short sheet computes a lift of 0 — the classic "keyboard covers
 * the input" bug. Spanning the window (`flex: 1`) and bottom-aligning the sheet
 * (`justify-content: flex-end`) keeps the arithmetic correct.
 *
 * Pair it with `pointerEvents="box-none"`: the host is full-screen, so without
 * that it would swallow the backdrop's tap-to-dismiss.
 */
export const sheetAvoiderStyle: ViewStyle = {
  flex: 1,
  justifyContent: 'flex-end',
};

/**
 * Host style for the avoider when the sheet renders as a centered dialog
 * (window class ≥ medium, see `MosaicSheet`): the panel floats in the middle
 * of the window instead of hugging the bottom, and is horizontally centered
 * because its width is capped rather than `w-full`.
 *
 * The keyboard lift still lands correctly: the padding the avoider adds
 * shrinks the content box from the bottom, and `useSheetMaxHeight` caps the
 * panel at `windowHeight − keyboardHeight` — a panel centered in that box has
 * its bottom edge exactly on the keyboard's top edge.
 */
export const sheetCenteredStyle: ViewStyle = {
  flex: 1,
  justifyContent: 'center',
  alignItems: 'center',
};

/**
 * Height of the sheet's window, in dp.
 *
 * `useWindowDimensions()` reports the *usable* area: when edge-to-edge is off —
 * which is the case here, `DeviceInfo.isEdgeToEdge` resolves to `false` — React
 * Native subtracts the status-bar and navigation-bar insets from the window
 * bounds. The sheet, however, lives in its own full-screen Modal
 * (`statusBarTranslucent`, `fitsSystemWindows` left untouched), so it really
 * does get the whole screen: measured on a 1080×2400 @420dpi device the Modal
 * content is 914.29dp tall while `useWindowDimensions()` says 866.29dp.
 *
 * Every budget derived from this number (the panel's `maxHeight`, the avoider's
 * lift) would otherwise be short by `insets.top + insets.bottom` — 48dp here.
 * Adding the insets back restores the true window height without waiting for a
 * layout pass, so the value is already correct on the sheet's first frame and
 * cannot change mid-animation.
 */
export function useSheetWindowHeight(): number {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  return height + insets.top + insets.bottom;
}

/**
 * `keyboardVerticalOffset` for the sheet's `KeyboardAvoidingView`.
 *
 * The avoider computes its lift as
 * `viewBottom − (windowHeight − keyboardHeight − offset)`. `viewBottom` is the
 * real full-window bottom, but `windowHeight` inside the library is the
 * inset-subtracted one (see {@link useSheetWindowHeight}), so with the default
 * offset of 0 the sheet is lifted by an extra `insets.top + insets.bottom` and
 * a strip of scrim is left between the panel and the keyboard. Cancelling
 * exactly that difference makes the lift equal the keyboard height.
 */
export function useSheetKeyboardOffset(): number {
  const insets = useSafeAreaInsets();

  return -(insets.top + insets.bottom);
}

/**
 * Height budget for a sheet panel: the caller's cap (a fraction of the window,
 * e.g. `windowHeight * 0.8`) shrunk by the open keyboard, so a sheet that has
 * been lifted still fits between the top of the window and the keyboard.
 *
 * @param windowHeight Height of the sheet's window — pass
 *   {@link useSheetWindowHeight}, not `useWindowDimensions()`.
 * @param cap Height the panel wants while the keyboard is closed.
 */
export function useSheetMaxHeight(windowHeight: number, cap: number): number {
  // Only trust the reported height while the keyboard is actually visible.
  // Showing a Modal force-syncs window insets
  // (`ModalAttachedWatcher` → `syncKeyboardPosition`), and Android's
  // `onApplyWindowInsets` can push a transient non-zero height before the
  // keyboard is really there — that would shrink `cap` for a frame and make the
  // panel's top edge jump.
  const keyboardHeight = useKeyboardState((state) =>
    state.isVisible ? state.height : 0,
  );

  return Math.min(cap, windowHeight - Math.max(keyboardHeight, 0));
}
