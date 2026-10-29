import { router } from 'expo-router';
import { Settings } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  MosaicAvatar,
  MosaicButton,
  MosaicCard,
  MosaicIconBadge,
  MosaicIconButton,
  MosaicPressable,
  MosaicScreen,
  MosaicSplitView,
  MosaicText,
} from '@/components/mosaic';
import { Icon } from '@/components/ui/icon';
import { useSplitScreen } from '@/hooks/use-layout';
import { useI18n } from '@/i18n/useI18n';
import { splitPaneWidth } from '@/theme/breakpoints';

import { meUsage, mockAvatarSource, mockNickname } from './mock';
import { meModules } from './modules';

/**
 * Page scroller for one Me layout (the whole phone page, or one pane of the
 * wide-window split): takes the top safe-area inset so content scrolls under
 * the status bar, keeps the shared 18pt gutter and clears the floating tab
 * capsule with `pb-40` — identical props in every layout so gutters, insets
 * and capsule clearance can never drift apart (docs/responsive.md §3.2.7).
 */
function MeScroll({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      className="flex-1"
      contentContainerClassName="gap-6 px-page pb-40"
      contentContainerStyle={{ paddingTop: insets.top }}
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  );
}

export function MeScreen() {
  const { t } = useI18n();
  // ≥768: identity column (avatar, account state, buttons) left, the four
  // self-discovery modules right; <768 keeps the original stacked order
  const split = useSplitScreen();
  const { width } = useWindowDimensions();
  // 400 = top of the MosaicMasterDetailView master clamp (chrome, not content)
  const paneWidth = splitPaneWidth(width, { ratio: 0.4, max: 400 });

  const handleLogin = () => {
    router.push('/login');
  };

  // Identity block: the 96pt avatar sits centered with the nickname right
  // underneath it; the page's only header action floats at the block's
  // top-right corner so nothing breaks the centered column
  const identityBlock = (
    <View className="relative items-center gap-4">
      {/* Settings is the only header action on Me; search & archive live
          inside their own feature pages. */}
      <View className="absolute right-0 top-0 z-10">
        <MosaicIconButton
          variant="surface"
          size="md"
          onPress={() => router.push('/settings')}
          accessibilityLabel={t('me.settings')}
        >
          <Icon as={Settings} size="md" className="text-text-muted" />
        </MosaicIconButton>
      </View>

      <MosaicAvatar
        size="xl"
        source={mockAvatarSource}
        accessibilityLabel={t('me.avatar')}
      />

      {/* Nickname directly under the avatar — mock profile data (data, not
          copy), read straight from the me mock module */}
      <MosaicText variant="title" tone="text" weight="600">
        {mockNickname}
      </MosaicText>

      {/* Usage stats as a horizontal flex row: two items today, more can
          join later without touching the vertical rhythm. `mt-2` on top of
          the block gap widens the nickname → stats spacing on purpose. */}
      <View className="mt-2 flex-row items-center justify-center gap-5">
        <MosaicText variant="caption" tone="text-muted">
          {t('me.usageDays', { days: meUsage.daysUsed })}
        </MosaicText>
        <MosaicText variant="caption" tone="text-muted">
          {t('me.usageRecords', { records: meUsage.recordCount })}
        </MosaicText>
      </View>
    </View>
  );

  // Section heading — rendered above the modules on every window size
  const modulesHeading = (
    <View className="gap-2">
      <MosaicText variant="title" tone="text" weight="600">
        {t('me.modulesTitle')}
      </MosaicText>
      <MosaicText variant="body" tone="text-muted">
        {t('me.modulesSubtitle')}
      </MosaicText>
    </View>
  );

  // Self-discovery modules: 2x2 grid, each opening its own page
  const modulesGrid = (
    <View className="flex-row flex-wrap gap-3">
      {meModules.map((item) => (
        <MosaicPressable
          key={item.key}
          onPress={() => router.push(`/me/${item.key}`)}
          accessibilityLabel={t(item.labelKey)}
          className="grow basis-[45%]"
        >
          <MosaicCard padded="none" className="flex-1 gap-3 p-4">
            <MosaicIconBadge icon={item.icon} size="md" />
            <View className="gap-1">
              {/* Module card main copy — list rows carry body-sized titles */}
              <MosaicText variant="body" tone="text" weight="500" truncated>
                {t(item.labelKey)}
              </MosaicText>
              {/* Two-line description: reserve the height of two lines so
                  every card in the grid has the same height regardless of
                  copy length (caption line height is 20px → 2 lines = 40). */}
              <MosaicText
                variant="caption"
                tone="text-muted"
                numberOfLines={2}
                className="min-h-10"
              >
                {t(item.subtitleKey)}
              </MosaicText>
            </View>
          </MosaicCard>
        </MosaicPressable>
      ))}
    </View>
  );

  // Heading and grid travel together so their spacing is identical in the
  // stacked phone page and the split's right pane
  const modulesSection = (
    <View className="gap-4">
      {modulesHeading}
      {modulesGrid}
    </View>
  );

  // Account + dev-stage entries
  const accountActions = (
    <View className="gap-3">
      <MosaicButton variant="primary" size="lg" onPress={handleLogin}>
        {t('me.loginRegister')}
      </MosaicButton>

      <MosaicButton
        variant="secondary"
        size="lg"
        onPress={() => router.push('/dev')}
      >
        {t('dev.title')}
      </MosaicButton>
    </View>
  );

  if (split) {
    return (
      <MosaicScreen>
        {/* Left = avatar + account actions, right = heading + the four
            self-discovery modules; fold hairline and pane classes come
            from the shared arrangement (docs/responsive.md §3.2.7) */}
        <MosaicSplitView
          leftWidth={paneWidth}
          left={
            <MeScroll>
              {identityBlock}
              {accountActions}
            </MeScroll>
          }
          right={<MeScroll>{modulesSection}</MeScroll>}
        />
      </MosaicScreen>
    );
  }

  // Phone path: one scroller, stacked exactly as before
  return (
    <MosaicScreen>
      <MeScroll>
        {identityBlock}
        {modulesSection}
        {accountActions}
      </MeScroll>
    </MosaicScreen>
  );
}
