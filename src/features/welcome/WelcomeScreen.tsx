import { router } from 'expo-router';
import { ArrowRight } from 'lucide-react-native';
import { View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import {
  MosaicIcon,
  MosaicIconButton,
  MosaicLogo,
  MosaicScreen,
  MosaicText,
  MosaicWordmark,
} from '@/components/mosaic';
import { useHaptic } from '@/hooks/use-haptic';
import { useI18n } from '@/i18n/useI18n';
import { motion } from '@/theme/motion';

/**
 * Launch welcome page, mounted at `/` by `src/app/index.tsx`: the brand
 * wordmark with a single right-pointing arrow that hands the user to the home
 * tab.
 *
 * It sits outside the `(tabs)` group on purpose — inside the group the
 * floating glass tab capsule would overlay the page, and the home trigger
 * would report no focus while this route is active.
 */
export function WelcomeScreen() {
  const { t } = useI18n();
  // Entering the app is a commit, so it gets the heavier thud (see CreateButton).
  const haptic = useHaptic();

  const handleEnter = () => {
    haptic('medium');
    // `replace`, not `push`: the welcome page must not stay in history behind
    // Home, otherwise backing out of Home would reopen it.
    router.replace('/(tabs)/home');
  };

  return (
    <MosaicScreen>
      <Animated.View
        entering={FadeInDown.duration(motion.duration.base)}
        className="flex-1 items-center justify-center gap-8"
      >
        {/* Brand lockup: the logo centers on the whole right-hand block
            (wordmark + tagline), tagline stays a muted supporting line. */}
        <View className="flex-row items-center gap-4">
          <MosaicLogo size={64} />
          <View className="gap-2">
            <MosaicWordmark size={56} />
            <MosaicText variant="caption" tone="text-muted">
              {t('brand.tagline')}
            </MosaicText>
          </View>
        </View>

        <MosaicIconButton
          variant="primary"
          size="lg"
          onPress={handleEnter}
          accessibilityLabel={t('welcome.enter')}
        >
          <MosaicIcon as={ArrowRight} size="md" tone="primary-foreground" />
        </MosaicIconButton>
      </Animated.View>
    </MosaicScreen>
  );
}
