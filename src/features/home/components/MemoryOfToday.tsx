import { useCallback, useEffect, useRef, useState } from 'react';
import {
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  ScrollView,
  useWindowDimensions,
  View,
} from 'react-native';

import {
  MosaicDivider,
  MosaicImage,
  MosaicPressable,
  MosaicSectionHeader,
  MosaicText,
} from '@/components/mosaic';
import { useI18n } from '@/i18n/useI18n';

import type {
  MemoryOfToday as MemoryOfTodayType,
  MemoryPhoto,
  MemoryRecord,
} from '../types';

const MAX_RECORDS = 3;
const PHOTO_HEIGHT = 220;
/** Horizontal page gutter around cards, used as the first-measure fallback */
const PAGE_GUTTER = 18;
/** Auto-advance cadence while the carousel is idle */
const AUTOPLAY_INTERVAL = 4000;
/** Idle delay before autoplay resumes after the user stops dragging */
const AUTOPLAY_RESUME_DELAY = 3000;

interface MemoryOfTodayProps {
  memory: MemoryOfTodayType;
  onPress?: (record: MemoryRecord) => void;
  /** Opens the archive of every "on this day" memory. */
  onViewAll?: () => void;
}

interface MemoryRecordTextProps {
  record: MemoryRecord;
  /** Hero record: full body without line clamps; type scale stays identical */
  detailed?: boolean;
  onPress?: (record: MemoryRecord) => void;
}

/** Map the stored 0–10 mood score to a compact emoji without showing the score. */
function getMoodEmoji(mood: string) {
  const score = Number.parseInt(mood, 10);
  if (Number.isNaN(score)) {
    return '😊';
  }
  if (score >= 8) {
    return '😊';
  }
  if (score >= 6) {
    return '🙂';
  }
  return '😐';
}

/**
 * Bottom line shared by hero and compact records. The card already establishes
 * the date, so the left side only keeps the relative year and clock time; the
 * mood emoji and captured place sit together on the right.
 */
function MemoryMeta({ record }: { record: MemoryRecord }) {
  const timestamp = [record.yearLabel, record.time].filter(Boolean).join(' ');

  return (
    <View className="mt-2 flex-row items-center justify-start gap-3">
      <MosaicText
        variant="tiny"
        tone="text-muted"
        numberOfLines={1}
        className="shrink"
      >
        {timestamp}
      </MosaicText>
      {record.location && (
        <MosaicText variant="caption" tone="text-muted" numberOfLines={1}>
          📍 {record.location}
        </MosaicText>
      )}
    </View>
  );
}

/**
 * Page-width photo carousel of the hero record. Swiping uses native paging;
 * when idle the carousel advances by itself and loops back to the first photo.
 * A counter keeps the position visible over bright photos. Autoplay pauses
 * while the user drags and resumes after a short idle delay.
 */
