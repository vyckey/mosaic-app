import { forwardRef, type ComponentRef } from 'react';
import { Platform, type ViewStyle } from 'react-native';

import { Card } from '@/components/ui/card';
import { useTheme } from '@/hooks/use-theme';

type BaseCardProps = React.ComponentProps<typeof Card>;

export type MosaicCardTone =
  | 'default' // --paper 白卡片
  | 'soft' // --paper2 浅底卡片
  | 'sage' // --sage2 鼠尾草底（画像 / 周回顾）
  | 'lav' // .lav 薰衣草底（每日一问 / MBTI）
  | 'clay' // .clay 陶土底（人生故事）
  | 'insight'; // 左侧 4px 鼠尾草强调条（AI 发现）

/**
 * Elevation tier (theme shadows): `flat` = no shadow, for lists and blocks nested
 * in another card; `raised` = default card; `floating` = lifted content.
 */
export type MosaicCardElevation = 'flat' | 'raised' | 'floating';

/** Inner padding levels: `card` = 18px (default), `compact` = 12px, `none` = caller-managed. */
export type MosaicCardPadded = 'none' | 'card' | 'compact';

export interface MosaicCardProps extends BaseCardProps {
  tone?: MosaicCardTone;
  /** Inner padding level; defaults to `card` (18px). */
  padded?: MosaicCardPadded;
  /** Shadow tier; defaults to `raised`. */
  elevation?: MosaicCardElevation;
}

const toneClassName: Record<MosaicCardTone, string> = {
  default: 'bg-surface border-border',
  soft: 'bg-surface-muted border-border-muted',
  sage: 'bg-primary-muted border-transparent',
  lav: 'bg-accent-lav-muted border-transparent',
  clay: 'bg-accent-clay-muted border-transparent',
  insight: 'bg-surface border-border border-l-4 border-l-primary',
};

/**
 * Padding utilities are named after the spacing tokens (`--spacing-card`,
 * `--spacing-md` in global.css = `theme.spacing`), not after the generic
 * `xs…3xl` tiers — `p-lg` is 16px and silently disagreed with the 18px
 * `card` token this component documents.
 */
const paddedClassName: Record<MosaicCardPadded, string> = {
  none: '',
  card: 'p-card', // 18px
  compact: 'p-md', // 12px
};

export const MosaicCard = forwardRef<
  ComponentRef<typeof Card>,
  MosaicCardProps
>(function MosaicCard(
  {
    tone = 'default',
    padded = 'card',
    elevation = 'raised',
    className,
    style,
    ...props
  },
  ref,
) {
  const theme = useTheme();
  const isWeb = Platform.OS === 'web';
  const shadowStyle: ViewStyle | undefined =
    isWeb || elevation === 'flat' ? undefined : theme.shadows[elevation];

  return (
    <Card
      ref={ref}
      {...props}
      style={shadowStyle ? [shadowStyle, style] : style}
      className={[
        'gap-0 rounded-lg border',
        paddedClassName[padded],
        toneClassName[tone],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    />
  );
});
