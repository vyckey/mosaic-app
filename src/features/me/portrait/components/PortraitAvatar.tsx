import { View } from 'react-native';

import { MosaicText } from '@/components/mosaic';

export interface PortraitAvatarProps {
  /** Persona name (系统探索者) — its first character becomes the monogram */
  name: string;
}

/**
 * The portrait's visual identity, drawn entirely in code — no network
 * artwork. A monogram circle (sage field, ink initial) carries one small red
 * square as the Swiss-style accent, so the avatar still reads as part of the
 * same poster grid the page uses elsewhere.
 */
export function PortraitAvatar({ name }: PortraitAvatarProps) {
  // Monogram of the localized persona name: `系` in Chinese, `S` in English.
  const monogram = name.trim().charAt(0) || '·';

  return (
    <View className="h-20 w-20 items-center justify-center overflow-hidden rounded-full border border-border bg-primary-muted">
      {/* Accent: one small red square pinned inside the circle */}
      <View className="absolute right-3 top-3 h-3 w-3 bg-danger" />
      <MosaicText variant="display" weight="700">
        {monogram}
      </MosaicText>
    </View>
  );
}
