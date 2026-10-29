import { Heart } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import {
  MosaicButton,
  MosaicCard,
  MosaicSectionHeader,
  MosaicText,
} from '@/components/mosaic';
import { Icon } from '@/components/ui/icon';
import { useI18n } from '@/i18n/useI18n';

import type { DailyQuestion as DailyQuestionType } from '../types';

interface DailyQuestionProps {
  question: DailyQuestionType;
  onAnswer?: () => void;
  onFavorite?: () => void;
}

export function DailyQuestion({
  question,
  onAnswer,
  onFavorite,
}: DailyQuestionProps) {
  const { t } = useI18n();

  return (
    <View>
      <MosaicSectionHeader
        title={t('home.dailyQuestion')}
        size="md"
        className="mb-3"
      />

      <MosaicCard tone="lav">
        <View className="flex-row items-start justify-between gap-3">
          <MosaicText variant="body" tone="text" className="flex-1">
            {question.question}
          </MosaicText>

          {onFavorite && (
            <Pressable
              onPress={onFavorite}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={t('home.favoriteQuestion')}
            >
              {({ pressed }) => (
                <Icon
                  as={Heart}
                  size="sm"
                  className={pressed ? 'text-text' : 'text-text-muted'}
                />
              )}
            </Pressable>
          )}
        </View>

        <MosaicButton
          variant="primary"
          size="sm"
          onPress={onAnswer}
          className="mt-5 self-start"
        >
          {question.answer ? t('home.viewAnswer') : t('home.answer')}
        </MosaicButton>
      </MosaicCard>
    </View>
  );
}
