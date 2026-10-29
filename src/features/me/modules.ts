import {
  BookOpen,
  Fingerprint,
  Milestone,
  Puzzle,
  type LucideIcon,
} from 'lucide-react-native';

/** Entry keys of the self-discovery modules on the Me page */
export type MeModuleKey = 'portrait' | 'life-events' | 'report' | 'story';

export interface MeModule {
  key: MeModuleKey;
  icon: LucideIcon;
  /** i18n key of the module label */
  labelKey: string;
  /** i18n key of the one-line description under the label */
  subtitleKey: string;
}

/**
 * Self-discovery modules shown as a 2x2 grid under the avatar. Each entry has
 * its own second-level page (`/me/<key>`).
 */
export const meModules: MeModule[] = [
  {
    key: 'portrait',
    icon: Fingerprint,
    labelKey: 'me.modules.portrait',
    subtitleKey: 'me.modules.portraitSubtitle',
  },
  {
    key: 'life-events',
    icon: Milestone,
    labelKey: 'me.modules.lifeEvents',
    subtitleKey: 'me.modules.lifeEventsSubtitle',
  },
  {
    key: 'report',
    icon: Puzzle,
    labelKey: 'me.modules.report',
    subtitleKey: 'me.modules.reportSubtitle',
  },
  {
    key: 'story',
    icon: BookOpen,
    labelKey: 'me.modules.story',
    subtitleKey: 'me.modules.storySubtitle',
  },
];
