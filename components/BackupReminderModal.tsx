import React, { useEffect, useRef, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useGlassTheme } from '../theme';
import { GlassButton, GlassModal, GlassSurface } from './glass';
import { useMoneyTrap } from '../db/MoneyTrapContext';
import { BackupError, exportBackupToFile } from '../utils/backup';

const REMINDER_DELAY_MS = 5000;

/**
 * Appears 5 seconds after entering the app to remind the user to export a backup
 * of their Money Trap records so they never forget.
 */
export function BackupReminderModal() {
  const { theme } = useGlassTheme();
  const { borrowers, transactions, t, loading } = useMoneyTrap();

  const [visible, setVisible] = useState(false);
  const [exporting, setExporting] = useState(false);
  const hasShownRef = useRef(false);

  useEffect(() => {
    if (loading || hasShownRef.current) return;

    const timer = setTimeout(() => {
      if (!hasShownRef.current) {
        hasShownRef.current = true;
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        setVisible(true);
      }
    }, REMINDER_DELAY_MS);

    return () => clearTimeout(timer);
  }, [loading]);

  const handleExport = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      await exportBackupToFile(t.backupShareDialogTitle);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {}
      );
      setVisible(false);
    } catch (err) {
      if (err instanceof BackupError && err.code === 'SHARING_UNAVAILABLE') {
        Alert.alert(t.backupErrorTitle, t.backupSharingUnavailableBody);
      } else {
        Alert.alert(t.backupErrorTitle, t.backupGenericErrorBody);
      }
    } finally {
      setExporting(false);
    }
  };

  return (
    <GlassModal
      visible={visible}
      onClose={() => setVisible(false)}
      presentation="center"
      showCloseButton
    >
      <View style={styles.container}>
        <View
          style={[
            styles.iconBadge,
            {
              backgroundColor: theme.colors.accentSoft,
              borderColor: theme.colors.accentBorder,
            },
          ]}
        >
          <Ionicons
            name="cloud-upload-outline"
            size={28}
            color={theme.colors.accent}
          />
        </View>

        <Text
          style={[
            theme.typography.title2,
            styles.title,
            { color: theme.colors.textPrimary },
          ]}
        >
          {t.backupReminderTitle}
        </Text>

        <Text
          style={[
            theme.typography.body,
            styles.body,
            { color: theme.colors.textSecondary },
          ]}
        >
          {t.backupReminderBody}
        </Text>

        <GlassSurface
          tone="subtle"
          borderRadius={theme.radii.pill}
          borderColor={theme.colors.specularBorderSubtle}
          sheen="none"
          topHighlight={false}
          style={styles.statsWrap}
          contentStyle={styles.statsPill}
        >
          <Ionicons
            name="shield-checkmark-outline"
            size={14}
            color={theme.colors.emerald}
          />
          <Text
            style={[
              theme.typography.caption,
              { color: theme.colors.textSecondary },
            ]}
          >
            {t.backupReminderStats(borrowers.length, transactions.length)}
          </Text>
        </GlassSurface>

        <View style={styles.actions}>
          <GlassButton
            title={t.backupReminderExportBtn}
            icon="download-outline"
            variant="primary"
            size="lg"
            fullWidth
            loading={exporting}
            onPress={handleExport}
          />
          <GlassButton
            title={t.backupReminderLaterBtn}
            variant="ghost"
            size="md"
            fullWidth
            disabled={exporting}
            onPress={() => setVisible(false)}
            textStyle={{ color: theme.colors.textSecondary }}
          />
        </View>
      </View>
    </GlassModal>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingTop: 4,
  },
  iconBadge: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth * 2,
    marginBottom: 14,
  },
  title: {
    textAlign: 'center',
  },
  body: {
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 21,
  },
  statsWrap: {
    marginTop: 14,
    marginBottom: 20,
  },
  statsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  actions: {
    width: '100%',
    gap: 6,
  },
});
