import { router } from 'expo-router';

import {
  MosaicCard,
  MosaicScreen,
  MosaicScreenHeader,
  MosaicScrollView,
  MosaicText,
} from '@/components/mosaic';
import { useI18n } from '@/i18n/useI18n';

/**
 * User agreement page.
 *
 * Deliberately NOT built on `SettingsPageShell`, even though the shell also
 * renders `MosaicScreen` + header + scroller:
 *
 * - `/agreement` is a top-level route, but it is pushed from outside the
 *   settings subtree — `AccountStep` links here from the pre-auth login flow,
 *   so a page reachable before sign-in should not depend on a settings-owned
 *   component.
 * - The shell's back-button rule (`alwaysShowBack || !split || segments.length
 *   >= 3`) is calibrated for `/settings/*`, where the wide-window split gives
 *   the left menu pane the only exit. The split exists solely inside
 *   `settings/_layout.tsx`; `/agreement` renders full-screen on the root stack,
 *   so on a window ≥768pt it would hide the back button and strand the user.
 *
 * It gets its own frame instead: back always shown, content capped at
 * `CONTENT_MAX_WIDTH` like every long-form page.
 */
export function AgreementScreen() {
  const { t } = useI18n();

  return (
    <MosaicScreen contained>
      <MosaicScreenHeader
        title={t('auth.agreement.name')}
        onBack={() => router.back()}
      />

      <MosaicScrollView
        className="flex-1"
        contentContainerClassName="gap-5 px-page pb-12"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <MosaicCard className="gap-2">
          <MosaicText variant="body" tone="text" weight="600">
            {t('auth.agreement.name')}
          </MosaicText>
          {/* TODO: 替换为正式协议内容 */}
          <MosaicText variant="body" tone="text-muted">
            {t('auth.agreement.content')}
          </MosaicText>
        </MosaicCard>
      </MosaicScrollView>
    </MosaicScreen>
  );
}
