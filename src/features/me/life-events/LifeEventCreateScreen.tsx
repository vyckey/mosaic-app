import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { router, useLocalSearchParams } from 'expo-router';
import {
  Check,
  ChevronRight,
  ImagePlus,
  Link2,
  MapPin,
  X,
} from 'lucide-react-native';
import type { ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import { Alert, Keyboard, View } from 'react-native';

import {
  MosaicButton,
  MosaicCard,
  MosaicChipGroup,
  MosaicDateTimePicker,
  MosaicDialog,
  MosaicIcon,
  MosaicImage,
  MosaicInput,
  MosaicList,
  MosaicListRow,
  MosaicPressable,
  MosaicScreen,
  MosaicScreenHeader,
  MosaicScrollView,
  MosaicSheet,
  MosaicText,
  MosaicTextArea,
} from '@/components/mosaic';
import { mockMosaicRecords } from '@/features/records/mock';
import { useHaptic } from '@/hooks/use-haptic';
import { useI18n } from '@/i18n/useI18n';

import { lifeEventCategories } from './categories';
import { formatLifeEventDate } from './format';
import { findLifeEvent } from './mock';
import type {
  LifeEventCategoryId,
  LifeEventDatePrecision,
  LifeEventMoment,
  LifeEventStatus,
} from './types';

const MAX_PHOTOS = 9;

const pad2 = (value: number) => String(value).padStart(2, '0');

/** `2026-10-01` label for moment picker rows */
function formatMomentDate(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(
    date.getDate(),
  )}`;
}

/** Candidate Moment records that can be linked to a life event. */
const linkedMomentOptions: LifeEventMoment[] = mockMosaicRecords.flatMap(
  (record) =>
    record.type === 'moment'
      ? [
          {
            id: record.id,
            title: record.content?.trim() || record.typeLabel,
            date: record.time,
          },
        ]
      : [],
);

/**
 * Reject a promise after `timeoutMs` and always clear the timer, so a fast
 * success never leaves a dangling timeout behind.
 */
function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  timeoutMessage: string,
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(timeoutMessage)), timeoutMs);
  });
  return Promise.race([promise, timeout]).finally(() => {
    if (timer !== undefined) clearTimeout(timer);
  });
}

/** Small form label with an optional required marker */
function FieldLabel({
  children,
  required = false,
}: {
  children: ReactNode;
  required?: boolean;
}) {
  return (
    <View className="flex-row items-center gap-1">
      <MosaicText variant="caption" weight="600">
        {children}
      </MosaicText>
      {required && (
        <MosaicText variant="caption" tone="danger">
          *
        </MosaicText>
      )}
    </View>
  );
}

/** Pill-shaped select control matching the MosaicInput field geometry. */
function PickerField({
  value,
  onPress,
  accessibilityLabel,
}: {
  value: string;
  onPress: () => void;
  accessibilityLabel?: string;
}) {
  return (
    <MosaicPressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      className="h-control flex-row items-center justify-between gap-2 rounded-full border border-border bg-surface px-4"
    >
      <MosaicText variant="body" numberOfLines={1} className="min-w-0 flex-1">
        {value}
      </MosaicText>
      <MosaicIcon as={ChevronRight} size="sm" tone="text-muted" />
    </MosaicPressable>
  );
}

/**
 * Add / edit Life Event form (prototype).
 *
 * The date section honours real-world date precision: year only, year+month,
 * full date, or an approximate year range — the form never forces a fake day.
 * Saving currently walks back; persistence lands with the archive store.
 */
export function LifeEventCreateScreen() {
  const { t } = useI18n();
  const { id } = useLocalSearchParams<{ id?: string }>();
  // Saving the event is a commit, so the save tap gets the heavier thud.
  const haptic = useHaptic();
  const existing = id ? findLifeEvent(id) : undefined;
  const today = new Date();

  // Async pickers/location must not update state or show alerts after the
  // user has navigated away from this screen.
  const mountedRef = useRef(true);

  const [category, setCategory] = useState<LifeEventCategoryId>(
    existing?.category ?? 'other',
  );
  const [title, setTitle] = useState(existing?.title ?? '');
  const [nameError, setNameError] = useState<string | null>(null);

  const [precision, setPrecision] = useState<LifeEventDatePrecision>(
    existing?.date.precision ?? 'month',
  );
  const [date, setDate] = useState(
    () =>
      new Date(
        existing?.date.year ?? today.getFullYear(),
        (existing?.date.month ?? today.getMonth() + 1) - 1,
        existing?.date.day ?? today.getDate(),
      ),
  );
  const [endDate, setEndDate] = useState(
    () =>
      new Date(
        existing?.date.endYear ?? existing?.date.year ?? today.getFullYear(),
        (existing?.date.month ?? today.getMonth() + 1) - 1,
        existing?.date.day ?? today.getDate(),
      ),
  );
  const [pickerField, setPickerField] = useState<'date' | 'endDate' | null>(
    null,
  );
  const [draftDate, setDraftDate] = useState(date);
  const [draftEndDate, setDraftEndDate] = useState(endDate);

  const [description, setDescription] = useState(existing?.description ?? '');
  const [status, setStatus] = useState<LifeEventStatus>(
    existing?.status ?? 'past',
  );

  const [photos, setPhotos] = useState<string[]>(existing?.photos ?? []);
  const [sourceVisible, setSourceVisible] = useState(false);
  const [location, setLocation] = useState<string | null>(
    existing?.location ?? null,
  );
  const [locating, setLocating] = useState(false);

  const existingMoments = existing?.moments ?? [];
  const momentOptions: LifeEventMoment[] =
    existingMoments.length > 0
      ? [
          ...existingMoments,
          ...linkedMomentOptions.filter(
            (option) =>
              !existingMoments.some((moment) => moment.id === option.id),
          ),
        ]
      : linkedMomentOptions;
  const [selectedMoments, setSelectedMoments] =
    useState<LifeEventMoment[]>(existingMoments);
  const [momentsSheetVisible, setMomentsSheetVisible] = useState(false);
  const [draftMomentIds, setDraftMomentIds] = useState<string[]>([]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const needsMonth = precision === 'month' || precision === 'day';
  const needsDay = precision === 'day';

  const categoryOptions = lifeEventCategories.map((item) => ({
    value: item.id as string,
    label: t(item.labelKey),
  }));

  const precisionOptions = [
    { value: 'year', label: t('lifeEvents.create.precision.year') },
    { value: 'month', label: t('lifeEvents.create.precision.month') },
    { value: 'day', label: t('lifeEvents.create.precision.day') },
    { value: 'range', label: t('lifeEvents.create.precision.range') },
  ];

  const statusOptions = [
    { value: 'past', label: t('lifeEvents.status.past') },
    { value: 'ongoing', label: t('lifeEvents.status.ongoing') },
  ];

  const formatSelectedDate = () =>
    formatLifeEventDate(
      {
        precision,
        year: date.getFullYear(),
        month: needsMonth ? date.getMonth() + 1 : undefined,
        day: needsDay ? date.getDate() : undefined,
        endYear: precision === 'range' ? endDate.getFullYear() : undefined,
      },
      t,
    );

  const formatYear = (value: Date) =>
    formatLifeEventDate({ precision: 'year', year: value.getFullYear() }, t);

  const openDatePicker = (field: 'date' | 'endDate') => {
    Keyboard.dismiss();
    if (field === 'date') {
      setDraftDate(date);
      setDraftEndDate(endDate);
    } else {
      setDraftEndDate(endDate.getTime() < date.getTime() ? date : endDate);
    }
    setPickerField(field);
  };

  const confirmDatePicker = () => {
    if (pickerField === 'date') {
      setDate(draftDate);
      if (draftDate.getTime() > endDate.getTime()) {
        setEndDate(draftDate);
      }
    } else if (pickerField === 'endDate') {
      setEndDate(draftEndDate);
    }
    setPickerField(null);
  };

  const appendPhotos = (uris: string[]) => {
    setPhotos((prev) => [...prev, ...uris].slice(0, MAX_PHOTOS));
  };

  const handleCamera = async () => {
    setSourceVisible(false);
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!mountedRef.current) return;
      if (!permission.granted) {
        Alert.alert(
          t('lifeEvents.photos.cameraDenied'),
          t('lifeEvents.photos.cameraDeniedDesc'),
        );
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        quality: 0.7,
      });
      if (mountedRef.current && !result.canceled) {
        appendPhotos(result.assets.map((asset) => asset.uri));
      }
    } catch (error) {
      console.warn('camera failed:', error);
      if (mountedRef.current) {
        Alert.alert(
          t('lifeEvents.photos.cameraFailed'),
          t('lifeEvents.photos.cameraFailedDesc'),
        );
      }
    }
  };

  const handleLibrary = async () => {
    setSourceVisible(false);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        selectionLimit: MAX_PHOTOS - photos.length,
        quality: 0.7,
      });
      if (mountedRef.current && !result.canceled) {
        appendPhotos(result.assets.map((asset) => asset.uri));
      }
    } catch (error) {
      console.warn('library picker failed:', error);
      if (mountedRef.current) {
        Alert.alert(
          t('lifeEvents.photos.libraryFailed'),
          t('lifeEvents.photos.libraryFailedDesc'),
        );
      }
    }
  };

  const handleLocation = async () => {
    if (locating) return;
    Keyboard.dismiss();
    setLocating(true);
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!mountedRef.current) return;
      if (!permission.granted) {
        Alert.alert(
          t('lifeEvents.location.denied'),
          t('lifeEvents.location.deniedDesc'),
        );
        return;
      }
      const position = await withTimeout(
        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
        15000,
        'LOCATION_TIMEOUT',
      );
      if (!mountedRef.current) return;
      const coords = position.coords;
      let name = `${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)}`;
      let place: Location.LocationGeocodedAddress | null = null;
      try {
        place = await withTimeout(
          Location.reverseGeocodeAsync({
            latitude: coords.latitude,
            longitude: coords.longitude,
          }).then((places) => places[0] ?? null),
          5000,
          'GEOCODE_TIMEOUT',
        );
      } catch (error) {
        console.warn('reverse geocode failed:', error);
      }
      if (!mountedRef.current) return;
      if (place) {
        name =
          [place.city, place.district, place.street]
            .filter(Boolean)
            .join(' ') ||
          place.region ||
          place.name ||
          name;
      }
      setLocation(name);
    } catch (error) {
      console.warn('location failed:', error);
      if (mountedRef.current) {
        Alert.alert(
          t('lifeEvents.location.failed'),
          t('lifeEvents.location.failedDesc'),
        );
      }
    } finally {
      if (mountedRef.current) setLocating(false);
    }
  };

  const openMomentsPicker = () => {
    Keyboard.dismiss();
    setDraftMomentIds(selectedMoments.map((moment) => moment.id));
    setMomentsSheetVisible(true);
  };

  const toggleDraftMoment = (momentId: string) => {
    setDraftMomentIds((prev) =>
      prev.includes(momentId)
        ? prev.filter((item) => item !== momentId)
        : [...prev, momentId],
    );
  };

  const confirmMoments = () => {
    setSelectedMoments(
      momentOptions.filter((moment) => draftMomentIds.includes(moment.id)),
    );
    setMomentsSheetVisible(false);
  };

  const removeMoment = (momentId: string) => {
    setSelectedMoments((prev) =>
      prev.filter((moment) => moment.id !== momentId),
    );
  };

  const handleSave = () => {
    if (!title.trim()) {
      setNameError(t('lifeEvents.create.nameRequired'));
      return;
    }

    // Only a valid submission buzzes; a rejected form stays silent.
    haptic('medium');

    const year = String(date.getFullYear());
    const month = needsMonth ? String(date.getMonth() + 1) : undefined;
    const day = needsDay ? String(date.getDate()) : undefined;
    const endYear =
      precision === 'range' ? String(endDate.getFullYear()) : undefined;

    // TODO: persist the life event into the life archive store
    console.log('save life event', {
      id: existing?.id,
      title: title.trim(),
      category,
      precision,
      year,
      month,
      day,
      endYear,
      description,
      status,
      photos,
      location,
      moments: selectedMoments.map((moment) => moment.id),
    });

    router.back();
  };

  // Split the form into named sections so the layout below stays scannable.
  const pageHeader = (
    <View>
      <MosaicText variant="title" weight="700">
        {t('lifeEvents.create.heading')}
      </MosaicText>
      <MosaicText variant="caption" tone="text-muted" className="mt-1.5">
        {t('lifeEvents.create.subtitle')}
      </MosaicText>
    </View>
  );

  const typeSection = (
    <View className="gap-2.5">
      <FieldLabel>{t('lifeEvents.create.type')}</FieldLabel>
      <View className="-mx-page">
        <MosaicChipGroup
          scrollable
          className="px-page"
          options={categoryOptions}
          value={category}
          onChange={(value) => setCategory(value as LifeEventCategoryId)}
        />
      </View>
    </View>
  );

  const nameSection = (
    <View className="gap-2.5">
      <FieldLabel required>{t('lifeEvents.create.name')}</FieldLabel>
      <MosaicInput
        value={title}
        onChangeText={(value) => {
          setTitle(value);
          setNameError(null);
        }}
        placeholder={t('lifeEvents.create.namePlaceholder')}
        error={nameError}
      />
    </View>
  );

  const dateSection = (
    <View className="gap-2.5">
      <FieldLabel required>{t('lifeEvents.create.date')}</FieldLabel>
      <MosaicChipGroup
        options={precisionOptions}
        value={precision}
        onChange={(value) => setPrecision(value as LifeEventDatePrecision)}
      />

      {precision === 'range' ? (
        <View className="flex-row gap-2.5">
          <View className="flex-1 gap-1.5">
            <MosaicText variant="tiny" tone="text-muted" className="ml-1">
              {t('lifeEvents.create.startDate')}
            </MosaicText>
            <PickerField
              value={formatYear(date)}
              onPress={() => openDatePicker('date')}
              accessibilityLabel={t('lifeEvents.create.startDate')}
            />
          </View>
          <View className="flex-1 gap-1.5">
            <MosaicText variant="tiny" tone="text-muted" className="ml-1">
              {t('lifeEvents.create.endDate')}
            </MosaicText>
            <PickerField
              value={formatYear(endDate)}
              onPress={() => openDatePicker('endDate')}
              accessibilityLabel={t('lifeEvents.create.endDate')}
            />
          </View>
        </View>
      ) : (
        <PickerField
          value={formatSelectedDate()}
          onPress={() => openDatePicker('date')}
          accessibilityLabel={t('lifeEvents.create.date')}
        />
      )}
    </View>
  );

  const descriptionSection = (
    <View className="gap-2.5">
      <FieldLabel>{t('lifeEvents.create.description')}</FieldLabel>
      <MosaicCard padded="none" elevation="flat" radius="lg">
        <View className="px-4 py-3.5">
          <MosaicTextArea
            minHeight={110}
            value={description}
            onChangeText={setDescription}
            placeholder={t('lifeEvents.create.descriptionPlaceholder')}
          />
        </View>
      </MosaicCard>
    </View>
  );

  const photosSection = (
    <View className="gap-2.5">
      <View className="flex-row items-center justify-between">
        <MosaicText variant="caption" tone="text-muted">
          {t('lifeEvents.photos.title')}
        </MosaicText>
        <MosaicText variant="tiny" tone="text-muted">
          {photos.length}/{MAX_PHOTOS}
        </MosaicText>
      </View>

      <View className="flex-row flex-wrap gap-2.5">
        {photos.map((uri, index) => (
          <View
            key={`${uri}-${index}`}
            className="h-24 w-24 overflow-hidden rounded-md"
          >
            <MosaicImage source={{ uri }} />
            <MosaicPressable
              onPress={() =>
                setPhotos((prev) =>
                  prev.filter((_, indexToRemove) => indexToRemove !== index),
                )
              }
              hitSlop={6}
              accessibilityLabel={t('lifeEvents.photos.remove')}
              className="absolute right-1 top-1 h-5 w-5 items-center justify-center rounded-full bg-surface"
            >
              <MosaicIcon as={X} size="xs" tone="text" />
            </MosaicPressable>
          </View>
        ))}

        {photos.length < MAX_PHOTOS && (
          <MosaicPressable
            onPress={() => {
              Keyboard.dismiss();
              setSourceVisible(true);
            }}
            accessibilityLabel={t('lifeEvents.photos.add')}
            className="h-24 w-24 items-center justify-center rounded-md border border-dashed border-border bg-surface"
          >
            <MosaicIcon as={ImagePlus} size="lg" tone="text-muted" />
          </MosaicPressable>
        )}
      </View>
    </View>
  );

  const locationSection = location ? (
    <View className="h-control flex-row items-center gap-2 rounded-full border border-border bg-surface px-4">
      <MosaicIcon as={MapPin} size="sm" tone="primary" />
      <MosaicText variant="body" numberOfLines={1} className="min-w-0 flex-1">
        {location}
      </MosaicText>
      <MosaicPressable
        onPress={() => setLocation(null)}
        hitSlop={8}
        accessibilityLabel={t('lifeEvents.location.remove')}
        className="-mr-1 h-7 w-7 items-center justify-center"
      >
        <MosaicIcon as={X} size="xs" tone="text-muted" />
      </MosaicPressable>
    </View>
  ) : (
    <MosaicPressable
      onPress={handleLocation}
      accessibilityRole="button"
      accessibilityLabel={t('lifeEvents.location.add')}
      className="h-control flex-row items-center gap-2 rounded-full border border-border bg-surface px-4"
    >
      <MosaicIcon as={MapPin} size="sm" tone="text-muted" />
      <MosaicText
        variant="body"
        tone="text-muted"
        numberOfLines={1}
        className="min-w-0 flex-1"
      >
        {locating
          ? t('lifeEvents.location.locating')
          : t('lifeEvents.location.add')}
      </MosaicText>
      <MosaicIcon as={ChevronRight} size="sm" tone="text-muted" />
    </MosaicPressable>
  );

  const linkedRecordsSection = (
    <View
      className={[
        'overflow-hidden border border-border bg-surface',
        selectedMoments.length > 0 ? 'rounded-2xl' : 'rounded-full',
      ].join(' ')}
    >
      <MosaicPressable
        onPress={openMomentsPicker}
        accessibilityRole="button"
        accessibilityLabel={t('lifeEvents.create.selectRecords')}
        className="h-control flex-row items-center gap-2 px-4"
      >
        <MosaicIcon
          as={Link2}
          size="sm"
          tone={selectedMoments.length > 0 ? 'primary' : 'text-muted'}
        />
        <MosaicText variant="body" className="min-w-0 flex-1">
          {t('lifeEvents.create.linkRecords')}
        </MosaicText>
        {selectedMoments.length > 0 && (
          <MosaicText variant="caption" tone="text-muted">
            {t('lifeEvents.create.recordCount', {
              count: selectedMoments.length,
            })}
          </MosaicText>
        )}
        <MosaicIcon as={ChevronRight} size="sm" tone="text-muted" />
      </MosaicPressable>

      {selectedMoments.length > 0 && (
        <View className="border-t border-border">
          {selectedMoments.map((moment, index) => (
            <View
              key={moment.id}
              className={[
                'flex-row items-center gap-2 py-2.5 pl-4 pr-3',
                index > 0 ? 'border-t border-border-muted' : '',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              <View className="min-w-0 flex-1">
                <MosaicText variant="caption" weight="600" numberOfLines={1}>
                  {moment.title}
                </MosaicText>
                <MosaicText variant="tiny" tone="text-muted">
                  {formatMomentDate(moment.date)}
                </MosaicText>
              </View>
              <MosaicPressable
                onPress={() => removeMoment(moment.id)}
                hitSlop={8}
                accessibilityLabel={t('lifeEvents.create.removeRecord')}
                className="h-7 w-7 items-center justify-center"
              >
                <MosaicIcon as={X} size="xs" tone="text-muted" />
              </MosaicPressable>
            </View>
          ))}
        </View>
      )}
    </View>
  );

  const relatedInfoSection = (
    <View className="gap-3">
      <FieldLabel>{t('lifeEvents.create.related')}</FieldLabel>
      {photosSection}
      {locationSection}
      {linkedRecordsSection}
    </View>
  );

  const statusSection = (
    <View className="gap-2.5">
      <FieldLabel>{t('lifeEvents.create.status')}</FieldLabel>
      <MosaicChipGroup
        options={statusOptions}
        value={status}
        onChange={(value) => setStatus(value as LifeEventStatus)}
      />
    </View>
  );

  const dateDialog = (
    <MosaicDialog
      visible={pickerField !== null}
      onClose={() => setPickerField(null)}
      onConfirm={confirmDatePicker}
      title={
        pickerField === 'endDate'
          ? t('lifeEvents.create.endDate')
          : precision === 'range'
            ? t('lifeEvents.create.startDate')
            : t('lifeEvents.create.date')
      }
    >
      {pickerField === 'endDate' ? (
        <MosaicDateTimePicker
          mode="date"
          value={draftEndDate}
          minimumDate={date}
          onChange={setDraftEndDate}
        />
      ) : (
        <MosaicDateTimePicker
          mode="date"
          value={draftDate}
          onChange={(next) => {
            setDraftDate(next);
            if (next.getTime() > draftEndDate.getTime()) {
              setDraftEndDate(next);
            }
          }}
        />
      )}
    </MosaicDialog>
  );

  const photoSourceSheet = (
    <MosaicSheet
      visible={sourceVisible}
      onClose={() => setSourceVisible(false)}
      title={t('lifeEvents.photos.add')}
    >
      <MosaicButton
        variant="primary"
        className="mb-2.5 w-full"
        onPress={handleCamera}
      >
        {t('lifeEvents.photos.takePhoto')}
      </MosaicButton>
      <MosaicButton
        variant="secondary"
        className="w-full"
        onPress={handleLibrary}
      >
        {t('lifeEvents.photos.chooseFromLibrary')}
      </MosaicButton>
    </MosaicSheet>
  );

  const recordsSheet = (
    <MosaicSheet
      visible={momentsSheetVisible}
      onClose={() => setMomentsSheetVisible(false)}
      title={t('lifeEvents.create.linkRecords')}
      footer={
        <MosaicButton onPress={confirmMoments}>
          {t('common.confirm')}
        </MosaicButton>
      }
    >
      <MosaicList divided={false}>
        {momentOptions.map((moment) => {
          const selected = draftMomentIds.includes(moment.id);

          return (
            <MosaicListRow
              key={moment.id}
              title={moment.title}
              subtitle={formatMomentDate(moment.date)}
              selected={selected}
              chevron={false}
              onPress={() => toggleDraftMoment(moment.id)}
              trailing={
                selected ? (
                  <MosaicIcon as={Check} size="sm" tone="primary" />
                ) : null
              }
            />
          );
        })}
      </MosaicList>
    </MosaicSheet>
  );

  return (
    <MosaicScreen>
      <MosaicScreenHeader
        title={
          existing
            ? t('lifeEvents.create.editTitle')
            : t('lifeEvents.create.title')
        }
        onBack={() => router.back()}
        actions={[
          {
            type: 'icon',
            icon: Check,
            accessibilityLabel: t('common.save'),
            onPress: handleSave,
          },
        ]}
      />

      <MosaicScrollView
        className="flex-1"
        contentContainerClassName="gap-6 px-page pb-12"
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        {pageHeader}
        {typeSection}
        {nameSection}
        {dateSection}
        {descriptionSection}
        {relatedInfoSection}
        {statusSection}
      </MosaicScrollView>

      {dateDialog}
      {photoSourceSheet}
      {recordsSheet}
    </MosaicScreen>
  );
}
