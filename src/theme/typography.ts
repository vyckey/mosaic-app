import { Platform } from 'react-native';

import type { ThemeTypography } from './types';

export const serifFontFamily = Platform.select({
  ios: 'Georgia',
  android: 'serif',
  default: 'Georgia, "Times New Roman", serif',
})

export const typography: ThemeTypography = {
  headline: { fontSize: 36, lineHeight: 44, fontWeight: '400', letterSpacing: -0.5 },
  display: { fontSize: 28, lineHeight: 36, fontWeight: '400', letterSpacing: -0.5 },
  title: { fontSize: 20, lineHeight: 28, fontWeight: '600' },
  subtitle: { fontSize: 18, lineHeight: 26, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 24, fontWeight: '400' },
  caption: { fontSize: 14, lineHeight: 20, fontWeight: '400', letterSpacing: 0.2 },
  tiny: { fontSize: 12, lineHeight: 18, fontWeight: '400', letterSpacing: 0.2 },
  micro: { fontSize: 10, lineHeight: 14, fontWeight: '400' },
};
