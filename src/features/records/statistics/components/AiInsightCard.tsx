import { MosaicAICard } from '@/components/mosaic';

export interface AiInsightCardProps {
  title: string;
  body: string;
  onPress?: () => void;
}

/**
 * Tappable AI summary card at the bottom of the Emotions block — a thin
 * wrapper over the shared `MosaicAICard` (Sparkles mark + title + chevron).
 */
export function AiInsightCard({ title, body, onPress }: AiInsightCardProps) {
  return (
    <MosaicAICard
      sparkles
      title={title}
      content={body}
      onPress={onPress}
      accessibilityLabel={`${title}. ${body}`}
    />
  );
}
