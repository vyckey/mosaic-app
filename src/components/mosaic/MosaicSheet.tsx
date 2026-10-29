import { BlurView } from 'expo-blur';
import { X } from 'lucide-react-native';
import {
  forwardRef,
  useEffect,
  useState,
  type ComponentRef,
  type ReactNode,
} from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  useWindowDimensions,
  View,
} from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import Animated, {
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { Icon } from '@/components/ui/icon';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useWindowClass } from '@/hooks/use-layout';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/i18n/useI18n';
import { motion } from '@/theme/motion';

import { glassRimStyle, MosaicGlass } from './MosaicGlass';
import { MosaicIconButton } from './MosaicIconButton';
import { MosaicText } from './MosaicText';
import {
  sheetAvoiderStyle,
  sheetCenteredStyle,
  useSheetKeyboardOffset,
  useSheetMaxHeight,
  useSheetWindowHeight,
} from './sheetKeyboard';

export interface MosaicSheetProps {
  visible: boolean;
  onClose?: () => void;
  /** Renders a header row (title + close button) when provided */
  title?: string;
  /** Custom node rendered at the end of the header row (replaces the close button) */
  headerRight?: ReactNode;
  /** Footer actions, pinned below the scroll area */
  footer?: ReactNode;
  children: ReactNode;
  /** Drag handle above the header; shown by default */
  showHandle?: boolean;
  /** Scroll when content overflows; on by default */
  scrollable?: boolean;
  /** Test id on the sliding panel */
  testID?: string;
  /** Test id on the backdrop pressable; defaults to `sheet-scrim` */
  scrimTestID?: string;
  className?: string;
}

/**
 * Backdrop behind the panel: blurred glass plus, on Android, a scrim so the
 * sheet keeps contrast (expo-blur is a no-op there without a blur target).
 * A full-window pressable provides tap-to-dismiss.
 *
 * Rendered as `null` while hidden — the Modal stays mounted (see the caller's
 * `mounted` state), so Reanimated still plays `FadeOut` in place.
 */
function SheetScrim({
  visible,
  onClose,
  testID = 'sheet-scrim',
}: {
  visible: boolean;
  onClose?: () => void;
  testID?: string;
}) {
  const { t } = useI18n();

  if (!visible) return null;

  return (
    <Animated.View
      entering={FadeIn.duration(motion.duration.base)}
      exiting={FadeOut.duration(motion.duration.base)}
      className="absolute inset-0"
    >
      <BlurView intensity={20} tint="dark" className="absolute inset-0" />
      {Platform.OS === 'android' && (
        <View className="absolute inset-0 bg-scrim" />
      )}
      <Pressable
        testID={testID}
        onPress={onClose}
        accessibilityLabel={t('common.close')}
        className="absolute inset-0"
      />
    </Animated.View>
  );
}

/**
 * Title row with either a custom `headerRight` node or the default close
 * button. Rendered only when the caller passes a `title`.
 */
function SheetHeader({
  title,
  headerRight,
  onClose,
}: {
  title: string;
  headerRight?: ReactNode;
  onClose?: () => void;
}) {
  const { t } = useI18n();

  return (
    <View className="mb-3 flex-row items-center justify-between">
      <MosaicText variant="title" tone="text" weight="600">
        {title}
      </MosaicText>
      {headerRight
        ? headerRight
        : onClose && (
            <MosaicIconButton
              testID="sheet-close"
              variant="glass"
              size="md"
              onPress={onClose}
              accessibilityLabel={t('common.close')}
            >
              <Icon as={X} size="sm" className="text-text-muted" />
            </MosaicIconButton>
          )}
    </View>
  );
}

/**
 * Bottom sheet matching the prototype `.modal + .sheet`: a panel rising from
 * the bottom of the screen, based on RN Modal with no extra dependencies.
 *
 * Liquid-glass surface: the panel has no solid background — an absolute
 * `MosaicGlass` layer sits behind the content, so the sheet frosts whatever is
 * behind it (MosaicGlass platform tiers: iOS 26 native glass → blur → veil).
 * On Android the modal window has no blur sampling target, so the glass
 * degrades to a translucent veil over the scrim below.
 *
 * Two frames (window class from `useWindowClass`):
 * - **compact** (<600): the bottom sheet above — full-width panel pinned to
 *   the bottom with a drag handle.
 * - **medium/expanded** (≥600): a centered dialog — `min(560, width − 36)`
 *   wide, all corners rounded, `floating` shadow, no handle, height budget
 *   0.85 of the window.
 */
export const MosaicSheet = forwardRef<
  ComponentRef<typeof Modal>,
  MosaicSheetProps
