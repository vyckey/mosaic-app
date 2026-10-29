import { type Href, router, usePathname } from 'expo-router';
import {
  Bell,
  Cloud,
  Database,
  Info,
  LifeBuoy,
  Lock,
  NotebookPen,
  Palette,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react-native';
import { useState } from 'react';

import {
  MosaicListRow,
  useSplitSelect,
} from '@/components/mosaic';
import { useI18n } from '@/i18n/useI18n';
import {
  countEnabled,
  useAccountStore,
  useProfileStore,
  useSettingsStore,
} from '@/stores';

import { SettingsConfirmDialog } from './components/SettingsConfirmDialog';
import { SettingsPageShell } from './components/SettingsPageShell';
import { SettingsSection } from './components/SettingsSection';

import packageJson from '../../../../package.json';

/**
 * Menu entry a detail route really belongs to. Two settings routes are flat
 * URLs but sit under another entry in the UI (`/settings/birthday` opens
 * from the profile page, `/settings/language` from appearance), and inside
 * the split the index route opens the first entry (account) instead of
 * rendering the menu twice — all three must light up their real owner.
 */
const MENU_ROUTE_ALIASES: Record<string, string> = {
  '/settings': '/settings/profile',
  '/settings/birthday': '/settings/profile',
  '/settings/language': '/settings/appearance',
};

export function SettingsScreen() {
  const { t } = useI18n();
  const nickname = useProfileStore((state) => state.nickname);
  const phone = useAccountStore((state) => state.phone);
  const email = useAccountStore((state) => state.email);
  const appearance = useSettingsStore((state) => state.appearance);
  const notifications = useSettingsStore((state) => state.notifications);
  const sources = useSettingsStore((state) => state.sources);
  const aiFeatures = useSettingsStore((state) => state.ai.features);
  const appLock = useSettingsStore((state) => state.security.appLock);
  const resetSettings = useSettingsStore((state) => state.resetSettings);
  const resetProfile = useProfileStore((state) => state.reset);
  const resetAccount = useAccountStore((state) => state.reset);

  const [logoutVisible, setLogoutVisible] = useState(false);

  // Split-aware row navigation (docs/responsive.md §3.2): inside the
  // wide-window split a tap *replaces* the detail route so the stack depth
  // stays 1 while flipping pages; outside it the classic push. Session
  // actions (switch account / log out) always push — they leave the settings
  // subtree rather than select a page within it.
  const select = useSplitSelect();
  const open = (href: Href) => {
    if (select) {
      select(href);
    } else {
      router.push(href);
    }
  };

  // Which entry the detail pane is showing, so the menu row can mark itself
  // selected (docs/responsive.md §3.2.5). The split context is the only
  // signal used — the menu still never reads breakpoints: outside a split
  // the detail covers the menu, so no row is ever "current" there.
  const pathname = usePathname();
  const currentEntry = select
    ? (MENU_ROUTE_ALIASES[pathname] ?? pathname)
    : null;
  const isSelected = (href: string) =>
    currentEntry !== null &&
    (currentEntry === href || currentEntry.startsWith(`${href}/`));

  const appearanceValue = {
    system: t('settings.appearance.themeSystem'),
    light: t('settings.appearance.themeLight'),
    dark: t('settings.appearance.themeDark'),
  }[appearance.themeMode];

  const notificationFlags = {
    dailyQuestion: notifications.dailyQuestion.enabled,
    onThisDay: notifications.onThisDay.enabled,
    lifeEvents: notifications.lifeEvents.enabled,
    dnd: notifications.dnd.enabled,
  };
  const notificationCount = countEnabled(notificationFlags);

  const connectedSources =
    (sources.weather.connected ? 1 : 0) +
    countEnabled(sources.connections);

  const handleLogout = () => {
    setLogoutVisible(false);
    resetProfile();
    resetAccount();
    resetSettings();
    router.push('/login');
  };

  return (
    // `alwaysShowBack`: in the split the menu is the only exit affordance,
    // so its back button must survive the shell's depth-based hiding rule.
    <SettingsPageShell title={t('settings.title')} alwaysShowBack>
      <SettingsSection>
        <MosaicListRow
          title={t('settings.account.profile')}
          subtitle={t('settings.descriptions.account')}
          icon={User}
          value={nickname || t('settings.notSet')}
          selected={isSelected('/settings/profile')}
          onPress={() => open('/settings/profile')}
        />
        <MosaicListRow
          title={t('settings.account.security')}
          subtitle={t('settings.security.thirdPartyBound')}
          icon={ShieldCheck}
          value={
            phone && email
              ? t('settings.account.bound')
              : t('settings.account.unbound')
          }
          selected={isSelected('/settings/security')}
          onPress={() => open('/settings/security')}
        />
      </SettingsSection>

      <SettingsSection>
        <MosaicListRow
          title={t('settings.sections.appearance')}
          subtitle={t('settings.descriptions.appearance')}
          icon={Palette}
          value={appearanceValue}
          selected={isSelected('/settings/appearance')}
          onPress={() => open('/settings/appearance')}
        />
        <MosaicListRow
          title={t('settings.sections.notifications')}
          subtitle={t('settings.descriptions.notifications')}
          icon={Bell}
          value={
            notificationCount > 0
              ? t('settings.enabled')
              : t('settings.disabled')
          }
          selected={isSelected('/settings/notifications')}
          onPress={() => open('/settings/notifications')}
        />
        <MosaicListRow
          title={t('settings.sections.records')}
          subtitle={t('settings.descriptions.records')}
          icon={NotebookPen}
          value={t('settings.records.defaultsValue')}
          selected={isSelected('/settings/records')}
          onPress={() => open('/settings/records')}
        />
        <MosaicListRow
          title={t('settings.sections.sources')}
          subtitle={t('settings.descriptions.sources')}
          icon={Cloud}
          value={t('settings.sources.connectedCount', {
            count: connectedSources,
          })}
          selected={isSelected('/settings/sources')}
          onPress={() => open('/settings/sources')}
        />
        <MosaicListRow
          title={t('settings.sections.ai')}
          subtitle={t('settings.descriptions.ai')}
          icon={Sparkles}
          value={t('settings.ai.featuresValue', {
            enabled: countEnabled(aiFeatures),
            total: Object.keys(aiFeatures).length,
          })}
          selected={isSelected('/settings/ai')}
          onPress={() => open('/settings/ai')}
        />
        <MosaicListRow
          title={t('settings.sections.privacy')}
          subtitle={t('settings.descriptions.privacy')}
          icon={Lock}
          value={
            appLock.enabled
              ? t('settings.privacy.appLockOn')
              : t('settings.privacy.appLockOff')
          }
          selected={isSelected('/settings/privacy')}
          onPress={() => open('/settings/privacy')}
        />
        <MosaicListRow
          title={t('settings.sections.data')}
          subtitle={t('settings.descriptions.data')}
          icon={Database}
          value={t('settings.data.storageValue')}
          selected={isSelected('/settings/data')}
          onPress={() => open('/settings/data')}
        />
      </SettingsSection>

      <SettingsSection>
        <MosaicListRow
          title={t('settings.sections.support')}
          subtitle={t('settings.descriptions.support')}
          icon={LifeBuoy}
          selected={isSelected('/settings/help')}
          onPress={() => open('/settings/help')}
        />
        <MosaicListRow
          title={t('settings.sections.about')}
          subtitle={t('settings.descriptions.about')}
          icon={Info}
          value={`v${packageJson.version}`}
          selected={isSelected('/settings/about')}
          onPress={() => open('/settings/about')}
        />
      </SettingsSection>

      <SettingsSection>
        <MosaicListRow
          title={t('settings.session.switchAccount')}
          onPress={() => router.push('/login')}
        />
        <MosaicListRow
          title={t('settings.session.logout')}
          tone="danger"
          chevron={false}
          onPress={() => setLogoutVisible(true)}
        />
      </SettingsSection>

      <SettingsConfirmDialog
        visible={logoutVisible}
        title={t('settings.session.logoutConfirmTitle')}
        message={t('settings.session.logoutConfirmMessage')}
        confirmLabel={t('settings.session.logout')}
        danger
        onConfirm={handleLogout}
        onClose={() => setLogoutVisible(false)}
      />
    </SettingsPageShell>
  );
}
