import { colors } from '@/design/colors';

import { radius } from './radius';
import { spacing } from './spacing';
import type { Theme } from './types';
import { typography } from './typography';

/**
 * Light theme — 鼠尾草风格（与 docs/mosaic-prototype-v2.html 的 :root 对齐）
 */
export const lightTheme: Theme = {
  colors: {
    background: colors.moss[100], // --bg #f1f4ea
    backgroundMuted: colors.moss[200], // --paper2 #edf1e5
    backgroundSubtle: colors.moss[200],

    surface: colors.white, // lifted off the moss100 canvas so cards read as cards
    surfaceMuted: colors.moss[200],

    text: colors.moss[900], // --ink #2b3329
    // Contrast pass: one step darker each so muted text stays legible on
    // the moss[100] background; disabled keeps a lower but still
    // distinguishable tone
    textMuted: colors.moss[700], // was moss[600] (#7d8779)
    textSubtle: colors.moss[600], // non-critical hints only
    textDisabled: colors.moss[500], // disabled may be low-contrast but must stay legile

    primary: colors.sage[500], // --sage #74956d
    primaryForeground: colors.white,
    primaryMuted: colors.sage[200], // --sage2 #e1ebd9
    primaryMutedForeground: colors.sage[700],
    primarySoft: colors.sage[300], // --sage3 #b6c9aa
    primaryStrong: colors.sage[600], // --sage-deep #5a7a53

    secondary: colors.sage[100],
    secondaryForeground: colors.moss[900],

    border: colors.moss[300], // --line #dfe5d5
    borderMuted: colors.sage[50],
    borderStrong: colors.moss[400],

    focus: colors.sage[500],

    success: colors.sage[600],
    successForeground: colors.white,
    successMuted: colors.sage[100],
    successMutedForeground: colors.sage[700],

    warning: colors.amber[500],
    warningForeground: colors.moss[950],
    warningMuted: colors.amber[100],
    warningMutedForeground: colors.amber[700],

    danger: colors.rose[700], // white label 5.4:1
    dangerForeground: colors.white,
    dangerMuted: colors.rose[100],
    dangerMutedForeground: colors.rose[700],

    info: colors.sky[500],
    infoForeground: colors.white,
    infoMuted: colors.sky[100],
    infoMutedForeground: colors.sky[700],

    accentLav: colors.lavender[300], // --lav #c2bcd3
    accentLavMuted: colors.lavender[100], // .lav #ece9f3
    accentClay: colors.clay[500], // --clay #c09077
    accentClayMuted: colors.clay[100], // .clay #f2e6dc
    accentClayStrong: colors.clay[700],

    scrim: 'rgba(28, 33, 26, 0.4)', // moss950 @40% - warm, not pure black
  },

  radius,
  typography,
  spacing,

  shadows: {
    raised: {
      shadowColor: '#4A5840',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.06,
      shadowRadius: 8,
      elevation: 1,
    },
    floating: {
      shadowColor: '#413F36',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.12,
      shadowRadius: 16,
      elevation: 6,
    },
    overlay: {
      shadowColor: '#4A5840',
      shadowOffset: { width: 0, height: -8 },
      shadowOpacity: 0.14,
      shadowRadius: 24,
      elevation: 12,
    },
    fab: {
      shadowColor: '#5E7A62',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.28,
      shadowRadius: 16,
      elevation: 6,
    },
  },
};
