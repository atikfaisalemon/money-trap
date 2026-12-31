import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useGlassTheme, type GlassThemeMode } from '../../theme';
import {
  AmbientBackground,
  GlassButton,
  GlassCard,
  GlassInput,
  GlassSegmentedControl,
  GlassSurface,
} from '../../components/glass';
import { useMoneyTrap } from '../../db/MoneyTrapContext';
import { getInitials } from '../../utils/format';
import type { AppLanguage } from '../../utils/i18n';
import {
  buildTransactionMessage,
  type WhatsAppLanguage,
} from '../../utils/whatsapp';
import {
  BackupError,
  exportBackupToFile,
  pickAndParseBackupFile,
  restoreDatabaseBackup,
} from '../../utils/backup';

const CURRENCIES = [
  { symbol: '৳', label: 'BDT (৳)' },
  { symbol: '$', label: 'USD ($)' },
  { symbol: '₹', label: 'INR (₹)' },
  { symbol: '£', label: 'GBP (£)' },
  { symbol: '€', label: 'EUR (€)' },
];

export default function SettingsScreen() {
  const { theme } = useGlassTheme();
  const insets = useSafeAreaInsets();
  const {
    settings,
    t,
    setThemeMode,
    setCurrency,
    setAppLang,
    setWhatsAppLang,
    setMyProfile,
    openPasteSyncModal,
    reloadAll,
  } = useMoneyTrap();

  const [backupBusy, setBackupBusy] = useState<'export' | 'import' | null>(null);
  const hasSavedProfile = Boolean(
    settings.myName.trim() || settings.myPhone.trim()
  );
  const [profileName, setProfileName] = useState(settings.myName);
  const [profilePhone, setProfilePhone] = useState(settings.myPhone);
  const [isEditingProfile, setIsEditingProfile] = useState(!hasSavedProfile);

  useEffect(() => {
    setProfileName(settings.myName);
    setProfilePhone(settings.myPhone);
    if (settings.myName.trim() || settings.myPhone.trim()) {
      setIsEditingProfile(false);
    }
  }, [settings.myName, settings.myPhone]);

  const handleSaveProfile = async () => {
    if (!profileName.trim() && !profilePhone.trim()) return;
    await setMyProfile(profileName, profilePhone);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {}
    );
    setIsEditingProfile(false);
  };

  const handleStartEditProfile = () => {
    Haptics.selectionAsync().catch(() => {});
    setProfileName(settings.myName);
    setProfilePhone(settings.myPhone);
    setIsEditingProfile(true);
  };

  const handleCancelEditProfile = () => {
    Haptics.selectionAsync().catch(() => {});
    setProfileName(settings.myName);
    setProfilePhone(settings.myPhone);
    setIsEditingProfile(false);
  };

  const handleExportBackup = async () => {
    if (backupBusy) return;
    Haptics.selectionAsync().catch(() => {});
    setBackupBusy('export');
    try {
      await exportBackupToFile(t.backupShareDialogTitle);
    } catch (err) {
      if (err instanceof BackupError && err.code === 'SHARING_UNAVAILABLE') {
        Alert.alert(t.backupErrorTitle, t.backupSharingUnavailableBody);
      } else {
        Alert.alert(t.backupErrorTitle, t.backupGenericErrorBody);
      }
    } finally {
      setBackupBusy(null);
    }
  };

  const handleImportBackup = async () => {
    if (backupBusy) return;
    Haptics.selectionAsync().catch(() => {});
    setBackupBusy('import');
    try {
      const picked = await pickAndParseBackupFile();
      if (picked.canceled) {
        setBackupBusy(null);
        return;
      }

      const peopleCount = picked.backup.data.borrowers.length;
      const txCount = picked.backup.data.transactions.length;

      setBackupBusy(null);
      Alert.alert(
        t.backupImportConfirmTitle,
        t.backupImportConfirmBody(peopleCount, txCount),
        [
          { text: t.cancel, style: 'cancel' },
          {
            text: t.backupImportConfirmBtn,
            style: 'destructive',
            onPress: async () => {
              setBackupBusy('import');
              try {
                const res = await restoreDatabaseBackup(picked.backup);
                await reloadAll();
                Haptics.notificationAsync(
                  Haptics.NotificationFeedbackType.Success
                ).catch(() => {});
                Alert.alert(
                  t.backupImportSuccessTitle,
                  t.backupImportSuccessBody(
                    res.borrowersCount,
                    res.transactionsCount
                  )
                );
              } catch {
                Alert.alert(t.backupErrorTitle, t.backupGenericErrorBody);
              } finally {
                setBackupBusy(null);
              }
            },
          },
        ]
      );
    } catch (err) {
      setBackupBusy(null);
      if (err instanceof BackupError && err.code === 'INVALID_FORMAT') {
        Alert.alert(t.backupErrorTitle, t.backupInvalidFileBody);
      } else {
        Alert.alert(t.backupErrorTitle, t.backupGenericErrorBody);
      }
    }
  };

  const themeOptions: {
    value: GlassThemeMode;
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
  }[] = [
    { value: 'dark', label: t.themeDark, icon: 'moon' },
    { value: 'light', label: t.themeLight, icon: 'sunny' },
    { value: 'system', label: t.themeSystem, icon: 'phone-portrait-outline' },
  ];

  const appLangOptions: {
    value: AppLanguage;
    label: string;
    subtitle: string;
  }[] = [
    { value: 'bn', label: 'বাংলা (Bangla)', subtitle: t.appLangBnSub },
    { value: 'en', label: 'English', subtitle: t.appLangEnSub },
  ];

  const waLangOptions: {
    value: WhatsAppLanguage;
    label: string;
    subtitle: string;
  }[] = [
    { value: 'bn', label: 'বাংলা (Bangla)', subtitle: t.waLangBnSub },
    { value: 'en', label: 'English', subtitle: t.waLangEnSub },
  ];

  const sampleMessage = buildTransactionMessage({
    borrowerName: t.sampleBorrowerName,
    type: 'LENT',
    amount: 5000,
    previousBalance: 7000,
    newBalance: 12000,
    note: t.sampleNote,
    dateIso: new Date().toISOString(),
    currency: settings.currency,
    lang: settings.whatsappLang,
  });

  return (
    <AmbientBackground>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={[
            styles.content,
            {
              paddingTop: insets.top + 14,
              paddingBottom: insets.bottom + 112,
            },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
        >
        <Text
          style={[
            theme.typography.largeTitle,
            styles.title,
            { color: theme.colors.textPrimary },
          ]}
        >
          {t.settingsTitle}
        </Text>

        {/* My Profile (for Smart WhatsApp Sync Links) */}
        <Text
          style={[
            theme.typography.caption,
            styles.sectionLabel,
            { color: theme.colors.textSecondary },
          ]}
        >
          {settings.appLang === 'bn'
            ? 'আমার প্রোফাইল (হোয়াটসঅ্যাপ সিঙ্কের জন্য)'
            : 'MY PROFILE (WHATSAPP SYNC)'}
        </Text>
        <GlassCard
          variant="regular"
          radius={theme.radii.lg}
          padding={16}
          style={styles.sectionCard}
        >
          {hasSavedProfile && !isEditingProfile ? (
            <View style={styles.savedProfileRow}>
              <View
                style={[
                  styles.profileAvatar,
                  {
                    backgroundColor: theme.colors.avatarBg,
                    borderColor: theme.colors.specularBorderSubtle,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.profileAvatarText,
                    { color: theme.colors.avatarText },
                  ]}
                >
                  {getInitials(settings.myName || settings.myPhone)}
                </Text>
              </View>

              <View style={styles.profileInfoCol}>
                <Text
                  numberOfLines={1}
                  style={[
                    theme.typography.headline,
                    { color: theme.colors.textPrimary, fontSize: 16 },
                  ]}
                >
                  {settings.myName ||
                    (settings.appLang === 'bn' ? 'নাম দেওয়া হয়নি' : 'No name')}
                </Text>
                <Text
                  numberOfLines={1}
                  style={[
                    theme.typography.caption,
                    { color: theme.colors.textSecondary, marginTop: 2 },
                  ]}
                >
                  {settings.myPhone ||
                    (settings.appLang === 'bn'
                      ? 'নম্বর দেওয়া হয়নি'
                      : 'No number')}
                </Text>
              </View>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  settings.appLang === 'bn'
                    ? 'প্রোফাইল এডিট করুন'
                    : 'Edit profile'
                }
                onPress={handleStartEditProfile}
                hitSlop={8}
                style={({ pressed }) => [
                  styles.editIconBtn,
                  {
                    backgroundColor: theme.colors.accentSoft,
                    borderColor: theme.colors.accentBorder,
                    opacity: pressed ? 0.75 : 1,
                  },
                ]}
              >
                <Ionicons
                  name="create-outline"
                  size={18}
                  color={theme.colors.accent}
                />
              </Pressable>
            </View>
          ) : (
            <>
              <Text
                style={[
                  theme.typography.caption,
                  { color: theme.colors.textSecondary, marginBottom: 12 },
                ]}
              >
                {settings.appLang === 'bn'
                  ? 'লগইন ছাড়াই সিঙ্ক লিংকে আপনার নাম ও নম্বর পাঠাতে একবার সেভ করে রাখুন।'
                  : 'Save once so outgoing WhatsApp sync links auto-match your account on their phone.'}
              </Text>
              <View style={styles.profileForm}>
                <GlassInput
                  placeholder={
                    settings.appLang === 'bn' ? 'আপনার নাম' : 'Your Name'
                  }
                  leftIcon="person-outline"
                  value={profileName}
                  onChangeText={setProfileName}
                />
                <GlassInput
                  placeholder={
                    settings.appLang === 'bn'
                      ? 'আপনার হোয়াটসঅ্যাপ নম্বর'
                      : 'Your WhatsApp Number'
                  }
                  leftIcon="call-outline"
                  keyboardType="phone-pad"
                  value={profilePhone}
                  onChangeText={setProfilePhone}
                />
                <View style={styles.profileBtnRow}>
                  {hasSavedProfile ? (
                    <GlassButton
                      title={settings.appLang === 'bn' ? 'বাতিল' : 'Cancel'}
                      variant="glass"
                      size="sm"
                      onPress={handleCancelEditProfile}
                      style={{ flex: 1 }}
                    />
                  ) : null}
                  <GlassButton
                    title={
                      settings.appLang === 'bn'
                        ? 'প্রোফাইল সেভ করুন'
                        : 'Save Profile'
                    }
                    variant="primary"
                    size="sm"
                    fullWidth={!hasSavedProfile}
                    onPress={handleSaveProfile}
                    style={hasSavedProfile ? { flex: 1 } : undefined}
                  />
                </View>
              </View>
            </>
          )}

          {/* Quick Paste Sync Button */}
          <View
            style={[
              styles.syncDivider,
              { backgroundColor: theme.colors.divider },
            ]}
          />
          <Pressable
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              openPasteSyncModal();
            }}
            style={({ pressed }) => [
              styles.syncActionRow,
              { opacity: pressed ? 0.72 : 1 },
            ]}
          >
            <View
              style={[
                styles.syncIconBox,
                { backgroundColor: theme.colors.whatsappSoft },
              ]}
            >
              <Ionicons
                name="logo-whatsapp"
                size={16}
                color={theme.colors.whatsapp}
              />
            </View>
            <View style={styles.profileInfoCol}>
              <Text
                style={[
                  theme.typography.callout,
                  { color: theme.colors.textPrimary, fontWeight: '600' },
                ]}
              >
                {settings.appLang === 'bn'
                  ? 'WhatsApp মেসেজ পেস্ট করে সিঙ্ক করুন'
                  : 'Sync from WhatsApp Message'}
              </Text>
              <Text
                style={[
                  theme.typography.caption,
                  { color: theme.colors.textSecondary, marginTop: 1 },
                ]}
              >
                {settings.appLang === 'bn'
                  ? 'অন্যজনের পাঠানো মেসেজ কপি করে এখানে পেস্ট করুন'
                  : 'Copy a received message and paste it here to sync'}
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={16}
              color={theme.colors.textTertiary}
            />
          </Pressable>
        </GlassCard>

        {/* App Language Section */}
        <Text
          style={[
            theme.typography.caption,
            styles.sectionLabel,
            { color: theme.colors.textSecondary },
          ]}
        >
          {t.sectionAppLanguage}
        </Text>
        <GlassCard
          variant="regular"
          radius={theme.radii.lg}
          padding={0}
          style={styles.sectionCard}
        >
          {appLangOptions.map((opt, idx) => {
            const active = settings.appLang === opt.value;
            const isLast = idx === appLangOptions.length - 1;
            return (
              <Pressable
                key={opt.value}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setAppLang(opt.value);
                }}
                style={({ pressed }) => [
                  styles.row,
                  pressed && { backgroundColor: theme.colors.glassFillSubtle },
                  !isLast && {
                    borderBottomWidth: StyleSheet.hairlineWidth,
                    borderBottomColor: theme.colors.divider,
                  },
                ]}
              >
                <View style={styles.rowLeftCol}>
                  <Text
                    style={[
                      theme.typography.body,
                      { color: theme.colors.textPrimary, fontWeight: '500' },
                    ]}
                  >
                    {opt.label}
                  </Text>
                  <Text
                    style={[
                      theme.typography.caption,
                      { color: theme.colors.textSecondary, marginTop: 2 },
                    ]}
                  >
                    {opt.subtitle}
                  </Text>
                </View>
                {active ? (
                  <Ionicons
                    name="checkmark"
                    size={20}
                    color={theme.colors.accent}
                  />
                ) : null}
              </Pressable>
            );
          })}
        </GlassCard>

        {/* Appearance Section */}
        <Text
          style={[
            theme.typography.caption,
            styles.sectionLabel,
            { color: theme.colors.textSecondary },
          ]}
        >
          {t.sectionAppearance}
        </Text>
        <GlassSegmentedControl
          value={settings.themeMode}
          onChange={setThemeMode}
          style={styles.sectionCard}
          options={themeOptions.map((opt) => ({
            value: opt.value,
            label: opt.label,
            icon: opt.icon,
            accentColor: theme.colors.accent,
          }))}
        />

        {/* WhatsApp Message Language */}
        <Text
          style={[
            theme.typography.caption,
            styles.sectionLabel,
            { color: theme.colors.textSecondary },
          ]}
        >
          {t.sectionWhatsAppLang}
        </Text>
        <GlassCard
          variant="regular"
          radius={theme.radii.lg}
          padding={0}
          style={styles.sectionCard}
        >
          {waLangOptions.map((opt, idx) => {
            const active = settings.whatsappLang === opt.value;
            const isLast = idx === waLangOptions.length - 1;
            return (
              <Pressable
                key={opt.value}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setWhatsAppLang(opt.value);
                }}
                style={({ pressed }) => [
                  styles.row,
                  pressed && { backgroundColor: theme.colors.glassFillSubtle },
                  !isLast && {
                    borderBottomWidth: StyleSheet.hairlineWidth,
                    borderBottomColor: theme.colors.divider,
                  },
                ]}
              >
                <View style={styles.rowLeftCol}>
                  <Text
                    style={[
                      theme.typography.body,
                      { color: theme.colors.textPrimary, fontWeight: '500' },
                    ]}
                  >
                    {opt.label}
                  </Text>
                  <Text
                    style={[
                      theme.typography.caption,
                      { color: theme.colors.textSecondary, marginTop: 2 },
                    ]}
                  >
                    {opt.subtitle}
                  </Text>
                </View>
                {active ? (
                  <Ionicons
                    name="checkmark"
                    size={20}
                    color={theme.colors.whatsapp}
                  />
                ) : null}
              </Pressable>
            );
          })}
        </GlassCard>

        {/* Live WhatsApp Message Preview */}
        <GlassCard
          variant="subtle"
          radius={theme.radii.md}
          padding={14}
          style={styles.previewCard}
        >
          <View style={styles.previewHeader}>
            <Ionicons
              name="logo-whatsapp"
              size={14}
              color={theme.colors.whatsapp}
            />
            <Text
              style={[
                theme.typography.caption,
                { color: theme.colors.textSecondary },
              ]}
            >
              {t.messagePreview}
            </Text>
          </View>
          <Text
            style={[
              theme.typography.caption,
              styles.previewText,
              { color: theme.colors.textPrimary },
            ]}
          >
            {sampleMessage}
          </Text>
        </GlassCard>

        {/* Currency Section */}
        <Text
          style={[
            theme.typography.caption,
            styles.sectionLabel,
            { color: theme.colors.textSecondary },
          ]}
        >
          {t.sectionCurrency}
        </Text>
        <GlassCard
          variant="regular"
          radius={theme.radii.lg}
          padding={12}
          style={styles.sectionCard}
        >
          <View style={styles.currencyWrap}>
            {CURRENCIES.map((c) => {
              const active = settings.currency === c.symbol;
              return (
                <Pressable
                  key={c.symbol}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    setCurrency(c.symbol);
                  }}
                  style={active ? theme.shadows.pill : undefined}
                >
                  <GlassSurface
                    tone={active ? 'elevated' : 'subtle'}
                    borderRadius={theme.radii.pill}
                    backgroundColor={
                      active ? theme.colors.accentSoft : undefined
                    }
                    borderColor={
                      active
                        ? theme.colors.accentBorder
                        : theme.colors.specularBorderSubtle
                    }
                    sheen={active ? 'regular' : 'subtle'}
                    topHighlight={active}
                    contentStyle={styles.currencyChip}
                  >
                    <Text
                      style={[
                        theme.typography.callout,
                        {
                          color: active
                            ? theme.colors.accent
                            : theme.colors.textPrimary,
                          fontWeight: active ? '600' : '500',
                        },
                      ]}
                    >
                      {c.label}
                    </Text>
                  </GlassSurface>
                </Pressable>
              );
            })}
          </View>
        </GlassCard>

        {/* Backup & Restore Section */}
        <Text
          style={[
            theme.typography.caption,
            styles.sectionLabel,
            { color: theme.colors.textSecondary },
          ]}
        >
          {t.sectionBackup}
        </Text>
        <GlassCard
          variant="regular"
          radius={theme.radii.lg}
          padding={0}
          style={styles.sectionCard}
        >
          <Pressable
            onPress={handleExportBackup}
            disabled={backupBusy !== null}
            style={({ pressed }) => [
              styles.row,
              pressed && { backgroundColor: theme.colors.glassFillSubtle },
              {
                borderBottomWidth: StyleSheet.hairlineWidth,
                borderBottomColor: theme.colors.divider,
                opacity: backupBusy !== null ? 0.65 : 1,
              },
            ]}
          >
            <View style={styles.rowLeft}>
              <View
                style={[
                  styles.iconBadge,
                  { backgroundColor: theme.colors.accentSoft },
                ]}
              >
                <Ionicons
                  name="cloud-upload-outline"
                  size={18}
                  color={theme.colors.accent}
                />
              </View>
              <View style={styles.rowLeftCol}>
                <Text
                  style={[
                    theme.typography.body,
                    { color: theme.colors.textPrimary, fontWeight: '500' },
                  ]}
                >
                  {t.exportBackupTitle}
                </Text>
                <Text
                  style={[
                    theme.typography.caption,
                    { color: theme.colors.textSecondary, marginTop: 2 },
                  ]}
                >
                  {t.exportBackupSub}
                </Text>
              </View>
            </View>
            {backupBusy === 'export' ? (
              <ActivityIndicator size="small" color={theme.colors.accent} />
            ) : (
              <Ionicons
                name="chevron-forward"
                size={18}
                color={theme.colors.textTertiary}
              />
            )}
          </Pressable>

          <Pressable
            onPress={handleImportBackup}
            disabled={backupBusy !== null}
            style={({ pressed }) => [
              styles.row,
              pressed && { backgroundColor: theme.colors.glassFillSubtle },
              { opacity: backupBusy !== null ? 0.65 : 1 },
            ]}
          >
            <View style={styles.rowLeft}>
              <View
                style={[
                  styles.iconBadge,
                  { backgroundColor: theme.colors.glassFillSubtle },
                ]}
              >
                <Ionicons
                  name="cloud-download-outline"
                  size={18}
                  color={theme.colors.textPrimary}
                />
              </View>
              <View style={styles.rowLeftCol}>
                <Text
                  style={[
                    theme.typography.body,
                    { color: theme.colors.textPrimary, fontWeight: '500' },
                  ]}
                >
                  {t.importBackupTitle}
                </Text>
                <Text
                  style={[
                    theme.typography.caption,
                    { color: theme.colors.textSecondary, marginTop: 2 },
                  ]}
                >
                  {t.importBackupSub}
                </Text>
              </View>
            </View>
            {backupBusy === 'import' ? (
              <ActivityIndicator size="small" color={theme.colors.accent} />
            ) : (
              <Ionicons
                name="chevron-forward"
                size={18}
                color={theme.colors.textTertiary}
              />
            )}
          </Pressable>
        </GlassCard>

        {/* About */}
        <Text
          style={[
            theme.typography.caption,
            styles.footerText,
            { color: theme.colors.textTertiary },
          ]}
        >
          {t.aboutFooter}
        </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </AmbientBackground>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
  },
  title: {
    marginBottom: 18,
  },
  sectionLabel: {
    marginLeft: 6,
    marginBottom: 8,
    letterSpacing: 0.6,
  },
  sectionCard: {
    marginBottom: 20,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  rowLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowLeftCol: {
    flex: 1,
    paddingRight: 12,
  },
  previewCard: {
    marginTop: -10,
    marginBottom: 22,
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  previewText: {
    lineHeight: 18,
  },
  currencyWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  currencyChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  footerText: {
    textAlign: 'center',
    marginTop: 4,
  },
  profileForm: {
    gap: 10,
  },
  profileBtnRow: {
    flexDirection: 'row',
    gap: 10,
  },
  savedProfileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  profileAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
  profileAvatarText: {
    fontSize: 15,
    fontWeight: '600',
  },
  profileInfoCol: {
    flex: 1,
  },
  editIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  syncDivider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: 14,
  },
  syncActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  syncIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
