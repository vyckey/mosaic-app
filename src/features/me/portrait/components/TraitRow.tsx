import { ChevronRight, FileText } from 'lucide-react-native';
import { View } from 'react-native';

import { MosaicIcon, MosaicPressable, MosaicText } from '@/components/mosaic';
import { useTheme } from '@/hooks/use-theme';

export interface TraitRowProps {
  title: string;
  /** 2–4 sentence description of the trait (the portrait-page summary) */
  summary: string;
  /** `3 条相关记录` — the count is the row's evidence entry point */
  relatedLabel: string;
  onPress: () => void;
}

/**
 * Portrait home row for one core trait — deliberately de-carded: a hairline
 * list row (rule above, nothing behind it) instead of a boxed tile, so the
 * traits read as one continuous statement rather than four separate objects.
 *
 * Follows "方案 A": description + evidence count only, no record preview; the
 * count is not decoration, the whole row opens the trait detail page where the
 * actual records live.
 */
export function TraitRow({ title, summary, relatedLabel, onPress }: TraitRowProps) {
  const theme = useTheme();
  // Multi-line copy: keep the line-height explicit (same value as the
  // text-body token) so wrapped lines never collapse into each other.
  const summaryLineHeight = theme.typography.body.lineHeight;

  return (
    <MosaicPressable onPress={onPress} className="w-full border-t border-border">
      <View className="py-4">
        <View className="flex-row items-center justify-between gap-2">
          <MosaicText variant="subtitle" weight="600" numberOfLines={1}>
            {title}
          </MosaicText>
          <MosaicIcon as={ChevronRight} size="sm" tone="text-muted" />
        </View>

        <MosaicText
          variant="body"
          tone="text-muted"
          className="mt-1.5"
          style={{ lineHeight: summaryLineHeight }}
        >
          {summary}
        </MosaicText>

        {/* Primary-colored count + record glyph: the affordance that
            promises evidence behind the claim */}
        <View className="mt-2.5 flex-row items-center gap-1.5">
          <MosaicIcon as={FileText} size="xs" tone="primary" />
          <MosaicText variant="tiny" tone="primary" weight="600">
            {relatedLabel}
          </MosaicText>
        </View>
      </View>
    </MosaicPressable>
  );
}
