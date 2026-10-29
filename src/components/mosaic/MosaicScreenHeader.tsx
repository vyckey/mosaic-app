import { ChevronLeft, type LucideIcon } from 'lucide-react-native';
import {
  Fragment,
  forwardRef,
  useEffect,
  type ComponentRef,
  type Key,
  type ReactNode,
} from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/ui/icon';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/i18n/useI18n';

import { MosaicButton, type MosaicButtonProps } from './MosaicButton';
import {
  MosaicIcon,
  type MosaicIconSize,
  type MosaicIconTone,
} from './MosaicIcon';
import {
  MosaicIconButton,
  type MosaicIconButtonProps,
} from './MosaicIconButton';
import { useSetScreenHeaderHeight } from './MosaicScreen';
import { MosaicText } from './MosaicText';

/** Props for a text action button in the header. */
export type MosaicScreenHeaderButtonAction = MosaicButtonProps & {
  type: 'button';
  /** Optional list key; defaults to the action's position. */
  key?: Key;
};

/** Props for an icon action button in the header. */
export interface MosaicScreenHeaderIconAction
  extends Omit<MosaicIconButtonProps, 'children'> {
  type: 'icon';
  /** Optional list key; defaults to the action's position. */
  key?: Key;
  /** Icon rendered inside the button. */
  icon: LucideIcon;
  /** Defaults to `glass` to match the header back button. */
  variant?: MosaicIconButtonProps['variant'];
  /** Defaults to `md`. */
  iconSize?: MosaicIconSize;
  /** Defaults to `text`. */
  iconTone?: MosaicIconTone;
}

/** Custom React node rendered in the actions row. */
export interface MosaicScreenHeaderNodeAction {
  type: 'node';
  /** Optional list key; defaults to the action's position. */
  key?: Key;
  /** Element rendered in the actions row. */
  content: ReactNode;
}

/**
 * A header action discriminated by `type`:
 * - `'button'`: props for a text `MosaicButton` (defaults to `md` / `surface`)
 * - `'icon'`: props for a `MosaicIconButton` plus `icon` (defaults to `md` / `glass`)
 * - `'node'`: a custom React node in `content`
 */
export type MosaicScreenHeaderAction =
  | MosaicScreenHeaderButtonAction
  | MosaicScreenHeaderIconAction
  | MosaicScreenHeaderNodeAction;

export interface MosaicScreenHeaderProps {
  /** Optional page title; omit for headers that are just buttons */
  title?: string;
  /** Optional small line under the title */
  subtitle?: string;
  /**
   * Custom leading element (logo, avatar, filter control, ...). Takes over the
   * first slot when provided; otherwise `onBack` renders the default back button.
   */
  leading?: ReactNode;
  /**
   * Convenience for the default first slot: renders the glass back button.
   * Ignored when `leading` is set.
   */
  onBack?: () => void;
  /**
   * Actions pinned to the far right, rendered left-to-right. Entries can be a
   * custom node or button props, discriminated by `type`: `'icon'` renders a
   * `MosaicIconButton` (defaults to `md` / `glass`), `'button'` renders a
   * `MosaicButton` (defaults to `md` / `surface`), and `'node'` renders its
   * `content`. The header owns spacing and drops falsy entries, so conditional
   * actions can be written inline (`cond && { type: 'button', ... }`); entries
   * are keyed automatically, with `key` available for explicit ordering
   * stability.
   */
  actions?: (MosaicScreenHeaderAction | false | null | undefined)[];
  className?: string;
}

function renderHeaderAction(
  action: MosaicScreenHeaderAction | false | null | undefined,
  index: number,
): ReactNode {
  if (!action) {
    return null;
  }

  if (action.type === 'node') {
    return <Fragment key={action.key ?? index}>{action.content}</Fragment>;
  }

  if (action.type === 'icon') {
    const {
      key: actionKey,
      icon,
      iconSize = 'md',
      iconTone = 'text',
      type: _type,
      ...buttonProps
    } = action;

    return (
      <MosaicIconButton
        key={actionKey ?? index}
        {...buttonProps}
        size={buttonProps.size ?? 'md'}
        variant={buttonProps.variant ?? 'glass'}
      >
        <MosaicIcon as={icon} size={iconSize} tone={iconTone} />
      </MosaicIconButton>
    );
  }

  const { key: actionKey, type: _type, ...buttonProps } = action;

  return (
    <MosaicButton
      key={actionKey ?? index}
      {...buttonProps}
      size={buttonProps.size ?? 'md'}
      variant={buttonProps.variant ?? 'glass'}
    />
  );
}

/**
 * Top bar for secondary screens: [leading] title/subtitle ... actions.
 * Self-contained floating chrome: the bar is absolutely positioned over the
 * page canvas and reports its measured height to `MosaicScreen`, so scrolling
 * content can start below it and then pass underneath. It carries the top
 * safe-area inset and standard bar gutter, and paints a semi-transparent band
 * tinted with the page background behind its controls, so the default back
 * button and header actions can use the glass variant.
 *
 * Layout note: the bar is an overlay and sizes to its content (min-h-11 +
 * inset). Do NOT pass `flex-1` here — it would stretch the bar vertically
 * instead of the overlay's content-sized role.
 */
export const MosaicScreenHeader = forwardRef<
  ComponentRef<typeof View>,
  MosaicScreenHeaderProps
>(function MosaicScreenHeader(
  { title, subtitle, leading, onBack, actions, className },
  ref,
) {
  const { t } = useI18n();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const setHeaderHeight = useSetScreenHeaderHeight();

  // Clear the measured height when the bar unmounts so the page falls back to
  // the default header inset instead of keeping a stale value.
  useEffect(() => {
    return () => setHeaderHeight?.(null);
  }, [setHeaderHeight]);

  return (
    <View
      ref={ref}
      onLayout={(event) =>
        setHeaderHeight?.(event.nativeEvent.layout.height)
      }
      className={[
        'absolute top-0 right-0 left-0 z-10 min-h-11 flex-row items-center gap-2.5 px-2 pb-1',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      // Top safe area, exactly — offsets were flattened to +0 across screens.
      // Dynamic value, so it lives in the style prop.
      // Alpha is appended to the background token directly: `<theme color>/xx`
      // compiles to color-mix, which NativeWind cannot evaluate on RN.
      style={{
        paddingTop: insets.top,
        backgroundColor: `${theme.colors.background}CC`,
      }}
    >
      {/* First slot: a custom `leading` node wins (logo, avatar, custom
          button); otherwise `onBack` renders the default glass back button. */}
      {leading
        ? leading
        : onBack && (
            <MosaicIconButton
              variant="glass"
              size="md"
              onPress={onBack}
              accessibilityLabel={t('common.back')}
            >
              <Icon as={ChevronLeft} size="md" className="text-text" />
            </MosaicIconButton>
          )}

      {/* Flex spacer: keeps actions pinned right even without a title.
          Both lines are single-line with tail ellipsis so an overlong title
          truncates instead of wrapping and shoving the actions off-screen. */}
      <View className="flex-1">
        {title && (
          <MosaicText variant="title" numberOfLines={1}>
            {title}
          </MosaicText>
        )}
        {subtitle && (
          <MosaicText
            variant="caption"
            tone="text-muted"
            numberOfLines={1}
            className="mt-0.5"
          >
            {subtitle}
          </MosaicText>
        )}
      </View>

      {actions && (
        <View className="flex-row items-center gap-2">
          {/* Falsy entries (conditional actions) are dropped before render;
              each rendered action gets a stable list key. */}
          {actions.filter(Boolean).map(renderHeaderAction)}
        </View>
      )}
    </View>
  );
});
