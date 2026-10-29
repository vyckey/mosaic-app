import type { ReactNode } from 'react';
import { ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface RecordsPageScrollProps {
  children: ReactNode;
}

/**
 * Page scroller shared by the records views (the stream view is excluded —
 * its FlashList owns its padding):
 *
 * - takes the top safe-area inset on the content container, so content
 *   scrolls under the status bar instead of being pushed below it;
 * - applies the shared 18pt horizontal gutter;
 * - clears the floating tab capsule with `pb-40` (160pt).
 *
 * Both the stacked phone page and each wide-window split pane scroll
 * through this component, so gutters, insets and capsule clearance can
 * never drift apart between layouts (docs/responsive.md §3.2.6).
 */
export function RecordsPageScroll({ children }: RecordsPageScrollProps) {
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      className="flex-1"
      contentContainerClassName="px-page pb-40"
      contentContainerStyle={{ paddingTop: insets.top }}
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  );
}
