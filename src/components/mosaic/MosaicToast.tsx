import { CircleCheck, CircleX, Info, TriangleAlert, type LucideIcon } from 'lucide-react-native';
import { useEffect, useRef } from 'react';
import { View } from 'react-native';
import Animated, { FadeInDown, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { create } from 'zustand';

import { useTheme } from '@/hooks/use-theme';
import { motion } from '@/theme/motion';

import { MosaicIcon, type MosaicIconTone } from './MosaicIcon';
import { MosaicPressable } from './MosaicPressable';
import { MosaicText } from './MosaicText';

/** Toast variants: the icon carries the tone, the pill stays the surface token. */
export type MosaicToastTone = 'default' | 'success' | 'warning' | 'danger';

/** Auto-dismiss delay used when the caller does not pass `duration`. */
export const DEFAULT_TOAST_DURATION = 2500;

export interface MosaicToastOptions {
  /** The copy, one or two lines. Callers pass already-translated text. */
  message: string;
  tone?: MosaicToastTone;
  /**
   * Auto-dismiss delay in ms. `duration: 0` keeps the toast up until
   * `MosaicToast.hide()` — use that for errors the user must acknowledge.
   */
  duration?: number;
  /** Inline action (e.g. "Undo"): pressing it runs `onPress` and hides the toast. */
  action?: { label: string; onPress: () => void };
  /** Defaults to `mosaic-toast`. */
  testID?: string;
}

export type MosaicToastAction = NonNullable<MosaicToastOptions['action']>;

interface ActiveToast extends MosaicToastOptions {
  /** Monotonic id: the host keys its view on it and `hide` guards with it. */
  id: number;
}

interface ToastState {
  /**
   * The toast on screen, or null. One slot by design: `show` replaces
   * whatever is up instead of queueing — a toast is a status line, not a log.
   */
  active: ActiveToast | null;
  show: (options: MosaicToastOptions) => number;
  /** Hides the current toast; pass the id returned by `show` to skip stale hides. */
  hide: (id?: number) => void;
}

let nextId = 0;

/**
 * Module-local zustand store: this queue is the design system's own plumbing,
 * not app state, so it lives beside the component instead of `src/stores/`.
 * Callers never touch it — they go through the {@link MosaicToast} handle.
 */
const useToastStore = create<ToastState>((set, get) => ({
  active: null,
  show: (options) => {
    nextId += 1;
    set({ active: { ...options, id: nextId } });
    return nextId;
  },
  hide: (id) => {
    // An auto-dismiss timer that fires after a newer toast took the slot must
    // not clear that newer toast — only a hide for the visible id (or a
    // blanket `hide()`) applies.
    if (id === undefined || get().active?.id === id) {
      set({ active: null });
    }
  },
}));

const toneIcon: Record<MosaicToastTone, LucideIcon> = {
  default: Info,
  success: CircleCheck,
  warning: TriangleAlert,
  danger: CircleX,
};

const toneIconClassName: Record<MosaicToastTone, MosaicIconTone> = {
  default: 'text-muted',
  success: 'success',
  warning: 'warning',
  danger: 'danger',
};

/**
 * Global toast renderer. Mount it once, above the navigator (the root layout
 * does), then raise toasts from anywhere with {@link MosaicToast.show}.
 *
 * The wrapper stays mounted even while idle: reanimated only plays an
 * `exiting` preset when the animated node itself is removed, so the pill has
 * to be the thing that unmounts — not the whole subtree with it.
 *
 * Known limitation: a toast renders below an RN `Modal` (sheets/dialogs open
 * their own window), so feedback raised while one is open stays behind it.
 */
export function MosaicToastHost() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const active = useToastStore((state) => state.active);
  const hide = useToastStore((state) => state.hide);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // (Re)arm the auto-dismiss timer whenever a toast takes the slot; a sticky
  // toast (`duration <= 0`) simply never arms one.
  useEffect(() => {
    if (!active) {
      return undefined;
    }
    const duration = active.duration ?? DEFAULT_TOAST_DURATION;
    if (duration <= 0) {
      return undefined;
    }
    timerRef.current = setTimeout(() => hide(active.id), duration);

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [active, hide]);

  return (
    <View
      // The host spans the window but never eats touches: only the pill is a
      // child, and box-none lets taps fall through everything else.
      pointerEvents="box-none"
      className="absolute inset-0 items-center px-page"
      // Hang the pill below the status bar (the host is not inset-aware).
      style={{ paddingTop: insets.top + theme.spacing.md }}
    >
      {active && (
        <Animated.View
          key={active.id}
          entering={FadeInDown.duration(motion.duration.base)}
          exiting={FadeOutUp.duration(motion.duration.base)}
          testID={active.testID ?? 'mosaic-toast'}
          className="max-w-content flex-row items-center gap-2 rounded-lg border border-border bg-surface px-4 py-3"
          style={theme.shadows.floating}
        >
          <MosaicIcon
            as={toneIcon[active.tone ?? 'default']}
            size="sm"
            tone={toneIconClassName[active.tone ?? 'default']}
          />

          <MosaicText variant="caption" numberOfLines={2} className="flex-1">
            {active.message}
          </MosaicText>

          {active.action && (
            <MosaicPressable
              accessibilityLabel={active.action.label}
              onPress={() => {
                active.action?.onPress();
                hide(active.id);
              }}
              className="pl-1"
            >
              <MosaicText variant="caption" weight="600" tone="primary">
                {active.action.label}
              </MosaicText>
            </MosaicPressable>
          )}
        </Animated.View>
      )}
    </View>
  );
}

/**
 * Imperative handle — call it from event handlers and data-layer callbacks,
 * where there is no tree to hang a component off:
 *
 * ```ts
 * MosaicToast.show({ message: t('common.saved'), tone: 'success' });
 *
 * const id = MosaicToast.show({ message: 'Uploading…', duration: 0 });
 * MosaicToast.hide(id);
 * ```
 *
 * Requires {@link MosaicToastHost} to be mounted (the root layout does).
 */
export const MosaicToast = {
  show: (options: MosaicToastOptions) => useToastStore.getState().show(options),
  hide: (id?: number) => useToastStore.getState().hide(id),
};
