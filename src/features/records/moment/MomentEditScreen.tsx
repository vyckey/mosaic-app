import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { router, usePreventRemove } from 'expo-router';
import { Check, Clock, ImagePlus, MapPin, Smile, X } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Alert, Keyboard, View } from 'react-native';

import {
  MosaicButton,
  MosaicDateTimePicker,
  MosaicDialog,
  MosaicEmojiPickerModal,
  MosaicIcon,
  MosaicImage,
  MosaicPressable,
  MosaicScreen,
  MosaicScreenHeader,
  MosaicScrollView,
  MosaicSheet,
  MosaicTagsEditor,
  MosaicText,
  MosaicTextArea,
} from '@/components/mosaic';
import { Icon } from '@/components/ui/icon';
import type { EmojiValue } from '@/constants/emojis';
import { useHaptic } from '@/hooks/use-haptic';
import { useI18n } from '@/i18n/useI18n';

import { formatRecordedAt } from './format';
import type { MomentLocation, MomentRecord } from './types';

const MAX_PHOTOS = 9;

const uuidV4 = () =>
  'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });

/**
 * Reject a promise after `timeoutMs` and always clear the timer, so a fast
 * success never leaves a dangling timeout behind (which a plain Promise.race
 * with an inline setTimeout does).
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

export function MomentEditScreen() {
  const { t } = useI18n();
  const haptic = useHaptic();
  // Async pickers/location must not update state or show alerts after the
  // user has navigated away from this screen.
  const mountedRef = useRef(true);
  // Synchronous guard: rapid double taps on Publish must only pop once.
  const publishingRef = useRef(false);
  // Null until the user explicitly picks a custom time; publishing falls back
  // to the current instant while the row shows a placeholder.
  const [recordedAt, setRecordedAt] = useState<Date | null>(null);
  const [pickerVisible, setPickerVisible] = useState(false);
  /** Wheel edits stay local until the sheet is confirmed. */
  const [draftRecordedAt, setDraftRecordedAt] = useState(() => new Date());
  const [tags, setTags] = useState<string[]>([]);
  const [emoji, setEmoji] = useState<EmojiValue | null>(null);
  const [emojiPickerVisible, setEmojiPickerVisible] = useState(false);
  const [text, setText] = useState('');
  const [photos, setPhotos] = useState<ImagePicker.ImagePickerAsset[]>([]);
  const [sourceVisible, setSourceVisible] = useState(false);
  const [location, setLocation] = useState<MomentLocation | null>(null);
  const [locating, setLocating] = useState(false);
  const [leaveDialogVisible, setLeaveDialogVisible] = useState(false);
  // Set once the user chooses discard/save-draft or publishes, so the
  // remove-prevention hook lets the navigation through on the next pass.
  const [allowLeave, setAllowLeave] = useState(false);
  const repeatLeaveRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const canPublish = text.trim().length > 0 || photos.length > 0;
  // Any configured field counts as unsaved content worth confirming on back.
  const hasContent =
    canPublish ||
    tags.length > 0 ||
    emoji !== null ||
    location !== null ||
    recordedAt !== null;

  const disablePrevention = usePreventRemove(
    hasContent && !allowLeave,
    ({ repeat }) => {
      repeatLeaveRef.current = repeat;
      setLeaveDialogVisible(true);
    },
  );

  const appendPhotos = (assets: ImagePicker.ImagePickerAsset[]) => {
    setPhotos((prev) => [...prev, ...assets].slice(0, MAX_PHOTOS));
  };

  const handleCamera = async () => {
    setSourceVisible(false);
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!mountedRef.current) return;
      if (!permission.granted) {
        Alert.alert(t('moment.cameraDenied'), t('moment.cameraDeniedDesc'));
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        quality: 0.7,
      });
      if (mountedRef.current && !result.canceled) {
        appendPhotos(result.assets);
      }
    } catch (error) {
      console.warn('camera failed:', error);
      if (mountedRef.current) {
        Alert.alert(t('moment.cameraFailed'), t('moment.cameraFailedDesc'));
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
        appendPhotos(result.assets);
      }
    } catch (error) {
      console.warn('library picker failed:', error);
      if (mountedRef.current) {
        Alert.alert(t('moment.libraryFailed'), t('moment.libraryFailedDesc'));
      }
    }
  };

  const handleConfirm = () => {
    setRecordedAt(draftRecordedAt);
    setPickerVisible(false);
  };

  const handleLocation = async () => {
    if (locating) return;
    Keyboard.dismiss();
    setLocating(true);
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!mountedRef.current) return;
      if (!permission.granted) {
        Alert.alert(t('moment.locationDenied'), t('moment.locationDeniedDesc'));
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
      setLocation({
        longitude: coords.longitude,
        latitude: coords.latitude,
        source: 'GPS',
        accuracy_meters: coords.accuracy ?? undefined,
        altitude: coords.altitude ?? undefined,
        altitude_accuracy_meters: coords.altitudeAccuracy ?? undefined,
        captured_at: new Date().toISOString(),
        address: name,
        country_code: place?.isoCountryCode ?? undefined,
        admin_area: place?.region ?? undefined,
        city: place?.city ?? undefined,
        district: place?.district ?? undefined,
      });
    } catch (error) {
      console.warn('location failed:', error);
      if (mountedRef.current) {
        Alert.alert(t('moment.locationFailed'), t('moment.locationFailedDesc'));
      }
    } finally {
      if (mountedRef.current) setLocating(false);
    }
  };

  const buildRecord = (): MomentRecord => {
    const now = new Date().toISOString();

    return {
      record_id: uuidV4(),
      type: 'moment',
      subtype: 'moment',
      source: 'USER',
      content: {
        text: text.trim(),
        emoji: emoji?.emoji ?? '',
        media_ids: [],
      },
      location: location ?? undefined,
      tags: tags.map((name, index) => ({
        id: String(index + 1),
        name,
        source: 'USER',
      })),
      recorded_at: (recordedAt ?? new Date()).toISOString(),
      created_at: now,
      updated_at: now,
    };
  };

  const handlePublish = () => {
    if (!canPublish || publishingRef.current) return;
    publishingRef.current = true;
    haptic('medium');
    Keyboard.dismiss();
    const record = buildRecord();
    console.log('publish moment:', {
      record,
      localMediaUris: photos.map((photo) => photo.uri),
    });
    setAllowLeave(true);
    disablePrevention();
    router.back();
  };

  const handleLeaveWithConfirm = (saveAsDraft: boolean) => {
    setLeaveDialogVisible(false);
    setAllowLeave(true);
    haptic('medium');
    if (saveAsDraft) {
      const record = buildRecord();
      console.log('save moment draft:', {
        record,
        localMediaUris: photos.map((photo) => photo.uri),
      });
    }
    repeatLeaveRef.current?.();
  };

  return (
    <MosaicScreen>
      <MosaicScreenHeader
        title={t('moment.editTitle')}
        onBack={() => router.back()}
        actions={[
          {
            type: 'icon',
            icon: Check,
            accessibilityLabel: t('moment.publish'),
            disabled: !canPublish,
            onPress: handlePublish,
          },
        ]}
      />

      <MosaicScrollView
        className="flex-1"
        contentContainerClassName="px-page pb-10"
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        automaticallyAdjustKeyboardInsets
      >
        <View className="mt-3 flex-row items-center gap-2.5">
          <MosaicPressable
            onPress={() => {
              Keyboard.dismiss();
              setDraftRecordedAt(recordedAt ?? new Date());
              setPickerVisible(true);
            }}
            hitSlop={{ top: 8, bottom: 8 }}
            className="flex-row items-center pr-2"
          >
            <Icon as={Clock} size="sm" className="text-text-muted" />
            <MosaicText variant="body" tone="text-muted" className="ml-1.5">
              {recordedAt
                ? formatRecordedAt(recordedAt)
                : t('moment.recordedAtPlaceholder')}
            </MosaicText>
          </MosaicPressable>

          <MosaicPressable
            onPress={() => {
              Keyboard.dismiss();
              setEmojiPickerVisible(true);
            }}
            hitSlop={{ top: 8, bottom: 8 }}
            className="flex-row items-center gap-1 self-start pr-1"
          >
            {emoji ? (
              <>
                <MosaicText variant="body">{emoji.emoji}</MosaicText>
                <MosaicText variant="body" tone="text-muted">
                  {emoji.label}
                </MosaicText>
              </>
            ) : (
              <>
                <MosaicIcon as={Smile} size="sm" tone="text-muted" />
                <MosaicText variant="body" tone="text-muted">
                  {t('moment.selectEmoji')}
                </MosaicText>
              </>
            )}
          </MosaicPressable>
        </View>

        <MosaicTagsEditor value={tags} onChange={setTags} className="mt-5" />

        <MosaicTextArea
          value={text}
          onChangeText={setText}
          placeholder={t('moment.placeholder')}
          containerClassName="mt-5"
        />

        <MosaicText variant="tiny" tone="text-muted" className="mb-2 mt-5">
          {t('moment.photos')} {photos.length}/{MAX_PHOTOS}
        </MosaicText>

        <View className="flex-row flex-wrap gap-2.5">
          {photos.map((photo, index) => (
            <View
              // The index keeps duplicate selections (same asset picked
              // twice) from colliding on the same React key.
              key={`${photo.assetId ?? photo.uri}-${index}`}
              className="h-32 w-32 overflow-hidden rounded-sm"
            >
              <MosaicImage source={{ uri: photo.uri }} />
              <MosaicPressable
                onPress={() =>
                  setPhotos((prev) => prev.filter((_, i) => i !== index))
                }
                hitSlop={6}
                accessibilityLabel={t('moment.removePhoto')}
                className="absolute right-1 top-1 h-6 w-6 items-center justify-center rounded-full bg-surface"
              >
                <Icon as={X} size="2xs" className="text-text" />
              </MosaicPressable>
            </View>
          ))}

          {photos.length < MAX_PHOTOS && (
            <MosaicPressable
              onPress={() => {
                Keyboard.dismiss();
                setSourceVisible(true);
              }}
              accessibilityLabel={t('moment.addPhoto')}
              className="h-32 w-32 items-center justify-center rounded-sm border border-dashed border-border bg-surface"
            >
              <Icon as={ImagePlus} size="2xl" className="text-text-muted" />
            </MosaicPressable>
          )}
        </View>

        {/* Keep the location row and its clear action as siblings: nesting a
            pressable inside another makes the inner hit target ambiguous for
            accessibility and on Android. */}
        <View className="mt-5 flex-row items-center self-start">
          {location ? (
            <>
              <Icon as={MapPin} size="sm" className="text-primary" />
              <MosaicText variant="caption" tone="text" className="ml-1.5">
                {location.address ?? t('moment.addLocation')}
              </MosaicText>
              <MosaicPressable
                onPress={() => setLocation(null)}
                hitSlop={8}
                accessibilityLabel={t('moment.removeLocation')}
                className="ml-1 h-6 w-6 items-center justify-center"
              >
                <Icon as={X} size="2xs" className="text-text-muted" />
              </MosaicPressable>
            </>
          ) : (
            <MosaicPressable
              onPress={handleLocation}
              disabled={locating}
              hitSlop={{ top: 8, bottom: 8 }}
              accessibilityLabel={t('moment.addLocation')}
              className="flex-row items-center pr-2"
            >
              <Icon as={MapPin} size="sm" className="text-text-muted" />
              <MosaicText
                variant="caption"
                tone="text-muted"
                className="ml-1.5"
              >
                {locating ? t('moment.locating') : t('moment.addLocation')}
              </MosaicText>
            </MosaicPressable>
          )}
        </View>
      </MosaicScrollView>

      {/* Date-time wheel in a centred dialog: the whole choice is visible at
          once and the recorded time only changes on confirm. */}
      <MosaicDialog
        visible={pickerVisible}
        onClose={() => setPickerVisible(false)}
        onConfirm={handleConfirm}
        title={t('moment.recordedAt')}
      >
        <MosaicDateTimePicker
          value={draftRecordedAt}
          mode="datetime"
          // minuteInterval={5}
          hourCycle="24h"
          onChange={setDraftRecordedAt}
        />
      </MosaicDialog>

      <MosaicEmojiPickerModal
        visible={emojiPickerVisible}
        value={emoji?.emoji ?? null}
        onChange={setEmoji}
        onClose={() => setEmojiPickerVisible(false)}
        maxWidth="90%"
      />

      <MosaicSheet
        visible={sourceVisible}
        onClose={() => setSourceVisible(false)}
        title={t('moment.addPhoto')}
      >
        <MosaicButton
          variant="primary"
          className="mb-2.5 w-full"
          onPress={handleCamera}
        >
          {t('moment.takePhoto')}
        </MosaicButton>
        <MosaicButton
          variant="secondary"
          className="w-full"
          onPress={handleLibrary}
        >
          {t('moment.chooseFromLibrary')}
        </MosaicButton>
      </MosaicSheet>

      <MosaicDialog
        visible={leaveDialogVisible}
        onClose={() => setLeaveDialogVisible(false)}
        title={t('moment.leaveTitle')}
        footer={() => (
          <View className="flex-row gap-2.5">
            <MosaicButton
              variant="secondary"
              className="flex-1"
              onPress={() => handleLeaveWithConfirm(false)}
            >
              {t('moment.discardDraft')}
            </MosaicButton>
            <MosaicButton
              variant="primary"
              className="flex-1"
              onPress={() => handleLeaveWithConfirm(true)}
            >
              {t('moment.saveDraft')}
            </MosaicButton>
          </View>
        )}
      >
        <MosaicText variant="body" tone="text-muted" className="text-center">
          {t('moment.leaveDesc')}
        </MosaicText>
      </MosaicDialog>
    </MosaicScreen>
  );
}
