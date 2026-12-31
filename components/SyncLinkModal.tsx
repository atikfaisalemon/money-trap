import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useGlassTheme } from '../theme';
import {
  GlassButton,
  GlassInput,
  GlassModal,
  GlassSurface,
} from './glass';
import { useMoneyTrap } from '../db/MoneyTrapContext';
import {
  formatAmount,
  formatShortDate,
  getInitials,
  normalizePhoneForWhatsApp,
} from '../utils/format';
import {
  parseSmartSyncLink,
  type ParsedSyncBundle,
  type ParsedSyncItem,
} from '../utils/syncLink';

type TargetMode = 'EXISTING' | 'NEW';

/**
 * Full Account Smart Merge Sync Modal:
 * - Handles incoming `money-trap://sync?d=...` links AND pasted WhatsApp messages.
 * - Compares all bundled `sync_uid`s against SQLite: skips already-synced items,
 *   never deletes or overwrites local records, and merges ONLY missing items!
 * - Auto-matches the sender by normalized phone number.
 */
export function SyncLinkModal() {
  const { theme } = useGlassTheme();
  const router = useRouter();
  const {
    borrowers,
    settings,
    loading,
    pasteSyncModalVisible,
    closePasteSyncModal,
    addBorrower,
    getExistingSyncUids,
    importSyncedTransactions,
  } = useMoneyTrap();

  const [bundle, setBundle] = useState<ParsedSyncBundle | null>(null);
  const [missingItems, setMissingItems] = useState<ParsedSyncItem[]>([]);
  const [alreadySyncedCount, setAlreadySyncedCount] = useState(0);

  const [pasteInput, setPasteInput] = useState('');
  const [pasteError, setPasteError] = useState('');
  const [targetMode, setTargetMode] = useState<TargetMode>('NEW');
  const [selectedBorrowerId, setSelectedBorrowerId] = useState<number | null>(
    null
  );
  const [autoMatched, setAutoMatched] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const lastHandledUrlRef = useRef<string | null>(null);
  const isBn = settings.appLang === 'bn';

  const prepareBundle = useCallback(
    async (parsed: ParsedSyncBundle) => {
      const existingSet = await getExistingSyncUids(
        parsed.items.map((item) => item.syncUid)
      );
      const missing = parsed.items.filter(
        (item) => !existingSet.has(item.syncUid)
      );
      const skippedCount = parsed.items.length - missing.length;

      setMissingItems(missing);
      setAlreadySyncedCount(skippedCount);

      // Auto-match existing account by normalized phone number
      const incomingPhoneNorm = parsed.senderPhone
        ? normalizePhoneForWhatsApp(parsed.senderPhone)
        : '';
      const matched = incomingPhoneNorm
        ? borrowers.find(
            (b) => normalizePhoneForWhatsApp(b.phone) === incomingPhoneNorm
          )
        : undefined;

      if (matched) {
        setAutoMatched(true);
        setTargetMode('EXISTING');
        setSelectedBorrowerId(matched.id);
      } else {
        setAutoMatched(false);
        setTargetMode('NEW');
        setSelectedBorrowerId(borrowers[0]?.id ?? null);
      }

      setNewName(parsed.senderName ?? '');
      setNewPhone(parsed.senderPhone ?? '');
      setError('');
      setBundle(parsed);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    },
    [borrowers, getExistingSyncUids]
  );

  const handleIncomingUrl = useCallback(
    async (url: string | null) => {
      if (!url || url === lastHandledUrlRef.current) return;
      const parsed = parseSmartSyncLink(url);
      if (!parsed) return;
      lastHandledUrlRef.current = url;
      await prepareBundle(parsed);
    },
    [prepareBundle]
  );

  useEffect(() => {
    if (loading) return;

    Linking.getInitialURL()
      .then((url) => handleIncomingUrl(url ?? null))
      .catch(() => {});

    const sub = Linking.addEventListener('url', ({ url }) => {
      handleIncomingUrl(url);
    });

    return () => {
      sub.remove();
    };
  }, [loading, handleIncomingUrl]);

  const handleClose = () => {
    setBundle(null);
    setMissingItems([]);
    setAlreadySyncedCount(0);
    setError('');
    setPasteInput('');
    setPasteError('');
    closePasteSyncModal();
  };

  const handleParsePasted = async () => {
    const parsed = parseSmartSyncLink(pasteInput);
    if (!parsed) {
      setPasteError(
        isBn
          ? 'সঠিক Money Trap সিঙ্ক লিংক বা WhatsApp মেসেজ পেস্ট করুন।'
          : 'Please paste a valid Money Trap WhatsApp message or sync link.'
      );
      return;
    }
    setPasteError('');
    await prepareBundle(parsed);
  };

  const selectedBorrower = useMemo(
    () => borrowers.find((b) => b.id === selectedBorrowerId) ?? null,
    [borrowers, selectedBorrowerId]
  );

  const handleAcceptMerge = async () => {
    if (!bundle || missingItems.length === 0 || saving) return;

    let targetBorrowerId = selectedBorrowerId;

    if (targetMode === 'NEW') {
      if (!newName.trim() || !newPhone.trim()) {
        setError(
          isBn
            ? 'অ্যাকাউন্টের নাম এবং ফোন নম্বর লিখুন।'
            : 'Please enter both name and phone number.'
        );
        return;
      }
    } else if (!targetBorrowerId) {
      setError(
        isBn
          ? 'একটি অ্যাকাউন্ট সিলেক্ট করুন।'
          : 'Please select an account to link.'
      );
      return;
    }

    setError('');
    setSaving(true);
    try {
      if (targetMode === 'NEW') {
        const latestDue = [...missingItems]
          .reverse()
          .find((i) => i.dueDate)?.dueDate;
        targetBorrowerId = await addBorrower({
          name: newName.trim(),
          phone: newPhone.trim(),
          dueDate: latestDue,
        });
      }

      if (!targetBorrowerId) {
        throw new Error('Missing borrower');
      }

      await importSyncedTransactions({
        borrowerId: targetBorrowerId,
        items: missingItems.map((item) => ({
          syncUid: item.syncUid,
          type: item.mirroredType,
          amount: item.amount,
          note: item.note,
          dueDate: item.dueDate,
          createdAt: item.dateIso,
        })),
      });

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {}
      );
      handleClose();
      router.push(`/person/${targetBorrowerId}`);
    } catch {
      setError(
        isBn
          ? 'লেনদেনগুলো সিঙ্ক করা যায়নি। আবার চেষ্টা করুন।'
          : 'Could not merge synced transactions. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  if (!bundle && !pasteSyncModalVisible) return null;

  // Step 1: Paste WhatsApp message / link
  if (!bundle && pasteSyncModalVisible) {
    return (
      <GlassModal
        visible
        onClose={handleClose}
        title={isBn ? 'WhatsApp মেসেজ থেকে সিঙ্ক' : 'Sync from WhatsApp'}
        subtitle={
          isBn
            ? 'সর্বশেষ WhatsApp মেসেজটা কপি করে নিচে পেস্ট করলেই আগের মিস হওয়া সব হিসাব একসাথে সিঙ্ক হবে'
            : 'Paste the latest WhatsApp message below to catch up and merge all missing records'
        }
        presentation="sheet"
      >
        <View style={styles.sheetBody}>
          <GlassInput
            multiline
            placeholder={
              isBn
                ? 'এখানে WhatsApp মেসেজ বা money-trap://sync... পেস্ট করুন'
                : 'Paste WhatsApp message or money-trap://sync... here'
            }
            value={pasteInput}
            onChangeText={(txt) => {
              setPasteInput(txt);
              if (pasteError) setPasteError('');
            }}
            error={pasteError || undefined}
          />
          <GlassButton
            title={isBn ? 'হিসাব দেখুন ও সিঙ্ক করুন' : 'Preview & Sync'}
            icon="sync-outline"
            variant="whatsapp"
            size="lg"
            fullWidth
            onPress={handleParsePasted}
          />
        </View>
      </GlassModal>
    );
  }

  if (!bundle) return null;

  const allCaughtUp = missingItems.length === 0;
  const senderLabel =
    bundle.senderName ||
    bundle.senderPhone ||
    (isBn ? 'একজন ব্যবহারকারী' : 'A Money Trap user');

  return (
    <GlassModal
      visible
      onClose={handleClose}
      title={isBn ? 'স্মার্ট মার্জ সিঙ্ক' : 'Smart Merge Sync'}
      subtitle={
        allCaughtUp
          ? isBn
            ? 'সব লেনদেন আগেই মিলে আছে'
            : 'Everything is already up to date'
          : isBn
          ? `${senderLabel} থেকে ${missingItems.length}টি নতুন লেনদেন পাওয়া গেছে`
          : `${missingItems.length} new ${
              missingItems.length === 1 ? 'record' : 'records'
            } from ${senderLabel}`
      }
      presentation="sheet"
    >
      {allCaughtUp ? (
        <View style={styles.duplicateBox}>
          <View
            style={[
              styles.dupIcon,
              {
                backgroundColor: theme.colors.emeraldSoft,
                borderColor: theme.colors.emeraldBorder,
              },
            ]}
          >
            <Ionicons
              name="checkmark-done"
              size={26}
              color={theme.colors.emerald}
            />
          </View>
          <Text
            style={[
              theme.typography.headline,
              { color: theme.colors.textPrimary, textAlign: 'center' },
            ]}
          >
            {isBn
              ? 'সব লেনদেন আগেই সিঙ্ক করা আছে'
              : 'All transactions already synced'}
          </Text>
          <Text
            style={[
              theme.typography.callout,
              {
                color: theme.colors.textSecondary,
                textAlign: 'center',
                marginTop: 6,
              },
            ]}
          >
            {isBn
              ? `মোট ${alreadySyncedCount}টি লেনদেন যাচাই করা হয়েছে—কোনো ডুপ্লিকেট যোগ করা হয়নি।`
              : `Verified ${alreadySyncedCount} ${
                  alreadySyncedCount === 1 ? 'record' : 'records'
                }—zero duplicates added.`}
          </Text>
          <GlassButton
            title={isBn ? 'ঠিক আছে' : 'Got It'}
            variant="primary"
            size="md"
            fullWidth
            onPress={handleClose}
            style={{ marginTop: 18 }}
          />
        </View>
      ) : (
        <View style={styles.sheetBody}>
          {/* Smart Merge Preview List */}
          <GlassSurface
            tone="subtle"
            borderRadius={theme.radii.md}
            borderColor={theme.colors.specularBorderSubtle}
            sheen="none"
            topHighlight={false}
            contentStyle={styles.previewWrap}
          >
            <View style={styles.previewHeaderRow}>
              <Text
                style={[
                  theme.typography.caption,
                  { color: theme.colors.accent, fontWeight: '600' },
                ]}
              >
                {isBn
                  ? `+${missingItems.length}টি নতুন লেনদেন যোগ হবে`
                  : `+${missingItems.length} new to merge`}
              </Text>
              {alreadySyncedCount > 0 ? (
                <Text
                  style={[
                    theme.typography.caption,
                    { color: theme.colors.textTertiary },
                  ]}
                >
                  {isBn
                    ? `${alreadySyncedCount}টি আগেই আছে (স্কিপ)`
                    : `${alreadySyncedCount} already synced`}
                </Text>
              ) : null}
            </View>

            <ScrollView
              style={styles.previewList}
              nestedScrollEnabled
              showsVerticalScrollIndicator={false}
            >
              {missingItems.map((item, idx) => {
                const senderLent = item.senderType === 'LENT';
                const isLast = idx === missingItems.length - 1;
                return (
                  <View
                    key={item.syncUid}
                    style={[
                      styles.previewItemRow,
                      !isLast && {
                        borderBottomWidth: StyleSheet.hairlineWidth,
                        borderBottomColor: theme.colors.divider,
                      },
                    ]}
                  >
                    <View style={{ flex: 1, paddingRight: 8 }}>
                      <Text
                        numberOfLines={1}
                        style={[
                          theme.typography.callout,
                          {
                            color: senderLent
                              ? theme.colors.danger
                              : theme.colors.emerald,
                            fontWeight: '600',
                          },
                        ]}
                      >
                        {isBn
                          ? senderLent
                            ? 'হালাত গ্রহণ (দেনা)'
                            : 'পরিশোধ / ফেরত'
                          : senderLent
                          ? 'Received (You Owe)'
                          : 'Repaid'}
                      </Text>
                      <Text
                        numberOfLines={1}
                        style={[
                          theme.typography.caption,
                          { color: theme.colors.textSecondary, marginTop: 1 },
                        ]}
                      >
                        {formatShortDate(item.dateIso)}
                        {item.note ? ` · ${item.note}` : ''}
                      </Text>
                    </View>
                    <Text
                      style={[
                        theme.typography.headline,
                        {
                          color: theme.colors.textPrimary,
                          fontSize: 15,
                          fontVariant: ['tabular-nums'],
                        },
                      ]}
                    >
                      {formatAmount(item.amount, settings.currency)}
                    </Text>
                  </View>
                );
              })}
            </ScrollView>
          </GlassSurface>

          {/* Auto-match badge or mode toggle */}
          {autoMatched && selectedBorrower ? (
            <GlassSurface
              tone="input"
              borderRadius={theme.radii.md}
              borderColor={theme.colors.accentBorder}
              sheen="subtle"
              topHighlight={false}
              contentStyle={styles.matchedRow}
            >
              <View
                style={[
                  styles.avatar,
                  { backgroundColor: theme.colors.avatarBg },
                ]}
              >
                <Text
                  style={[
                    styles.avatarText,
                    { color: theme.colors.avatarText },
                  ]}
                >
                  {getInitials(selectedBorrower.name)}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    theme.typography.headline,
                    { color: theme.colors.textPrimary, fontSize: 15 },
                  ]}
                >
                  {selectedBorrower.name}
                </Text>
                <Text
                  style={[
                    theme.typography.caption,
                    { color: theme.colors.accent, marginTop: 2 },
                  ]}
                >
                  {isBn
                    ? 'ফোন নম্বর মিলে অটো সিলেক্ট হয়েছে (আগের ডেটা অক্ষত থাকবে)'
                    : 'Auto-matched · existing records stay untouched'}
                </Text>
              </View>
              <Ionicons
                name="checkmark-circle"
                size={20}
                color={theme.colors.accent}
              />
            </GlassSurface>
          ) : (
            <View style={styles.modeSection}>
              {borrowers.length > 0 ? (
                <View style={styles.modeTabs}>
                  <Pressable
                    onPress={() => setTargetMode('NEW')}
                    style={[
                      styles.modeTab,
                      {
                        backgroundColor:
                          targetMode === 'NEW'
                            ? theme.colors.accentSoft
                            : theme.colors.glassFillSubtle,
                        borderColor:
                          targetMode === 'NEW'
                            ? theme.colors.accentBorder
                            : theme.colors.specularBorderSubtle,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        theme.typography.caption,
                        {
                          color:
                            targetMode === 'NEW'
                              ? theme.colors.accent
                              : theme.colors.textSecondary,
                          fontWeight: '600',
                        },
                      ]}
                    >
                      {isBn ? 'নতুন অ্যাকাউন্ট' : 'New Account'}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setTargetMode('EXISTING')}
                    style={[
                      styles.modeTab,
                      {
                        backgroundColor:
                          targetMode === 'EXISTING'
                            ? theme.colors.accentSoft
                            : theme.colors.glassFillSubtle,
                        borderColor:
                          targetMode === 'EXISTING'
                            ? theme.colors.accentBorder
                            : theme.colors.specularBorderSubtle,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        theme.typography.caption,
                        {
                          color:
                            targetMode === 'EXISTING'
                              ? theme.colors.accent
                              : theme.colors.textSecondary,
                          fontWeight: '600',
                        },
                      ]}
                    >
                      {isBn ? 'আগের অ্যাকাউন্টে যোগ করুন' : 'Link Existing'}
                    </Text>
                  </Pressable>
                </View>
              ) : null}

              {targetMode === 'NEW' ? (
                <View style={styles.newForm}>
                  <GlassInput
                    label={isBn ? 'যিনি পাঠিয়েছেন তার নাম' : 'Sender Name'}
                    placeholder={isBn ? 'যেমন: রাহাত আহমেদ' : 'e.g. Rahat Ahmed'}
                    value={newName}
                    onChangeText={setNewName}
                  />
                  <GlassInput
                    label={isBn ? 'ফোন নম্বর' : 'Phone Number'}
                    placeholder="01712-345678"
                    keyboardType="phone-pad"
                    value={newPhone}
                    onChangeText={setNewPhone}
                  />
                </View>
              ) : (
                <ScrollView
                  style={styles.existingList}
                  nestedScrollEnabled
                  showsVerticalScrollIndicator={false}
                >
                  {borrowers.map((b) => {
                    const active = b.id === selectedBorrowerId;
                    return (
                      <Pressable
                        key={b.id}
                        onPress={() => {
                          Haptics.selectionAsync().catch(() => {});
                          setSelectedBorrowerId(b.id);
                        }}
                        style={[
                          styles.existingRow,
                          {
                            borderBottomColor: theme.colors.divider,
                            backgroundColor: active
                              ? theme.colors.accentSoft
                              : 'transparent',
                          },
                        ]}
                      >
                        <View style={{ flex: 1 }}>
                          <Text
                            style={[
                              theme.typography.body,
                              {
                                color: theme.colors.textPrimary,
                                fontWeight: '600',
                              },
                            ]}
                          >
                            {b.name}
                          </Text>
                          <Text
                            style={[
                              theme.typography.caption,
                              { color: theme.colors.textSecondary },
                            ]}
                          >
                            {b.phone}
                          </Text>
                        </View>
                        {active ? (
                          <Ionicons
                            name="checkmark-circle"
                            size={18}
                            color={theme.colors.accent}
                          />
                        ) : null}
                      </Pressable>
                    );
                  })}
                </ScrollView>
              )}
            </View>
          )}

          {error ? (
            <Text
              style={[
                theme.typography.caption,
                { color: theme.colors.danger, textAlign: 'center' },
              ]}
            >
              {error}
            </Text>
          ) : null}

          <View style={styles.footerBtns}>
            <GlassButton
              title={
                isBn
                  ? `সবগুলো সিঙ্ক করুন (${missingItems.length})`
                  : `Accept & Merge (${missingItems.length})`
              }
              icon="checkmark-circle-outline"
              variant="whatsapp"
              size="lg"
              fullWidth
              loading={saving}
              onPress={handleAcceptMerge}
            />
            <GlassButton
              title={isBn ? 'বাতিল করুন' : 'Cancel'}
              variant="ghost"
              size="sm"
              fullWidth
              disabled={saving}
              onPress={handleClose}
              textStyle={{ color: theme.colors.textSecondary }}
            />
          </View>
        </View>
      )}
    </GlassModal>
  );
}

const styles = StyleSheet.create({
  sheetBody: {
    gap: 14,
  },
  previewWrap: {
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  previewHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  previewList: {
    maxHeight: 150,
  },
  previewItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  matchedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    gap: 12,
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 14,
    fontWeight: '600',
  },
  modeSection: {
    gap: 10,
  },
  modeTabs: {
    flexDirection: 'row',
    gap: 8,
  },
  modeTab: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth * 2,
    alignItems: 'center',
  },
  newForm: {
    gap: 10,
  },
  existingList: {
    maxHeight: 140,
  },
  existingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  footerBtns: {
    gap: 4,
    marginTop: 2,
  },
  duplicateBox: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  dupIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth * 2,
    marginBottom: 14,
  },
});
