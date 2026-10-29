import { BlurTargetView } from 'expo-blur';
import { TabList, Tabs, TabSlot, TabTrigger } from 'expo-router/ui';
import { useRef, type ComponentRef } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useI18n } from '@/i18n/useI18n';

import { AppTab } from '@/components/app-tabs/AppTab';
import { CreateButton } from '@/components/app-tabs/CreateButton';
import { resolveTabChrome } from '@/components/app-tabs/tabChrome';
import { MosaicGlass } from '@/components/mosaic';

export default function AppTabs() {
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();

  // Narrow windows keep the original edge-to-edge capsule; wide windows
  // (≥768) turn it into a centered dock whose width scales with the window
  // (docs/responsive.md §5 "tab 导航").
  const { barStyle, fabStyle } = resolveTabChrome(windowWidth, insets);

  // Android blur sampling target: wraps the page content the glass bar blurs
  const blurTargetRef = useRef<ComponentRef<typeof View>>(null);

  return (
    <Tabs>
      {/* Page content fills the screen (Android blur sampling target); the glass bar floats above it */}
      <BlurTargetView ref={blurTargetRef} style={styles.blurTarget}>
        <TabSlot />
      </BlurTargetView>

      {/*
        Floating liquid glass capsule (four tabs). Geometry (edge-to-edge vs.
        centered dock) comes from resolveTabChrome; the className only carries
        static layout classes because NativeWind cannot compose dynamic ones.
        Note: expo-router's Tabs only recurses Fragment / TabList chains from
        its direct children to resolve TabTriggers, so TabList must stay a
        direct child of Tabs; use asChild to let MosaicGlass act as the
        TabList container.
      */}
      <TabList asChild>
        <MosaicGlass
          className="flex-row items-center"
          style={barStyle}
          variant="regular"
          blurIntensity={60}
          blurTarget={blurTargetRef}
        >
          <TabTrigger name="index" href="/home" asChild>
            <AppTab name="home" label={t('tab.home')} />
          </TabTrigger>

          <TabTrigger name="records" href="/records" asChild>
            <AppTab name="records" label={t('tab.records')} />
          </TabTrigger>

          <TabTrigger name="chat" href="/chat" asChild>
            <AppTab name="chat" label={t('tab.chat')} />
          </TabTrigger>

          <TabTrigger name="me" href="/me" asChild>
            <AppTab name="me" label={t('tab.me')} />
          </TabTrigger>
        </MosaicGlass>
      </TabList>

      {/* Create button: floats standalone on the far right */}
      <View pointerEvents="box-none" style={fabStyle}>
        <CreateButton />
      </View>
    </Tabs>
  );
}

const styles = StyleSheet.create({
  blurTarget: {
    flex: 1,
  },
});
