import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';

import {
  MosaicActionSheet,
  MosaicAvatar,
  MosaicListRow,
} from '@/components/mosaic';
import { useI18n } from '@/i18n/useI18n';
import {
  getUsernameCooldownDays,
  useProfileStore,
  type Gender,
} from '@/stores';

import { SettingsInfoDialog } from './components/SettingsInfoDialog';
import { SettingsPageShell } from './components/SettingsPageShell';
import { SettingsSection } from './components/SettingsSection';

const GENDER_OPTIONS: { value: Gender; labelKey: string }[] = [
  { value: 'male', labelKey: 'settings.profile.genderMale' },
  { value: 'female', labelKey: 'settings.profile.genderFemale' },
  { value: 'other', labelKey: 'settings.profile.genderOther' },
];

export function ProfileScreen() {
  const { t } = useI18n();
  const profile = useProfileStore();
  const setProfile = useProfileStore((state) => state.setProfile);

  const [genderSheetOpen, setGenderSheetOpen] = useState(false);
  const [avatarPermissionVisible, setAvatarPermissionVisible] = useState(false);

  const cooldownDays = getUsernameCooldownDays(profile.usernameUpdatedAt);
  const usernameLocked = cooldownDays > 0;

  const genderOption = GENDER_OPTIONS.find(
    (option) => option.value === profile.gender,
  );
  const genderLabel = genderOption ? t(genderOption.labelKey) : undefined;

  // One component covers both states: the disc renders the image when
  // `avatarUri` exists and falls back to the neutral person glyph otherwise.
  const avatar = (
    <MosaicAvatar
      size="sm"
      source={profile.avatarUri ? { uri: profile.avatarUri } : null}
    />
  );

  const pickAvatar = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setAvatarPermissionVisible(true);
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      setProfile({ avatarUri: result.assets[0].uri });
    }
  };

  return (
    <SettingsPageShell title={t('settings.profile.title')}>
      <SettingsSection>
        <MosaicListRow
          title={t('settings.profile.changeAvatar')}
          subtitle={t('settings.profile.avatar')}
          leading={avatar}
          onPress={pickAvatar}
        />
        <MosaicListRow
          title={t('settings.profile.username')}
          subtitle={
            usernameLocked
              ? t('settings.profile.usernameCooldownDays', {
                  days: cooldownDays,
                })
              : undefined
          }
          value={profile.username}
          disabled={usernameLocked}
          onPress={() =>
            router.push({
              pathname: '/settings/profile/edit',
              params: { field: 'username' },
            })
          }
        />
        <MosaicListRow
          title={t('settings.profile.nickname')}
          value={profile.nickname || undefined}
          placeholder={t('settings.notSet')}
          onPress={() =>
            router.push({
              pathname: '/settings/profile/edit',
              params: { field: 'nickname' },
            })
          }
        />
        <MosaicListRow
          title={t('settings.profile.bio')}
          value={profile.bio || undefined}
          placeholder={t('settings.profile.bioEmpty')}
          onPress={() =>
            router.push({
              pathname: '/settings/profile/edit',
              params: { field: 'bio' },
            })
          }
        />
        <MosaicListRow
          title={t('settings.profile.registeredAt')}
          value={profile.registeredAt}
          chevron={false}
        />
      </SettingsSection>

      <SettingsSection title={t('settings.profile.more')}>
        <MosaicListRow
          title={t('settings.profile.gender')}
          value={genderLabel}
          placeholder={t('settings.notSet')}
          onPress={() => setGenderSheetOpen(true)}
        />
        <MosaicListRow
          title={t('settings.profile.birthday')}
          value={profile.birthday || undefined}
          placeholder={t('settings.notSet')}
          onPress={() => router.push('/settings/birthday')}
        />
      </SettingsSection>

      {/* One tap picks the gender, writes it and closes — no staging. */}
      <MosaicActionSheet
        visible={genderSheetOpen}
        title={t('settings.profile.gender')}
        options={GENDER_OPTIONS.map((option) => ({
          value: option.value,
          label: t(option.labelKey),
        }))}
        value={profile.gender || null}
        onSelect={(gender) => setProfile({ gender: gender as Gender })}
        onClose={() => setGenderSheetOpen(false)}
      />

      <SettingsInfoDialog
        visible={avatarPermissionVisible}
        title={t('settings.profile.chooseAvatar')}
        message={t('settings.profile.photoPermission')}
        onClose={() => setAvatarPermissionVisible(false)}
      />
    </SettingsPageShell>
  );
}
