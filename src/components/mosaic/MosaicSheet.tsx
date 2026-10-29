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
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  useWindowDimensions,
  View,
} from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, {
  FadeIn,
  FadeOut,
  SlideInDown,
  SlideOutDown,
} from 'react-native-reanimated';

import { Icon } from '@/components/ui/icon';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/i18n/useI18n';
import { motion } from '@/theme/motion';

import { glassRimStyle, MosaicGlass } from './MosaicGlass';
import { MosaicIconButton } from './MosaicIconButton';
import { MosaicText } from './MosaicText';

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
  className?: string;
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
    className,
  },
  ref,
) {
  const theme = useTheme();
  const colorScheme = useColorScheme();
  const { t } = useI18n();
  const windowHeight = useWindowDimensions().height;

  // The scrim fades while the panel slides separately. RN Modal's own "slide"
  // wound drag the scrim along, so the Modal stays mounted until the exit
  // anitions have played out.
  const [mounted, setMounted] = useState(visible);
  useEffect(() => {
    if (visible) {
      setMounted(true);
      return;
    }
    const timer = setTimeout(() => setMounted(false), motion.duration.base);
    return () => clearTimeout(timer);
  }, [visible]);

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
        <View className="flex-1 justify-end">
          {visible && (
            <Animated.View
              entering={FadeIn.duration(motion.duration.base)}
              exiting={FadeOut.duration(motion.duration.base)}
              className="absolute inset-0"
            >
              <BlurView
                intensity={20}
                tint="dark"
                className="absolute inset-0"
              />
              {/* expo-blur is a no-op on Android without a blur target; add a scrim so the glass panel keeps contrast */}
              {Platform.OS === 'android' && (
                <View className="absolute inset-0 bg-scrim" />
              )}
              <Pressable
                onPress={onClose}
                accessibilityLabel={t('common.close')}
                className="absolute inset-0"
              />
            </Animated.View>
          )}

          {visible && (
            <Animated.View
              entering={SlideInDown.springify()
                .damping(motion.spring.dampling)
                .stiffness(motion.spring.stiffness)}
              exiting={SlideOutDown.duration(motion.duration.base)}
            >
              <KeyboardAvoidingView behavior="padding" className="w-full">
                <View
                  className={[
                    'w-full rounded-t-xl px-page pb-10 pt-3',
                    className,
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  style={{ maxHeight: windowHeight * 0.8 }}
                >
                  {/* Liquid-glass sheet surface: hairline rim + floating shadow define the edge.
                  The tint leans opaque so sheet content does not visually collide with the background */}
                  <MosaicGlass
                    className="absolute inset-0 rounded-t-xl"
                    style={[glassRimStyle, theme.shadows.overlay]}
                    tintColor={
                      colorScheme === 'dark'
                        ? 'rgba(28,28,30,0.88)'
                        : 'rgba(252,253,248,0.88)'
                    }
                  />

                  {showHandle && (
                    <View className="mx-auto mb-4 h-[5px] w-11 rounded-full bg-border-strong" />
                  )}

                  {title && (
                    <View className="mb-3 flex-row items-center justify-between">
                      <MosaicText variant="title" tone="text" weight="600">
                        {title}
                      </MosaicText>
                      {headerRight
                        ? headerRight
                        : onClose && (
                            <MosaicIconButton
                              variant="glass"
                              size="md"
                              onPress={onClose}
                              accessibilityLabel={t('common.close')}
                            >
                              <Icon
                                as={X}
                                size="sm"
                                className="text-text-muted"
                              />
                            </MosaicIconButton>
                          )}
                    </View>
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

                  {footer && <View className="pt-3">{footer}</View>}
                </View>
              </KeyboardAvoidingView>
            </Animated.View>
          )}
        </View>
      </GestureHandlerRootView>
    </Modal>
  );
});
