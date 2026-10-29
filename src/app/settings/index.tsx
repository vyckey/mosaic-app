import { ProfileScreen } from '@/features/me/settings/ProfileScreen';
import { SettingsScreen } from '@/features/me/settings/SettingsScreen';
import { useSplitScreen } from '@/hooks/use-layout';

/**
 * Settings index route.
 *
 * Narrow window: the menu itself (phone path, unchanged).
 *
 * Wide window: the menu already renders as the split's left pane, so the
 * index opens the first menu item (account) in the right pane instead of
 * rendering the menu twice or showing an empty placeholder. Deliberately a
 * render-time branch rather than a `router.replace` redirect: the URL stays
 * `/settings`, so rotating back to a narrow window restores the plain menu
 * at the same deep link with no navigation state to unwind.
 */
export default function SettingsRoute() {
  const split = useSplitScreen();

  if (split) {
    return <ProfileScreen />;
  }

  return <SettingsScreen />;
}
