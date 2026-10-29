import { router } from 'expo-router';
import {
    CalendarDays,
    ChevronRight,
    ImagePlus,
    MapPin,
    MoreHorizontal,
} from 'lucide-react-native';
import {
    Alert,
    useWindowDimensions,
    View,
} from 'react-native';

import {
    glassRimStyle,
    glassSurfaceClassName,
    MosaicCard,
    MosaicGlass,
    MosaicIcon,
    MosaicImage,
    MosaicImagePreview,
    MosaicList,
    MosaicListRow,
    MosaicMenu,
    MosaicMenuItem,
    MosaicMenuSeparator,
    MosaicPressable,
    MosaicScreen,
    MosaicScreenHeader,
    MosaicScrollView,
    MosaicText,
    useMosaicImagePreview,
} from '@/components/mosaic';
import { useHaptic } from '@/hooks/use-haptic';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/i18n/useI18n';

import { getLifeEventCategory } from './categories';
import { formatLifeEventDate } from './format';
import { findLifeEvent } from './mock';

export interface LifeEventDetailScreenProps {
  eventId: string;
}

const pad2 = (value: number) => String(value).padStart(2, '0');

/** `2020-06-10` label for linked moments */
function formatMomentDate(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

/** At most this many thumbnails are shown before the “+N” overflow tile */
const MAX_PHOTO_THUMBNAILS = 3;

/**
 * Life event detail — a personal archive page, not a feed post. The content
 * hierarchy is title → story → related photos → details → linked Moments;
 * photos are optional thumbnails and never reserve a hero-sized empty box.
 */
export function LifeEventDetailScreen({ eventId }: LifeEventDetailScreenProps) {
  const { t } = useI18n();
  // Picking Delete in the menu is the destructive trigger — medium thud.
  const haptic = useHaptic();
  const theme = useTheme();
  const { width: windowWidth } = useWindowDimensions();
  const preview = useMosaicImagePreview();
  const event = findLifeEvent(eventId);

  if (!event) {
    return (
      <MosaicScreen>
        <MosaicScreenHeader
          title={t('lifeEvents.detail.title')}
          onBack={() => router.back()}
        />
        <View className="flex-1 items-center justify-center px-page">
          <MosaicText variant="body" tone="text-muted">
            {t('lifeEvents.detail.notFound')}
          </MosaicText>
        </View>
      </MosaicScreen>
    );
  }

  const category = getLifeEventCategory(event.category);
  const photos = event.photos ?? [];
  const visiblePhotos = photos.slice(0, MAX_PHOTO_THUMBNAILS);
  const remainingPhotos = photos.length - visiblePhotos.length;
  // Three equal thumbnails across the content width: 18px gutters + 8px gaps
  const thumbnailSize = Math.floor(
    (windowWidth - 18 * 2 - 8 * (MAX_PHOTO_THUMBNAILS - 1)) /
      MAX_PHOTO_THUMBNAILS,
  );
  // Long-form story text reads better with a relaxed line height (≈1.7)
  const storyLineHeight = Math.round(theme.typography.body.fontSize * 1.7);

  const handleEdit = () => {
    router.push({
      pathname: '/me/life-events/new',
      params: { id: event.id },
    });
  };

  const handleDuplicate = () => {
    // TODO: duplicate the event once the archive store lands
    console.log('duplicate life event:', event.id);
  };

  const handleDelete = () => {
    haptic('medium');
    Alert.alert(
      t('lifeEvents.detail.deleteTitle'),
      t('lifeEvents.detail.deleteMessage'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.delete'),
          style: 'destructive',
          onPress: () => {
            // TODO: remove from the archive store once persistence lands
            router.back();
          },
        },
      ],
    );
  };

  const openPreview = (index: number) => {
    preview.open(
      photos.map((uri) => ({ uri })),
      index,
    );
  };

  return (
    <MosaicScreen>
      <MosaicScreenHeader
        title={t('lifeEvents.detail.title')}
        onBack={() => router.back()}
        actions={[
          // A single overflow menu keeps destructive actions off the page.
          {
            type: 'node',
            key: 'more',
            content: (
              <MosaicMenu
                trigger={
                  <MosaicPressable
                    accessibilityLabel={t('common.more')}
                    className="h-11 w-11 items-center justify-center overflow-hidden rounded-full"
                  >
                    <MosaicGlass
                      className={glassSurfaceClassName}
                      style={glassRimStyle}
                    />
                    <MosaicIcon as={MoreHorizontal} size="md" tone="text" />
                  </MosaicPressable>
                }
              >
                <MosaicMenuItem id="edit" icon="pencil" onPress={handleEdit}>
                  {t('lifeEvents.detail.edit')}
                </MosaicMenuItem>
                <MosaicMenuItem
                  id="duplicate"
                  icon="doc.on.doc"
                  onPress={handleDuplicate}
                >
                  {t('lifeEvents.detail.duplicate')}
                </MosaicMenuItem>
                <MosaicMenuSeparator />
                <MosaicMenuItem
                  id="delete"
                  icon="trash"
                  destructive
                  onPress={handleDelete}
                >
                  {t('lifeEvents.detail.delete')}
                </MosaicMenuItem>
              </MosaicMenu>
            ),
          },
        ]}
      />

      <MosaicScrollView
        className="flex-1"
        contentContainerClassName="px-page pb-10"
        showsVerticalScrollIndicator={false}
      >
        {/* Identity: category, title, then the date — the title is the hero */}
        <View className="flex-row items-center gap-1.5">
          <MosaicIcon as={category.icon} size="sm" tone="primary" />
          <MosaicText variant="caption" tone="primary" weight="600">
            {t(category.labelKey)}
          </MosaicText>
        </View>

        <MosaicText variant="display" weight="700" className="mt-2">
          {event.title}
        </MosaicText>

        <View className="mt-4 flex-row flex-wrap items-center gap-2">
          <MosaicText variant="caption" tone="text-muted">
            {formatLifeEventDate(event.date, t)}
          </MosaicText>
          {event.location ? (
            <>
              <View className="h-1 w-1 rounded-full bg-border" />
              <View className="flex-row items-center gap-1">
                <MosaicIcon as={MapPin} size="xs" tone="text-muted" />
                <MosaicText variant="caption" tone="text-muted">
                  {event.location}
                </MosaicText>
              </View>
            </>
          ) : null}
          {event.status === 'ongoing' && (
            <View className="rounded-full bg-primary-muted px-2 py-0.5">
              <MosaicText variant="tiny" tone="primary" weight="600">
                {t('lifeEvents.status.ongoing')}
              </MosaicText>
            </View>
          )}
        </View>

        {/* Story: body copy, full length, never truncated */}
        {event.description ? (
          <View className="mt-8">
            <MosaicText variant="body" weight="600">
              {t('lifeEvents.detail.story')}
            </MosaicText>

            {event.description
              .split('\n')
              .filter((paragraph) => paragraph.trim().length > 0)
              .map((paragraph, index) => (
                <MosaicText
                  key={`paragraph-${index}`}
                  variant="body"
                  className="mt-3"
                  style={{ lineHeight: storyLineHeight }}
                >
                  {paragraph}
                </MosaicText>
              ))}
          </View>
        ) : null}

        {/* Related photos: compact thumbnails, no empty hero container */}
        <View className="mt-8">
          <View className="flex-row items-center justify-between">
            <MosaicText variant="body" weight="600">
              {t('lifeEvents.photos.related')}
            </MosaicText>
            {photos.length > 0 && (
              <MosaicText variant="tiny" tone="text-muted">
                {t('lifeEvents.photos.count', { count: photos.length })}
              </MosaicText>
            )}
          </View>

          {photos.length > 0 ? (
            <View className="mt-3 flex-row gap-2">
              {visiblePhotos.map((uri, index) => {
                const isOverflowTile =
                  index === visiblePhotos.length - 1 && remainingPhotos > 0;

                return (
                  <View
                    key={`${uri}-${index}`}
                    style={{ width: thumbnailSize, height: thumbnailSize }}
                  >
                    <MosaicImage
                      source={{ uri }}
                      width={thumbnailSize}
                      height={thumbnailSize}
                      radius="md"
                      onPress={() => openPreview(index)}
                    />
                    {isOverflowTile && (
                      <MosaicPressable
                        onPress={() => openPreview(index)}
                        className="absolute inset-0 items-center justify-center rounded-md bg-black/40"
                      >
                        <MosaicText
                          variant="title"
                          tone="primary-foreground"
                          weight="600"
                        >
                          +{remainingPhotos}
                        </MosaicText>
                      </MosaicPressable>
                    )}
                  </View>
                );
              })}
            </View>
          ) : (
            // No photos: a solid, clearly tappable card that takes the user
            // straight to the edit screen where photos are actually managed.
            <MosaicPressable
              onPress={handleEdit}
              haptic="selection"
              accessibilityLabel={t('lifeEvents.photos.add')}
              className="mt-3 flex-row items-center gap-3 rounded-2xl border border-border bg-surface px-4 py-3.5"
            >
              <View className="h-10 w-10 items-center justify-center rounded-full bg-primary-muted">
                <MosaicIcon as={ImagePlus} size="sm" tone="primary-strong" />
              </View>
              <View className="min-w-0 flex-1">
                <MosaicText variant="caption" weight="600">
                  {t('lifeEvents.photos.add')}
                </MosaicText>
                <MosaicText
                  variant="caption"
                  tone="text-muted"
                  className="mt-0.5"
                >
                  {t('lifeEvents.photos.empty')}
                </MosaicText>
              </View>
              <MosaicIcon
                as={ChevronRight}
                size="sm"
                className="text-text-subtle"
              />
            </MosaicPressable>
          )}
        </View>

        {/* Related records: calm, flat list that aggregates the event's moments */}
        {event.moments?.length ? (
          <View className="mt-8">
            <View className="flex-row items-center justify-between">
              <MosaicText variant="body" weight="600">
                {t('lifeEvents.detail.relatedRecords')}
              </MosaicText>
              <MosaicPressable
                onPress={() => {
                  // TODO: navigate to the filtered Moment list
                  console.log('view all moments of:', event.id);
                }}
                className="flex-row items-center gap-0.5"
              >
                <MosaicText variant="caption" tone="primary" weight="500">
                  {t('lifeEvents.detail.viewAll')}
                </MosaicText>
                <MosaicIcon as={ChevronRight} size="xs" tone="primary" />
              </MosaicPressable>
            </View>

            <MosaicCard
              padded="none"
              elevation="flat"
              radius="lg"
              className="mt-3"
            >
              <MosaicList>
                {event.moments.map((moment) => (
                  <MosaicListRow
                    key={moment.id}
                    icon={CalendarDays}
                    title={moment.title}
                    subtitle={formatMomentDate(moment.date)}
                    onPress={() => {
                      // TODO: navigate to the linked Moment detail
                      console.log('linked moment:', moment.id);
                    }}
                  />
                ))}
              </MosaicList>
            </MosaicCard>
          </View>
        ) : null}
      </MosaicScrollView>

      <MosaicImagePreview {...preview} />
    </MosaicScreen>
  );
}
