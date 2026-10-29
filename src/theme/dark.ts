import { colors } from '@/design/colors';

import { radius } from './radius';
import { spacing } from './spacing';
import type { Theme } from './types';
import { typography } from './typography';

/**
 * Dark theme — 深林绿版本，保持鼠尾草色相。
 */
export const darkTheme: Theme = {
  colors: {
    background: colors.moss[950],
    backgroundMuted: colors.sage[950],
    backgroundSubtle: colors.moss[900],

    surface: colors.moss[900],
    surfaceMuted: colors.sage[900],

    text: colors.moss[50],
    textMuted: colors.moss[500],
    textSubtle: colors.moss[600],
    textDisabled: colors.moss[700],

    primary: colors.sage[350],
    primaryForeground: colors.moss[950],
    primaryMuted: colors.sage[900],
    primaryMutedForeground: colors.sage[200],
    primarySoft: colors.sage[700],
    primaryStrong: colors.sage[350],

    secondary: colors.sage[900],
    secondaryForeground: colors.moss[100],

    border: colors.sage[800],
    borderMuted: colors.sage[900],
    borderStrong: colors.moss[700],

    focus: colors.sage[300],

    success: colors.sage[300],
    successForeground: colors.moss[950],
    successMuted: colors.sage[900],
    successMutedForeground: colors.sage[200],

    warning: colors.amber[300],
    warningForeground: colors.moss[950],
    warningMuted: colors.amber[900],
    warningMutedForeground: colors.amber[200],

    danger: colors.rose[400],
    dangerForeground: colors.moss[950],
    dangerMuted: colors.rose[900],
    dangerMutedForeground: colors.rose[200],

    info: colors.sky[400],
    infoForeground: colors.moss[950],
    infoMuted: colors.sky[900],
    infoMutedForeground: colors.sky[200],

    accentLav: colors.lavender[400],
    accentLavMuted: colors.lavender[900],
    accentClay: colors.clay[300],
    accentClayMuted: colors.clay[900],
    accentClayStrong: colors.clay[700],

    scrim: 'rgba(0, 0, 0, 0.55)',
  },

  radius,
  typography,
  spacing,

  shadows: {
    raised: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0,
      shadowRadius: 0,
      elevation: 0,
    },
    floating: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.2,
      shadowRadius: 16,
      elevation: 8,
    },
    overlay: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: -8 },
      shadowOpacity: 0.2,
      shadowRadius: 24,
      elevation: 16,
    },
    fab: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.2,
      shadowRadius: 16,
      elevation: 8,
    },
  },
};