function MemoryPhotoCarousel({ photos }: { photos: MemoryPhoto[] }) {
  const { width: windowWidth } = useWindowDimensions();
  const [measuredWidth, setMeasuredWidth] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const scrollRef = useRef<ScrollView>(null);
  // The autoplay tick reads the page from a ref so its interval closure is
  // never stale.
  const activeIndexRef = useRef(0);
  const autoplayTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const resumeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // True between a user drag and the moment autoplay is allowed to resume.
  const pausedByUser = useRef(false);

  // onLayout reports the exact card width; until then derive it from the
  // screen so the first frame is never a zero-width blank.
  const width = measuredWidth || Math.max(windowWidth - PAGE_GUTTER * 2, 0);

  // Append a clone of the first photo so advancing past the last real page
  // lands on a real page; it is then snapped back to page 0 without animation,
  // which makes the loop continuous instead of scrolling backwards.
  const pages = photos.length > 1 ? [...photos, photos[0]] : photos;

  const stopAutoplay = useCallback(() => {
    if (autoplayTimer.current) {
      clearInterval(autoplayTimer.current);
      autoplayTimer.current = null;
    }
    if (resumeTimer.current) {
      clearTimeout(resumeTimer.current);
      resumeTimer.current = null;
    }
  }, []);

  const scrollToPage = useCallback(
    (index: number, animated: boolean) => {
      if (width > 0) {
        scrollRef.current?.scrollTo({ x: index * width, animated });
      }
    },
    [width],
  );

  const startAutoplay = useCallback(() => {
    stopAutoplay();
    if (photos.length < 2 || width === 0) {
      return;
    }
    autoplayTimer.current = setInterval(() => {
      const next =
        activeIndexRef.current + 1 >= pages.length
          ? 0
          : activeIndexRef.current + 1;
      activeIndexRef.current = next;
      // The clone page shows the first photo, so the counter jumps to 1 as it
      // slides in instead of waiting for the snap-back.
      setActiveIndex(next >= photos.length ? 0 : next);
      scrollToPage(next, true);
    }, AUTOPLAY_INTERVAL);
  }, [pages.length, photos.length, scrollToPage, stopAutoplay, width]);

  /** Restart the idle timer after the user's interaction ends (once only). */
  const scheduleResume = useCallback(() => {
    if (!pausedByUser.current) {
      return;
    }
    if (resumeTimer.current) {
      clearTimeout(resumeTimer.current);
    }
    resumeTimer.current = setTimeout(() => {
      pausedByUser.current = false;
      startAutoplay();
    }, AUTOPLAY_RESUME_DELAY);
  }, [startAutoplay]);

  // (Re)start the loop when the measured width changes, keeping the current
  // page in view. Callers remount the carousel (via its key) when the hero
  // record changes, so there is no state to reset here.
  useEffect(() => {
    scrollToPage(activeIndexRef.current, false);
    startAutoplay();
    return stopAutoplay;
  }, [scrollToPage, startAutoplay, stopAutoplay]);

  const handleLayout = (event: LayoutChangeEvent) => {
    const nextWidth = event.nativeEvent.layout.width;
    if (nextWidth !== measuredWidth) {
      setMeasuredWidth(nextWidth);
    }
  };

  const handleScrollBeginDrag = () => {
    pausedByUser.current = true;
    stopAutoplay();
  };

  const handleMomentumEnd = (
    event: NativeSyntheticEvent<NativeScrollEvent>,
  ) => {
    if (width === 0) {
      return;
    }
    const rawIndex = Math.round(event.nativeEvent.contentOffset.x / width);

    if (rawIndex >= photos.length) {
      // Reached the cloned first page: jump to the real one without motion.
      activeIndexRef.current = 0;
      setActiveIndex(0);
      scrollToPage(0, false);
    } else {
      const nextIndex = Math.min(Math.max(rawIndex, 0), photos.length - 1);
      activeIndexRef.current = nextIndex;
      setActiveIndex(nextIndex);
    }

    scheduleResume();
  };

  return (
    <View onLayout={handleLayout}>
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScrollBeginDrag={handleScrollBeginDrag}
        onScrollEndDrag={scheduleResume}
        onMomentumScrollEnd={handleMomentumEnd}
      >
        {pages.map((photo, index) => (
          <MosaicImage
            key={`${photo.uri}-${index}`}
            source={{ uri: photo.uri }}
            width={width}
            height={PHOTO_HEIGHT}
            radius="md"
          />
        ))}
      </ScrollView>

      {photos.length > 1 && (
        <View className="absolute bottom-2 right-2 rounded-full bg-black/40 px-2 py-0.5">
          <MosaicText
            variant="tiny"
            tone="text"
            weight="500"
            className="text-white"
          >
            {activeIndex + 1}/{photos.length}
          </MosaicText>
        </View>
      )}
    </View>
  );
}

function MemoryRecordText({
  record,
  detailed = false,
  onPress,
}: MemoryRecordTextProps) {
  const body = (
    <>
      <MosaicText
        variant="body"
        weight="500"
        numberOfLines={detailed ? undefined : 1}
        className="leading-6"
      >
        {record.title}
      </MosaicText>
      <MosaicText
        variant="caption"
        tone="text-muted"
        numberOfLines={detailed ? undefined : 2}
        className="mt-0.5 leading-5"
      >
        {record.content}
      </MosaicText>
      <MemoryMeta record={record} />
    </>
  );

  return (
    <MosaicPressable
      onPress={() => onPress?.(record)}
      pressedOpacity={onPress ? undefined : 1}
      className={detailed ? 'pt-3 pb-1' : 'py-3'}
    >
      {body}
    </MosaicPressable>
  );
}

/**
 * On-this-day module: at most three records from previous years, newest first.
 * The first record is the hero and shows its photos as a page-width carousel;
 * the rest are text-only rows separated by hairlines. When the hero has no
 * photos it falls back to the compact text row, so the module never shows an
 * empty image stage.
 */
export function MemoryOfToday({
  memory,
  onPress,
  onViewAll,
}: MemoryOfTodayProps) {
  const { t } = useI18n();

  const records = memory.records.slice(0, MAX_RECORDS);
  const [first, ...rest] = records;

  if (!first) {
    return null;
  }

  const hasHeroPhoto = first.photos.length > 0;
  const compactRecords = hasHeroPhoto ? rest : records;

  return (
    <View>
      <MosaicSectionHeader
        title={t('home.memoryOfToday')}
        size="md"
        actionLabel={t('home.viewAll')}
        onAction={onViewAll}
        className="mb-3"
      />

      {hasHeroPhoto && (
        <>
          {/* Keyed by record id so a different hero starts from page 0. */}
          <MemoryPhotoCarousel key={first.id} photos={first.photos} />
          <MemoryRecordText record={first} detailed onPress={onPress} />
        </>
      )}

      {compactRecords.map((record, index) => {
        // With a hero, every compact row needs a divider; otherwise the
        // divider only separates rows (the header already separates the first).
        const needsDivider = hasHeroPhoto || index > 0;

        return (
          <View key={record.id}>
            {needsDivider && <MosaicDivider className="my-1" />}
            <MemoryRecordText record={record} onPress={onPress} />
          </View>
        );
      })}
    </View>
  );
}
