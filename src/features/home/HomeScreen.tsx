import { router } from 'expo-router';
import { Search } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import {
  ScrollView,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  MosaicIcon,
  MosaicIconButton,
  MosaicScreen,
  MosaicTabBar,
} from '@/components/mosaic';
import { useI18n } from '@/i18n/useI18n';

import { DiscoverTab, TodayTab } from './components';
import { mockToday } from './mock';
import { rankRecommendedFragments } from './recommend';

type HomeTab = 'today' | 'discover';

/** Pager page order: index 0 is Today, index 1 is Discover. */
const HOME_TABS: readonly HomeTab[] = ['today', 'discover'];

export function HomeScreen() {
  const today = mockToday;
  const { t } = useI18n();
  const [tab, setTab] = useState<HomeTab>('today');
  const pagerRef = useRef<ScrollViewInstance>(null);
  const [pagerSize, setPagerSize] = useState({ width: 0, height: 0 });

  // Tab page: the top bar owns the status-bar inset and the scrollers start
  // below it; pb-40 clears the floating tab-bar capsule.
  const insets = useSafeAreaInsets();

  const tabOptions = [
    { value: 'today', label: t('home.tabToday') },
    { value: 'discover', label: t('home.tabDiscover') },
  ];

  // Algorithmic recommendation order (interest score), never chronological.
  const recommendedFragments = rankRecommendedFragments(
    today.recommendedFragments,
  );

  const openMomentDetail = (recordId: string) => {
    router.push({
      pathname: '/records/moment/[recordId]',
      params: { recordId },
    });
  };

  // Page width/height are measured rather than read from the window: the pager
  // sits below the top bar, so its box is shorter than the screen.
  const handlePagerLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setPagerSize((previous) =>
      previous.width === width && previous.height === height
        ? previous
        : { width, height },
    );
  };

  // Keep the pager parked on the active tab whenever its measured width
  // changes (initial layout, rotation) without re-running on every tab change:
  // tab-bar taps scroll explicitly in `selectTab`.
  useEffect(() => {
    if (pagerSize.width <= 0) return;
    pagerRef.current?.scrollTo({
      x: HOME_TABS.indexOf(tab) * pagerSize.width,
      animated: false,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only realign on resize; tab changes scroll in selectTab
  }, [pagerSize.width]);

  // Tap on the tab bar: update the active tab and animate the pager to it.
  const selectTab = (next: HomeTab) => {
    setTab(next);
    if (pagerSize.width > 0) {
      pagerRef.current?.scrollTo({
        x: HOME_TABS.indexOf(next) * pagerSize.width,
        animated: true,
      });
    }
  };

  // A completed horizontal swipe: snap the active tab to the visible page.
  const handleMomentumEnd = (
    event: NativeSyntheticEvent<NativeScrollEvent>,
  ) => {
    if (pagerSize.width <= 0) return;
    const index = Math.round(
      event.nativeEvent.contentOffset.x / pagerSize.width,
    );
    const next = HOME_TABS[Math.min(Math.max(index, 0), HOME_TABS.length - 1)];
    if (next !== tab) setTab(next);
  };

  return (
    <MosaicScreen>
      {/* Fixed top tab switcher: simple text labels with a colored underline
          marking the active tab (today's overview vs. the recommendation feed). */}
      <View
        className="flex-row items-end justify-between px-3 pb-3"
        style={{ paddingTop: insets.top }}
      >
        {/* Balances the trailing search button so the tabs stay centered. */}
        <View className="h-11 w-11" />

        <MosaicTabBar
          className="flex-1"
          options={tabOptions}
          value={tab}
          onChange={(value) => selectTab(value as HomeTab)}
          accessibilityLabel={t('home.tabsLabel')}
        />

        <MosaicIconButton
          variant="ghost"
          size="md"
          onPress={() => router.push('/search')}
          accessibilityLabel={t('search.action')}
        >
          <MosaicIcon as={Search} size="md" tone="text-muted" />
        </MosaicIconButton>
      </View>

      {/* Horizontal pager: swiping left/right moves between Today and
          Discover. Each page is one pager-wide box holding its own vertical
          scroller; ScrollView cancels child presses as soon as a horizontal
          swipe starts, so a swipe never opens a moment detail by accident. */}
      <ScrollView
        ref={pagerRef}
        horizontal
        pagingEnabled
        directionalLockEnabled
        nestedScrollEnabled
        showsHorizontalScrollIndicator={false}
        className="flex-1"
        onLayout={handlePagerLayout}
        onMomentumScrollEnd={handleMomentumEnd}
      >
        <View style={pagerSize}>
          <TodayTab today={today} onMomentPress={openMomentDetail} />
        </View>
        <View style={pagerSize}>
          <DiscoverTab
            fragments={recommendedFragments}
            onPress={(fragment) => openMomentDetail(fragment.id)}
          />
        </View>
      </ScrollView>
    </MosaicScreen>
  );
}