>(function MosaicSheet(
  {
    visible,
    onClose,
    title,
    headerRight,
    footer,
    children,
    showHandle = true,
    scrollable = true,
    testID,
    scrimTestID,
    className,
  },
  ref,
) {
  const theme = useTheme();
  const colorScheme = useColorScheme();
  const { width: windowWidth } = useWindowDimensions();
  // ≥ medium (600pt, `BREAKPOINTS.medium`) the sheet stops being a bottom
  // sheet and becomes a centered dialog — same component, different frame.
  const isWide = useWindowClass() !== 'compact';
  // The Modal is a full-screen window, but `useWindowDimensions()` reports the
  // area left after the system bars — see `useSheetWindowHeight`.
  const windowHeight = useSheetWindowHeight();
  // Cancels the same inset difference in the avoider's lift arithmetic.
  const keyboardOffset = useSheetKeyboardOffset();

  // The avoider lifts the sheet by the keyboard height, so the panel's height
  // budget shrinks by the same amount — otherwise a tall sheet would push its
  // header past the top of the window the moment the keyboard opens. Wide
  // windows get a slightly taller budget (0.85 vs 0.8) since a centered panel
  // has breathing room on both sides.
  const panelMaxHeight = useSheetMaxHeight(
    windowHeight,
    windowHeight * (isWide ? 0.85 : 0.8),
  );
  // Wide-window dialog width: `min(560, window width − 2×18)` — a readable
  // measure that keeps an 18pt gutter on each side of the window.
  const sheetWidth = Math.min(560, windowWidth - 36);

  // The scrim fades while the panel slides separately. RN Modal's own "slide"
  // would drag the scrim along, so the Modal stays mounted until the exit
  // animations have played out. Two extra frames of slack: the timer and the
  // exit animation are scheduled independently (JS thread vs UI thread), so
  // firing exactly at `motion.duration.base` races the animation's last
  // frame — the panel could be unmounted a few pixels before it lands.
  //
  // Re-opening is handled during render (React's "adjusting state when a
  // prop changes" pattern) so `mounted` flips back synchronously; only the
  // delayed close needs a timer, and `setState` runs inside the timeout
  // callback rather than in the effect body.
  const [exited, setExited] = useState(!visible);
  const mounted = visible || !exited;
  useEffect(() => {
    if (visible) {
      setExited(false);
      return;
    }
    const timer = setTimeout(() => setExited(true), motion.duration.base + 32);
    return () => clearTimeout(timer);
  }, [visible]);

  // The panel's position is driven by a shared value, not by a Reanimated
  // layout animation (`SlideInDown`). On Android the Modal is a separate
  // Dialog window that only reaches its full size a frame or two after the
  // first paint; a layout animation snapshots the panel's frame once, at
  // mount, so it would slide toward the bottom of the *still-short* container
  // and the panel would then jump down when the window expands. A value
  // animation is immune: `0` always means "wherever the layout currently
  // puts it", so the endpoint follows the window as it grows.
  const translateY = useSharedValue(windowHeight);
  useEffect(() => {
    translateY.value = visible
      ? withSpring(0, {
          damping: motion.spring.damping,
          stiffness: motion.spring.stiffness,
          mass: motion.spring.mass,
          // Safety net: the spring is already critically damped, but clamping
          // keeps a future parameter tweak from reintroducing a bounce.
          overshootClamping: true,
        })
      : withTiming(windowHeight, { duration: motion.duration.base });
  }, [visible, windowHeight, translateY]);
  const panelStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  return (
    <Modal
      ref={ref}
      visible={mounted}
      transparent
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <GestureHandlerRootView className="flex-1">
        <SheetScrim visible={visible} onClose={onClose} testID={scrimTestID} />

        {/* The avoider sits outside the animated panel: it has to span the
            whole window so the lift measures against the screen bottom
            (see `sheetAvoiderStyle`), and it stays mounted for as long as
            the Modal does so the sheet's enter/exit animations keep a stable
            parent. */}
        <KeyboardAvoidingView
          behavior="padding"
          pointerEvents="box-none"
          keyboardVerticalOffset={keyboardOffset}
          style={isWide ? sheetCenteredStyle : sheetAvoiderStyle}
        >
          {mounted && (
            // One box: layout/animation come from `panelStyle`, the rest from
            // className. The enter/exit play through `panelStyle` rather than
            // layout animations, which would freeze the Dialog's first
            // (short) frame as their endpoint.
            <Animated.View
              testID={testID}
              className={[
                isWide
                  ? 'rounded-xl px-page pb-5 pt-3'
                  : 'w-full rounded-t-xl px-page pb-10 pt-3',
                className,
              ]
                .filter(Boolean)
                .join(' ')}
              style={[
                panelStyle,
                { maxHeight: panelMaxHeight },
                // Width only on the dialog variant; the bottom sheet spans
                // the window via `w-full`.
                isWide && { width: sheetWidth },
              ]}
            >
              {/* Liquid-glass sheet surface: hairline rim + shadow define the edge.
              The tint leans opaque so sheet content does not visually collide with the background */}
              <MosaicGlass
                className={
                  isWide
                    ? 'absolute inset-0 rounded-xl'
                    : 'absolute inset-0 rounded-t-xl'
                }
                style={[
                  glassRimStyle,
                  isWide ? theme.shadows.floating : theme.shadows.overlay,
                ]}
                tintColor={
                  colorScheme === 'dark'
                    ? 'rgba(28,28,30,0.88)'
                    : 'rgba(252,253,248,0.88)'
                }
              />

              {showHandle && !isWide && (
                <View className="mx-auto mb-4 h-[5px] w-11 rounded-full bg-border-strong" />
              )}

              {title && (
                <SheetHeader
                  title={title}
                  headerRight={headerRight}
                  onClose={onClose}
                />
              )}

              {scrollable ? (
                <ScrollView
                  showsVerticalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                >
                  {children}
                </ScrollView>
              ) : (
                children
              )}

              {footer && (
                <View testID="sheet-footer" className="pt-3">{footer}</View>
              )}
            </Animated.View>
          )}
        </KeyboardAvoidingView>
      </GestureHandlerRootView>
    </Modal>
  );
});
