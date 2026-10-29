import { Stack } from 'expo-router';

import { MosaicMasterDetailView } from '@/components/mosaic';
import { SettingsScreen } from '@/features/me/settings/SettingsScreen';
import { useSplitScreen } from '@/hooks/use-layout';

/**
 * Settings layout.
 *
 * Wide window (≥768pt): the whole settings subtree renders as a
 * master-detail split — the menu (`SettingsScreen`) lives permanently in the
 * left pane and the pushed subpage fills the right one (iPadOS-style).
 * Applying Plan A (docs/responsive.md §3) at the subtree layout level gives
 * all 30+ settings routes the split without touching a single route file;
 * the menu rows switch themselves to `router.replace` via `useSplitSelect`
 * so the stack depth stays constant while flipping pages.
 *
 * Narrow window: the plain `Stack` — the phone path, unchanged.
 *
 * Crossing the breakpoint remounts the navigator (the tree root changes);
 * navigation state is URL-derived and survives, only component-local state
 * (e.g. a half-typed form draft) resets — the accepted tradeoff for a
 * structural switch, see docs/responsive.md §3.3.
 */
export default function SettingsLayout() {
  const split = useSplitScreen();

  if (split) {
    return (
      <MosaicMasterDetailView
        master={<SettingsScreen />}
        detail={<Stack screenOptions={{ headerShown: false }} />}
      />
    );
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}
