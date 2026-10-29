import Markdown from '@ronradtke/react-native-markdown-display';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  Keyboard,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import {
  MosaicChip,
  MosaicScreen,
  MosaicScreenHeader,
  MosaicTagsEditor,
  MosaicText,
  MosaicTextArea,
  useScreenHeaderHeight,
} from '@/components/mosaic';
import { useI18n } from '@/i18n/useI18n';
import { useHaptic } from '@/hooks/use-haptic';
import { useTheme } from '@/hooks/use-theme';
import type { Theme } from '@/theme';

export type WritingFormat = 'TEXT' | 'MARKDOWN';

const WEEKDAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const;

/**
 * Markdown typography and palette for one theme.
 *
 * Built per render pass instead of at module scope: a module-level sheet would
 * freeze the light palette into the compiled styles and leave body copy in
 * `lightTheme.colors.text` (#2b3329) on the dark moss canvas, where it reads
 * as nearly invisible.
 */
function createMarkdownStyles(theme: Theme) {
  return StyleSheet.create({
    // Body copy follows the body typography token (kept in sync with --text-body)
    body: {
      color: theme.colors.text,
      fontSize: theme.typography.body.fontSize,
      lineHeight: theme.typography.body.lineHeight,
    },
    heading1: {
      color: theme.colors.text,
      // 24px sits between the subtitle (18) and display (28) tiers — no token
      fontSize: 24,
      fontWeight: '700',
    },
    heading2: {
      color: theme.colors.text,
      fontSize: theme.typography.title.fontSize,
      fontWeight: theme.typography.title.fontWeight,
    },
    // h3 mirrors the subtitle tier so headings stay above the 16px body
    heading3: {
      color: theme.colors.text,
      fontSize: theme.typography.subtitle.fontSize,
      fontWeight: theme.typography.subtitle.fontWeight,
    },
    link: {
      color: theme.colors.primary,
    },
    strong: {
      fontWeight: '700',
    },
    blockquote: {
      backgroundColor: theme.colors.surface,
      borderLeftColor: theme.colors.primary,
    },
    code_inline: {
      backgroundColor: theme.colors.surfaceMuted,
      color: theme.colors.text,
    },
    code_block: {
      backgroundColor: theme.colors.surfaceMuted,
      color: theme.colors.text,
    },
  });
}

export function WritingScreen() {
  const { t } = useI18n();
  const headerHeight = useScreenHeaderHeight();
  const theme = useTheme();
  // Saving commits the record, so the save tap gets the heavier thud.
  const haptic = useHaptic();
  // Regenerated only when the scheme flips; the theme objects themselves are
  // module-level singletons, so the memo hits every other render.
  const markdownStyles = useMemo(() => createMarkdownStyles(theme), [theme]);
  const {
    draft,
    format: formatParam,
    tags: tagsParam,
  } = useLocalSearchParams<{
    draft?: string;
    format?: string;
    tags?: string;
  }>();
  const format: WritingFormat =
    formatParam === 'MARKDOWN' ? 'MARKDOWN' : 'TEXT';
  const isMarkdown = format === 'MARKDOWN';

  const WEATHERS = [
    { emoji: '☀️', label: t('writing.weather.sunny') },
    { emoji: '⛅', label: t('writing.weather.cloudy') },
    { emoji: '🌧️', label: t('writing.weather.rain') },
    { emoji: '❄️', label: t('writing.weather.snow') },
  ];

  const formatDate = (date: Date) => {
    const weekday = t(`writing.weekday.${WEEKDAY_KEYS[date.getDay()]}`);
    return t('writing.dateFormat', {
      month: date.getMonth() + 1,
      day: date.getDate(),
      weekday,
    });
  };

  const [dateLabel] = useState(() => formatDate(new Date()));
  const [weatherIndex, setWeatherIndex] = useState(0);
  const [title, setTitle] = useState('');
  const [tags, setTags] = useState<string[]>(() =>
    typeof tagsParam === 'string' && tagsParam
      ? tagsParam.split(',').filter(Boolean)
      : [],
  );
  const [content, setContent] = useState(
    typeof draft === 'string' ? draft : '',
  );
  const [preview, setPreview] = useState(false);

  const canSave = content.trim().length > 0;
  const weather = WEATHERS[weatherIndex];

  const handleTogglePreview = () => {
    Keyboard.dismiss();
    setPreview((prev) => !prev);
  };

  const handleSave = () => {
    haptic('medium');
    console.log('save writing:', {
      type: 'writing',
      title: title.trim(),
      date: dateLabel,
      weather: weather.label,
      tags,
      format,
      content: content.trim(),
    });
    router.back();
  };

  return (
    // Editor page: fixed meta chrome (title / weather / tags) + a flex-1 body
    // (editor or preview) — the page owns its layout, not a default ScrollView.
    <MosaicScreen>
      <MosaicScreenHeader
        title={t('writing.title')}
        onBack={() => router.back()}
        actions={[
          isMarkdown && {
            type: 'button',
            children: preview ? t('writing.edit') : t('writing.preview'),
            onPress: handleTogglePreview,
          },
          {
            type: 'button',
            children: t('common.save'),
            disabled: !canSave,
            onPress: handleSave,
          },
        ]}
      />

      {/* Content column: one shared horizontal gutter for every child */}
      <View className="flex-1 px-page" style={{ paddingTop: headerHeight }}>
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder={t('writing.titlePlaceholder')}
          placeholderTextColor="var(--color-text-muted)"
          className="mt-2 h-12 px-0 text-text"
          style={{
            fontSize: theme.typography.title.fontSize,
            lineHeight: theme.typography.title.lineHeight,
            fontWeight: theme.typography.title.fontWeight,
            padding: 0,
          }}
        />

        <View className="mt-2 flex-row items-center gap-2">
          <MosaicText variant="tiny" tone="text-muted">
            {dateLabel}
          </MosaicText>
          <MosaicChip
            emoji={weather.emoji}
            label={weather.label}
            onPress={() =>
              setWeatherIndex((prev) => (prev + 1) % WEATHERS.length)
            }
          />
        </View>

        <MosaicTagsEditor
          value={tags}
          onChange={setTags}
          className="mt-3 flex-grow-0"
        />

        {isMarkdown && preview ? (
          <ScrollView
            className="flex-1"
            contentContainerClassName="pb-10 pt-3"
            showsVerticalScrollIndicator={false}
          >
            {content.trim() ? (
              <Markdown style={markdownStyles}>{content}</Markdown>
            ) : (
              <MosaicText tone="text-muted">
                {t('writing.noContentToPreview')}
              </MosaicText>
            )}
          </ScrollView>
        ) : (
          <MosaicTextArea
            value={content}
            onChangeText={setContent}
            placeholder={
              isMarkdown
                ? t('writing.markdownPlaceholder')
                : t('writing.textPlaceholder')
            }
            minHeight={0}
            containerClassName="mb-4 mt-3 flex-1"
          />
        )}
      </View>
    </MosaicScreen>
  );
}
