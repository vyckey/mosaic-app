import { router, useSegments } from 'expo-router';
import type { ReactNode } from 'react';
import { ScrollView } from 'react-native';

import { MosaicScreen, MosaicScreenHeader } from '@/components/mosaic';
import { useSplitScreen } from '@/hooks/use-layout';

export interface SettingsPageShellProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
  /** Content pinned after the scroll body (e.g. a destructive page action) */
  footer?: ReactNode;
  /**
   * Keep the back button even when the wide-window split would hide it.
   * The menu pane (`SettingsScreen`) passes this: in the split it is the
   * only exit affordance, so it must never lose its button.
   */
  alwaysShowBack?: boolean;
}

/** Shared frame for settings pages: self-inset glass header + scrolling body */
export function SettingsPageShell({
  title,
  subtitle,
  children,
  footer,
  alwaysShowBack = false,
}: SettingsPageShellProps) {
  const split = useSplitScreen();
  const segments = useSegments();
  // Back-button rules for the wide-window split (docs/responsive.md §3.2.5):
  // the left menu pane already owns back/exit, so 1st/2nd-level pages in the
  // right pane hide their button instead of duplicating it — only 3rd-level
  // pages, which navigate back *inside* the right pane, keep theirs.
  // Phone (no split): always shown, unchanged.
  const showBack = alwaysShowBack || !split || segments.length >= 3;

  return (
    // `contained`: on wide windows the form column caps at 760pt so labels,
    // notes and inputs stay readable instead of stretching across a tablet
    // (applies to every settings page — they all share this shell).
    <MosaicScreen contained>
      <MosaicScreenHeader
        title={title}
        subtitle={subtitle}
        onBack={showBack ? () => router.back() : undefined}
      />

      <ScrollView
        className="flex-1"
        contentContainerClassName="gap-5 px-page pb-12 pt-2"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {children}
        {footer}
      </ScrollView>
    </MosaicScreen>
  );
}
