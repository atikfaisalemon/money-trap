import React, { useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useGlassTheme } from '../../theme';
import {
  AmbientBackground,
  GlassButton,
  GlassCard,
  GlassInput,
  GlassModal,
  GlassSurface,
} from '../../components/glass';
import {
  useMoneyTrap,
  type EnrichedTransaction,
} from '../../db/MoneyTrapContext';
import { formatAmount, formatShortDate, getInitials } from '../../utils/format';
import { roundCurrency } from '../../utils/ledger';
import {
  buildReminderMessage,
  buildTransactionMessage,
  openWhatsAppChat,
  type TransactionType,
} from '../../utils/whatsapp';
import { buildAccountSyncLink, type SyncTxInput } from '../../utils/syncLink';

export default function PersonDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const borrowerId = Number(id);
  const { theme } = useGlassTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const {
    borrowers,
    transactions,
    settings,
    t,
    addTransaction,
    deleteTransaction,
    updateBorrower,
    deleteBorrower,
  } = useMoneyTrap();

  const person = useMemo(
    () => borrowers.find((b) => b.id === borrowerId),
    [borrowers, borrowerId]
  );

  const personTransactions = useMemo(
    () => transactions.filter((tx) => tx.borrower_id === borrowerId),
    [transactions, borrowerId]
  );

  const activeCycleTxs = useMemo(
    () => personTransactions.filter((tx) => tx.isActiveCycle),
    [personTransactions]
  );

  const settledHistoryTxs = useMemo(
    () => personTransactions.filter((tx) => !tx.isActiveCycle),
    [personTransactions]
  );

  // Add Transaction Sheet state
  const [txSheetVisible, setTxSheetVisible] = useState(false);
  const [txType, setTxType] = useState<TransactionType>('LENT');
  const [amountText, setAmountText] = useState('');
  const [txNote, setTxNote] = useState('');
  const [txDueDate, setTxDueDate] = useState('');
  const [sendViaWhatsApp, setSendViaWhatsApp] = useState(true);
  const [txError, setTxError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Edit Account Sheet state
  const [editVisible, setEditVisible] = useState(false);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editDueDate, setEditDueDate] = useState('');
  const [editNote, setEditNote] = useState('');

  if (!person) {
    return (
      <AmbientBackground>
        <View style={[styles.notFound, { paddingTop: insets.top + 24 }]}>
          <Text
            style={[
              theme.typography.title2,
              { color: theme.colors.textPrimary, marginBottom: 12 },
            ]}
          >
            {t.accountNotFound}
          </Text>
          <GlassButton
            title={t.goBack}
            variant="glass"
            onPress={() => router.back()}
          />
        </View>
      </AmbientBackground>
    );
  }

  const isSettled = person.balance === 0;
  const isYouOwe = person.balance < 0;
  const isReceivable = person.balance > 0;
  const absBalance = Math.abs(person.balance);

  const parsedAmount = Number(amountText.replace(/,/g, '').trim());
  const hasValidPreviewAmount =
    Number.isFinite(parsedAmount) && parsedAmount > 0;
  const previewNewBalance = hasValidPreviewAmount
    ? txType === 'LENT'
      ? roundCurrency(person.balance + parsedAmount)
      : roundCurrency(person.balance - parsedAmount)
    : null;

  const openTxSheet = (type: TransactionType, prefillAmount?: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setTxType(type);
    setAmountText(prefillAmount ? String(prefillAmount) : '');
    setTxNote('');
    setTxDueDate(person.due_date ?? '');
    setSendViaWhatsApp(true);
    setTxError('');
    setTxSheetVisible(true);
  };

  const handleSaveTransaction = async () => {
    const numeric = roundCurrency(Number(amountText.replace(/,/g, '').trim()));
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setTxError(t.errorValidAmount);
      return;
    }

    setTxError('');
    setSubmitting(true);
    try {
      const previousBalance = person.balance;
      const newBalance =
        txType === 'LENT'
          ? roundCurrency(previousBalance + numeric)
          : roundCurrency(previousBalance - numeric);

      const { createdAt, syncUid } = await addTransaction({
        borrowerId: person.id,
        type: txType,
        amount: numeric,
        note: txNote.trim() || undefined,
        dueDate:
          txType === 'LENT' && newBalance > 0
            ? txDueDate.trim() || undefined
            : undefined,
        whatsappSent: sendViaWhatsApp,
      });

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {}
      );
      setTxSheetVisible(false);

      if (sendViaWhatsApp) {
        const dueForLink =
          txType === 'LENT' && newBalance > 0
            ? txDueDate.trim() || undefined
            : undefined;
        const bundleItems: SyncTxInput[] = [
          ...personTransactions.map((existing) => ({
            syncUid: existing.sync_uid || `mt_tx_${existing.id}`,
            type: existing.type,
            amount: existing.amount,
            dateIso: existing.created_at,
            note: existing.note,
            dueDate: existing.due_date,
          })),
          {
            syncUid,
            type: txType,
            amount: numeric,
            dateIso: createdAt,
            note: txNote.trim() || undefined,
            dueDate: dueForLink,
          },
        ];
        const syncLink = buildAccountSyncLink({
          senderName: settings.myName || undefined,
          senderPhone: settings.myPhone || undefined,
          transactions: bundleItems,
        });
        const message = buildTransactionMessage({
          borrowerName: person.name,
          type: txType,
          amount: numeric,
          previousBalance,
          newBalance,
          note: txNote.trim() || undefined,
          dueDate: dueForLink,
          dateIso: createdAt,
          currency: settings.currency,
          lang: settings.whatsappLang,
          syncLink,
        });
        await openWhatsAppChat(person.phone, message);
      }
    } catch {
      setTxError(t.errorSaveTx);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendReminder = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const syncLink =
      personTransactions.length > 0
        ? buildAccountSyncLink({
            senderName: settings.myName || undefined,
            senderPhone: settings.myPhone || undefined,
            transactions: personTransactions.map((existing) => ({
              syncUid: existing.sync_uid || `mt_tx_${existing.id}`,
              type: existing.type,
              amount: existing.amount,
              dateIso: existing.created_at,
              note: existing.note,
              dueDate: existing.due_date,
            })),
          })
        : undefined;
    const message = buildReminderMessage({
      borrowerName: person.name,
      balance: person.balance,
      dueDate: isReceivable ? person.due_date : null,
      currency: settings.currency,
      lang: settings.whatsappLang,
      syncLink,
    });
    await openWhatsAppChat(person.phone, message);
  };

  const handleOpenMenu = () => {
    Haptics.selectionAsync().catch(() => {});
    Alert.alert(person.name, t.manageAccount, [
      {
        text: t.editAccount,
        onPress: () => {
          setEditName(person.name);
          setEditPhone(person.phone);
          setEditDueDate(person.due_date ?? '');
          setEditNote(person.note ?? '');
          setEditVisible(true);
        },
      },
      {
        text: t.deleteAccount,
        style: 'destructive',
        onPress: () => {
          Alert.alert(
            t.deleteAccountTitle,
            t.deleteAccountConfirm(person.name),
            [
              { text: t.cancel, style: 'cancel' },
              {
                text: t.delete,
                style: 'destructive',
                onPress: async () => {
                  await deleteBorrower(person.id);
                  router.back();
                },
              },
            ]
          );
        },
      },
      { text: t.cancel, style: 'cancel' },
    ]);
  };

  const handleSaveEdit = async () => {
    if (!editName.trim() || !editPhone.trim()) return;
    await updateBorrower(person.id, {
      name: editName.trim(),
      phone: editPhone.trim(),
      dueDate: editDueDate.trim() || undefined,
      note: editNote.trim() || undefined,
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {}
    );
    setEditVisible(false);
  };

  const handleDeleteTx = (txId: number, amount: number) => {
    Alert.alert(
      t.deleteTxTitle,
      t.deleteTxConfirm(formatAmount(amount, settings.currency)),
      [
        { text: t.cancel, style: 'cancel' },
        {
          text: t.delete,
          style: 'destructive',
          onPress: () => deleteTransaction(txId),
        },
      ]
    );
  };

  const renderTxRow = (
    tx: EnrichedTransaction,
    index: number,
    listLength: number,
    muted = false
  ) => {
    const isLent = tx.type === 'LENT';
    const isLast = index === listLength - 1;
    const afterNegative = tx.balanceAfter < 0;
    const txLabel = isLent
      ? tx.previousBalance < 0
        ? t.txPaidBack
        : t.txGaveHalat
      : tx.previousBalance <= 0
      ? t.txMoneyReceived
      : t.txRepaymentReceived;

    return (
      <Pressable
        key={tx.id}
        onLongPress={() => handleDeleteTx(tx.id, tx.amount)}
        style={({ pressed }) => [
          styles.txRow,
          muted && styles.txRowMuted,
          pressed && { backgroundColor: theme.colors.glassFillSubtle },
        ]}
      >
        <View
          style={[
            styles.txIcon,
            {
              backgroundColor: isLent
                ? theme.colors.dangerSoft
                : theme.colors.emeraldSoft,
            },
          ]}
        >
          <Ionicons
            name={isLent ? 'arrow-up-outline' : 'arrow-down-outline'}
            size={17}
            color={isLent ? theme.colors.danger : theme.colors.emerald}
          />
        </View>

        <View
          style={[
            styles.txBody,
            !isLast && {
              borderBottomWidth: StyleSheet.hairlineWidth,
              borderBottomColor: theme.colors.divider,
            },
          ]}
        >
          <View style={styles.txMeta}>
            <View style={styles.txTitleRow}>
              <Text
                style={[
                  theme.typography.body,
                  { color: theme.colors.textPrimary, fontWeight: '600' },
                ]}
              >
                {txLabel}
              </Text>
              {tx.isCycleSettler ? (
                <View
                  style={[
                    styles.inlinePill,
                    { backgroundColor: theme.colors.emeraldSoft },
                  ]}
                >
                  <Text
                    style={[
                      theme.typography.micro,
                      { color: theme.colors.emerald },
                    ]}
                  >
                    {t.pillSettled}
                  </Text>
                </View>
              ) : tx.didFlipDirection ? (
                <View
                  style={[
                    styles.inlinePill,
                    { backgroundColor: theme.colors.warningSoft },
                  ]}
                >
                  <Text
                    style={[
                      theme.typography.micro,
                      { color: theme.colors.warning },
                    ]}
                  >
                    {afterNegative ? t.pillOverpaid : t.pillFlipped}
                  </Text>
                </View>
              ) : null}
            </View>
            <Text
              numberOfLines={1}
              style={[
                theme.typography.caption,
                { color: theme.colors.textSecondary, marginTop: 2 },
              ]}
            >
              {formatShortDate(tx.created_at, settings.appLang)}
              {tx.note ? ` · ${tx.note}` : ''}
            </Text>
          </View>

          <View style={styles.txRight}>
            <View style={styles.txAmountCol}>
              <Text
                style={[
                  theme.typography.headline,
                  styles.tabular,
                  {
                    fontSize: 15,
                    color: isLent
                      ? theme.colors.textPrimary
                      : theme.colors.emerald,
                  },
                ]}
              >
                {isLent ? '+' : '-'}
                {formatAmount(tx.amount, settings.currency)}
              </Text>
              <Text
                style={[
                  theme.typography.micro,
                  styles.tabular,
                  {
                    color: afterNegative
                      ? theme.colors.warning
                      : theme.colors.textTertiary,
                    marginTop: 2,
                  },
                ]}
              >
                {afterNegative ? t.balOwePrefix : t.balDuePrefix}
                {formatAmount(tx.balanceAfter, settings.currency)}
              </Text>
            </View>

            <Pressable
              hitSlop={8}
              onPress={() => {
                const syncLink = buildAccountSyncLink({
                  senderName: settings.myName || undefined,
                  senderPhone: settings.myPhone || undefined,
                  transactions: personTransactions.map((existing) => ({
                    syncUid: existing.sync_uid || `mt_tx_${existing.id}`,
                    type: existing.type,
                    amount: existing.amount,
                    dateIso: existing.created_at,
                    note: existing.note,
                    dueDate: existing.due_date,
                  })),
                });
                const msg = buildTransactionMessage({
                  borrowerName: person.name,
                  type: tx.type,
                  amount: tx.amount,
                  previousBalance: tx.previousBalance,
                  newBalance: tx.balanceAfter,
                  note: tx.note,
                  dueDate: tx.due_date,
                  dateIso: tx.created_at,
                  currency: settings.currency,
                  lang: settings.whatsappLang,
                  syncLink,
                });
                openWhatsAppChat(person.phone, msg);
              }}
              style={styles.resendBtn}
            >
              <Ionicons
                name="logo-whatsapp"
                size={15}
                color={theme.colors.whatsapp}
              />
            </Pressable>
          </View>
        </View>
      </Pressable>
    );
  };

  return (
    <AmbientBackground>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + 10,
            paddingBottom: insets.bottom + 36,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Liquid Glass Navigation Bar */}
        <View style={styles.topBar}>
          <Pressable
            accessibilityLabel={t.backA11y}
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              router.back();
            }}
            style={theme.shadows.pill}
          >
            <GlassSurface
              tone="elevated"
              borderRadius={21}
              borderColor={theme.colors.specularBorderStrong}
              sheen="elevated"
              topHighlight
              bottomHighlight
              contentStyle={styles.circleBtn}
            >
              <Ionicons
                name="chevron-back"
                size={21}
                color={theme.colors.textPrimary}
              />
            </GlassSurface>
          </Pressable>

          <Pressable
            accessibilityLabel={t.accountOptionsA11y}
            onPress={handleOpenMenu}
            style={theme.shadows.pill}
          >
            <GlassSurface
              tone="elevated"
              borderRadius={21}
              borderColor={theme.colors.specularBorderStrong}
              sheen="elevated"
              topHighlight
              bottomHighlight
              contentStyle={styles.circleBtn}
            >
              <Ionicons
                name="ellipsis-horizontal"
                size={20}
                color={theme.colors.textPrimary}
              />
            </GlassSurface>
          </Pressable>
        </View>

        {/* Centered Apple Contacts-Style Profile Header */}
        <View style={styles.profileHeader}>
          <View style={[styles.largeAvatarWrap, theme.shadows.card]}>
            <GlassSurface
              tone="elevated"
              borderRadius={36}
              backgroundColor={
                isYouOwe ? theme.colors.warningSoft : theme.colors.avatarBg
              }
              borderColor={
                isYouOwe
                  ? theme.colors.warningBorder
                  : theme.colors.specularBorderStrong
              }
              sheen="elevated"
              topHighlight
              bottomHighlight
              contentStyle={styles.largeAvatar}
            >
              <Text
                style={[
                  styles.largeAvatarText,
                  {
                    color: isYouOwe
                      ? theme.colors.warning
                      : theme.colors.avatarText,
                  },
                ]}
              >
                {getInitials(person.name)}
              </Text>
            </GlassSurface>
          </View>

          <Text
            style={[
              theme.typography.title2,
              styles.personName,
              { color: theme.colors.textPrimary },
            ]}
          >
            {person.name}
          </Text>

          <Text
            style={[
              theme.typography.callout,
              { color: theme.colors.textSecondary, marginTop: 2 },
            ]}
          >
            {person.phone}
          </Text>

          <Text
            style={[
              theme.typography.heroAmount,
              styles.balanceText,
              {
                color: isYouOwe
                  ? theme.colors.warning
                  : isSettled
                  ? theme.colors.textSecondary
                  : theme.colors.textPrimary,
              },
            ]}
          >
            {formatAmount(person.balance, settings.currency)}
          </Text>

          {isYouOwe ? (
            <View
              style={[
                styles.headerStatusBadge,
                {
                  backgroundColor: theme.colors.warningSoft,
                  borderColor: theme.colors.warning,
                },
              ]}
            >
              <Ionicons
                name="arrow-redo-outline"
                size={14}
                color={theme.colors.warning}
              />
              <Text
                style={[
                  theme.typography.caption,
                  { color: theme.colors.warning, fontWeight: '600' },
                ]}
              >
                {t.youOwePerson(person.name)}
              </Text>
            </View>
          ) : isSettled && person.transactionCount > 0 ? (
            <View
              style={[
                styles.headerStatusBadge,
                {
                  backgroundColor: theme.colors.emeraldSoft,
                  borderColor: theme.colors.emeraldBorder,
                },
              ]}
            >
              <Ionicons
                name="checkmark-circle"
                size={14}
                color={theme.colors.emerald}
              />
              <Text
                style={[
                  theme.typography.caption,
                  { color: theme.colors.emerald, fontWeight: '600' },
                ]}
              >
                {t.settledStatus}
                {person.lastSettledAt
                  ? ` · ${formatShortDate(person.lastSettledAt, settings.appLang)}`
                  : ''}
              </Text>
            </View>
          ) : (
            <Text
              style={[
                theme.typography.caption,
                { color: theme.colors.textSecondary, marginTop: 2 },
              ]}
            >
              {isSettled ? t.noBalanceDue : t.theyOweYou}
              {person.due_date && isReceivable
                ? ` · ${t.dueDateLabel(person.due_date)}`
                : ''}
            </Text>
          )}
        </View>

        {/* 3 Minimalist Apple Liquid Glass Pill Action Buttons */}
        <View style={styles.actionRow}>
          <GlassButton
            title={isYouOwe ? t.btnPayBack : t.btnGave}
            icon="add"
            variant="glass"
            size="sm"
            onPress={() => openTxSheet('LENT')}
            style={styles.actionPill}
          />
          <GlassButton
            title={isReceivable ? t.btnReceived : t.btnTook}
            icon="checkmark"
            variant="glass"
            size="sm"
            onPress={() => openTxSheet('REPAID')}
            style={styles.actionPill}
          />
          <GlassButton
            title={t.btnWhatsApp}
            icon="logo-whatsapp"
            variant="whatsappGlass"
            size="sm"
            onPress={handleSendReminder}
            style={styles.actionPill}
          />
        </View>

        {/* State-Specific Summary Card */}
        {isReceivable ? (
          <GlassCard
            variant="subtle"
            radius={theme.radii.md}
            padding={16}
            style={styles.cycleCard}
          >
            <View style={styles.cycleHeaderRow}>
              <Text
                style={[
                  theme.typography.caption,
                  { color: theme.colors.textSecondary },
                ]}
              >
                {t.repaymentProgress}
              </Text>
              <Text
                style={[
                  theme.typography.caption,
                  styles.tabular,
                  { color: theme.colors.emerald, fontWeight: '600' },
                ]}
              >
                {t.percentRepaid(person.repaidPercent)}
              </Text>
            </View>

            <View
              style={[
                styles.progressTrack,
                { backgroundColor: theme.colors.divider },
              ]}
            >
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${person.repaidPercent}%`,
                    backgroundColor: theme.colors.emerald,
                  },
                ]}
              />
            </View>

            <View style={styles.miniSummaryRow}>
              <View style={styles.miniCol}>
                <Text
                  style={[
                    theme.typography.caption,
                    { color: theme.colors.textSecondary },
                  ]}
                >
                  {t.remaining}
                </Text>
                <Text
                  style={[
                    theme.typography.headline,
                    styles.tabular,
                    { color: theme.colors.textPrimary, marginTop: 2 },
                  ]}
                >
                  {formatAmount(person.balance, settings.currency)}
                </Text>
              </View>
              <View
                style={[
                  styles.miniVertDivider,
                  { backgroundColor: theme.colors.divider },
                ]}
              />
              <View style={styles.miniCol}>
                <Text
                  style={[
                    theme.typography.caption,
                    { color: theme.colors.textSecondary },
                  ]}
                >
                  {t.repaidLabel}
                </Text>
                <Text
                  style={[
                    theme.typography.headline,
                    styles.tabular,
                    { color: theme.colors.emerald, marginTop: 2 },
                  ]}
                >
                  {formatAmount(person.activeCycleRepaid, settings.currency)}
                </Text>
              </View>
            </View>
          </GlassCard>
        ) : isYouOwe ? (
          <GlassCard
            variant="subtle"
            radius={theme.radii.md}
            padding={16}
            style={styles.cycleCard}
          >
            <View style={styles.youOweRow}>
              <View
                style={[
                  styles.settledSummaryIcon,
                  { backgroundColor: theme.colors.warningSoft },
                ]}
              >
                <Ionicons
                  name="swap-horizontal"
                  size={18}
                  color={theme.colors.warning}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    theme.typography.callout,
                    { color: theme.colors.textPrimary, fontWeight: '600' },
                  ]}
                >
                  {t.youOweAmount(formatAmount(absBalance, settings.currency))}
                </Text>
                <Text
                  style={[
                    theme.typography.caption,
                    { color: theme.colors.textSecondary, marginTop: 2 },
                  ]}
                >
                  {t.youOweSubtext}
                </Text>
              </View>
              <GlassButton
                title={t.btnSettle}
                variant="glass"
                size="sm"
                onPress={() => openTxSheet('LENT', absBalance)}
              />
            </View>
          </GlassCard>
        ) : person.settledCyclesCount > 0 ? (
          <GlassCard
            variant="subtle"
            radius={theme.radii.md}
            padding={14}
            style={styles.cycleCard}
          >
            <View style={styles.settledSummaryRow}>
              <View
                style={[
                  styles.settledSummaryIcon,
                  { backgroundColor: theme.colors.emeraldSoft },
                ]}
              >
                <Ionicons
                  name="checkmark-done"
                  size={18}
                  color={theme.colors.emerald}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    theme.typography.callout,
                    { color: theme.colors.textPrimary, fontWeight: '600' },
                  ]}
                >
                  {t.allPreviousSettled}
                </Text>
                <Text
                  style={[
                    theme.typography.caption,
                    { color: theme.colors.textSecondary, marginTop: 2 },
                  ]}
                >
                  {t.completedCyclesSub(person.settledCyclesCount)}
                </Text>
              </View>
            </View>
          </GlassCard>
        ) : null}

        {/* Entry-wise Loan Breakdown (Auto-FIFO) */}
        {isReceivable && person.activeHalatEntries.length > 0 ? (
          <>
            <View style={styles.historyHeader}>
              <Text
                style={[
                  theme.typography.headline,
                  { color: theme.colors.textPrimary },
                ]}
              >
                {t.loanEntriesTitle}
              </Text>
              <Text
                style={[
                  theme.typography.caption,
                  { color: theme.colors.textSecondary },
                ]}
              >
                {t.entriesCount(person.activeHalatEntries.length)}
              </Text>
            </View>

            <GlassCard
              variant="regular"
              radius={theme.radii.lg}
              padding={0}
              style={styles.breakdownCard}
            >
              {person.activeHalatEntries.map((entry, index) => {
                const isLast = index === person.activeHalatEntries.length - 1;
                const isPaid = entry.status === 'PAID';
                const isPartial = entry.status === 'PARTIAL';
                const badgeBg = isPaid
                  ? theme.colors.emeraldSoft
                  : isPartial
                  ? theme.colors.warningSoft
                  : theme.colors.dangerSoft;
                const badgeColor = isPaid
                  ? theme.colors.emerald
                  : isPartial
                  ? theme.colors.warning
                  : theme.colors.danger;
                const badgeText = isPaid
                  ? t.statusPaid
                  : isPartial
                  ? t.statusPartial
                  : t.statusUnpaid;

                return (
                  <View
                    key={entry.transactionId}
                    style={[
                      styles.fifoRow,
                      isPaid && styles.txRowMuted,
                      !isLast && {
                        borderBottomWidth: StyleSheet.hairlineWidth,
                        borderBottomColor: theme.colors.divider,
                      },
                    ]}
                  >
                    <View style={styles.fifoTopRow}>
                      <View style={styles.fifoTitleWrap}>
                        <Text
                          numberOfLines={1}
                          style={[
                            theme.typography.body,
                            {
                              color: theme.colors.textPrimary,
                              fontWeight: '600',
                              textDecorationLine: isPaid
                                ? 'line-through'
                                : 'none',
                            },
                          ]}
                        >
                          {entry.note || t.defaultHalatName}
                        </Text>
                        <View
                          style={[
                            styles.inlinePill,
                            { backgroundColor: badgeBg },
                          ]}
                        >
                          <Text
                            style={[
                              theme.typography.micro,
                              { color: badgeColor },
                            ]}
                          >
                            {badgeText}
                          </Text>
                        </View>
                      </View>

                      <Text
                        style={[
                          theme.typography.headline,
                          styles.tabular,
                          {
                            fontSize: 15,
                            color: isPaid
                              ? theme.colors.emerald
                              : theme.colors.textPrimary,
                          },
                        ]}
                      >
                        {isPaid
                          ? formatAmount(0, settings.currency)
                          : formatAmount(
                              entry.remainingAmount,
                              settings.currency
                            )}
                      </Text>
                    </View>

                    <View style={styles.fifoBottomRow}>
                      <Text
                        style={[
                          theme.typography.caption,
                          { color: theme.colors.textSecondary },
                        ]}
                      >
                        {formatShortDate(entry.createdAt, settings.appLang)}
                        {entry.dueDate && !isPaid
                          ? ` · ${t.dueDateLabel(entry.dueDate)}`
                          : ''}
                      </Text>
                      <Text
                        style={[
                          theme.typography.caption,
                          styles.tabular,
                          { color: theme.colors.textTertiary },
                        ]}
                      >
                        {isPaid
                          ? t.amountCleared(
                              formatAmount(
                                entry.effectiveAmount,
                                settings.currency
                              )
                            )
                          : isPartial
                          ? t.amountOfPaid(
                              formatAmount(
                                entry.repaidAmount,
                                settings.currency
                              ),
                              formatAmount(
                                entry.effectiveAmount,
                                settings.currency
                              )
                            )
                          : t.amountOfTotal(
                              formatAmount(
                                entry.effectiveAmount,
                                settings.currency
                              )
                            )}
                      </Text>
                    </View>

                    {isPartial ? (
                      <View
                        style={[
                          styles.fifoProgressTrack,
                          { backgroundColor: theme.colors.divider },
                        ]}
                      >
                        <View
                          style={[
                            styles.fifoProgressFill,
                            {
                              width: `${entry.repaidPercent}%`,
                              backgroundColor: theme.colors.emerald,
                            },
                          ]}
                        />
                      </View>
                    ) : null}
                  </View>
                );
              })}
            </GlassCard>
          </>
        ) : null}

        {/* Current Transactions */}
        {activeCycleTxs.length > 0 ? (
          <>
            <View style={styles.historyHeader}>
              <Text
                style={[
                  theme.typography.headline,
                  { color: theme.colors.textPrimary },
                ]}
              >
                {t.currentTransactions}
              </Text>
              <Text
                style={[
                  theme.typography.caption,
                  { color: theme.colors.textSecondary },
                ]}
              >
                {t.recordsCount(activeCycleTxs.length)}
              </Text>
            </View>

            <GlassCard
              variant="regular"
              radius={theme.radii.lg}
              padding={0}
              style={styles.historyCard}
            >
              {activeCycleTxs.map((tx, index) =>
                renderTxRow(tx, index, activeCycleTxs.length, false)
              )}
            </GlassCard>
          </>
        ) : null}

        {/* Past Settled History Section */}
        {settledHistoryTxs.length > 0 ? (
          <>
            <View
              style={[
                styles.historyHeader,
                activeCycleTxs.length > 0 && { marginTop: 20 },
              ]}
            >
              <Text
                style={[
                  theme.typography.headline,
                  { color: theme.colors.textPrimary },
                ]}
              >
                {t.pastSettledHistory}
              </Text>
              <Text
                style={[
                  theme.typography.caption,
                  { color: theme.colors.textSecondary },
                ]}
              >
                {t.recordsCount(settledHistoryTxs.length)}
              </Text>
            </View>

            <GlassCard
              variant="subtle"
              radius={theme.radii.lg}
              padding={0}
              style={styles.historyCard}
            >
              {settledHistoryTxs.map((tx, index) =>
                renderTxRow(
                  tx,
                  index,
                  settledHistoryTxs.length,
                  activeCycleTxs.length > 0
                )
              )}
            </GlassCard>
          </>
        ) : null}

        {personTransactions.length === 0 ? (
          <GlassCard
            variant="subtle"
            radius={theme.radii.lg}
            padding={24}
            style={styles.emptyHistory}
            contentStyle={styles.emptyHistoryContent}
          >
            <Text
              style={[
                theme.typography.callout,
                { color: theme.colors.textSecondary, textAlign: 'center' },
              ]}
            >
              {t.emptyPersonHistory}
            </Text>
          </GlassCard>
        ) : null}
      </ScrollView>

      {/* Authentic Apple Cash-Style Liquid Glass Bottom Sheet */}
      <GlassModal
        visible={txSheetVisible}
        onClose={() => setTxSheetVisible(false)}
        title={
          txType === 'LENT'
            ? isYouOwe
              ? t.sheetTitlePayBack
              : t.sheetTitleGiveHalat
            : isReceivable
            ? t.sheetTitleReceiveRepayment
            : t.sheetTitleReceiveMoney
        }
        presentation="sheet"
      >
        <ScrollView
          contentContainerStyle={styles.sheetContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          {/* Giant Centered Tabular Amount Input in a Liquid Glass Well */}
          <GlassSurface
            tone="subtle"
            borderRadius={theme.radii.lg}
            borderColor={theme.colors.specularBorder}
            sheen="subtle"
            topHighlight
            contentStyle={styles.amountHeroWrap}
          >
            <Text
              style={[
                styles.currencyPrefix,
                { color: theme.colors.textSecondary },
              ]}
            >
              {settings.currency}
            </Text>
            <TextInput
              value={amountText}
              onChangeText={(val) => {
                setAmountText(val);
                if (txError) setTxError('');
              }}
              placeholder="0"
              placeholderTextColor={theme.colors.textTertiary}
              keyboardType="decimal-pad"
              keyboardAppearance={theme.isDark ? 'dark' : 'light'}
              autoFocus
              style={[
                styles.amountHeroInput,
                { color: theme.colors.textPrimary },
              ]}
            />
          </GlassSurface>

          {/* 1-Tap Quick Chips */}
          {((txType === 'REPAID' && isReceivable) ||
            (txType === 'LENT' && isYouOwe)) &&
          absBalance > 0 ? (
            <View style={styles.quickChipsRow}>
              <Pressable
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setAmountText(String(absBalance));
                  setTxError('');
                }}
              >
                <GlassSurface
                  tone="subtle"
                  borderRadius={theme.radii.pill}
                  borderColor={theme.colors.emeraldBorder}
                  backgroundColor={theme.colors.emeraldSoft}
                  sheen="none"
                  topHighlight={false}
                  contentStyle={styles.quickChip}
                >
                  <Text
                    style={[
                      theme.typography.caption,
                      styles.tabular,
                      { color: theme.colors.emerald, fontWeight: '600' },
                    ]}
                  >
                    {t.chipFull(formatAmount(absBalance, settings.currency))}
                  </Text>
                </GlassSurface>
              </Pressable>

              {absBalance >= 2 ? (
                <Pressable
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    const half = roundCurrency(absBalance / 2);
                    setAmountText(String(half));
                    setTxError('');
                  }}
                >
                  <GlassSurface
                    tone="subtle"
                    borderRadius={theme.radii.pill}
                    borderColor={theme.colors.specularBorderSubtle}
                    sheen="none"
                    topHighlight={false}
                    contentStyle={styles.quickChip}
                  >
                    <Text
                      style={[
                        theme.typography.caption,
                        styles.tabular,
                        { color: theme.colors.textSecondary, fontWeight: '600' },
                      ]}
                    >
                      {t.chipHalf(
                        formatAmount(
                          roundCurrency(absBalance / 2),
                          settings.currency
                        )
                      )}
                    </Text>
                  </GlassSurface>
                </Pressable>
              ) : null}
            </View>
          ) : null}

          {/* Live Signed New Balance Preview */}
          {previewNewBalance !== null ? (
            <View style={styles.previewWrap}>
              <Text
                style={[
                  theme.typography.caption,
                  styles.tabular,
                  {
                    color:
                      previewNewBalance === 0
                        ? theme.colors.emerald
                        : previewNewBalance < 0
                        ? theme.colors.warning
                        : theme.colors.textSecondary,
                    fontWeight: '600',
                  },
                ]}
              >
                {previewNewBalance === 0
                  ? t.previewWillSettle(formatAmount(0, settings.currency))
                  : previewNewBalance < 0
                  ? txType === 'REPAID' && isReceivable
                    ? t.previewOverpayment(
                        formatAmount(previewNewBalance, settings.currency)
                      )
                    : t.previewYouWillOwe(
                        formatAmount(previewNewBalance, settings.currency)
                      )
                  : t.previewNewReceivable(
                      formatAmount(previewNewBalance, settings.currency)
                    )}
              </Text>
            </View>
          ) : null}

          {/* Inset Grouped Glass Form Rows */}
          <GlassSurface
            tone="input"
            borderRadius={theme.radii.md}
            borderColor={theme.colors.specularBorderSubtle}
            sheen="subtle"
            topHighlight={false}
          >
            <View
              style={[
                styles.sheetRow,
                {
                  borderBottomWidth: StyleSheet.hairlineWidth,
                  borderBottomColor: theme.colors.divider,
                },
              ]}
            >
              <Text
                style={[
                  theme.typography.callout,
                  { color: theme.colors.textSecondary },
                ]}
              >
                {t.fieldNote}
              </Text>
              <TextInput
                value={txNote}
                onChangeText={setTxNote}
                placeholder={t.notePlaceholder}
                placeholderTextColor={theme.colors.placeholder}
                keyboardAppearance={theme.isDark ? 'dark' : 'light'}
                style={[
                  theme.typography.callout,
                  styles.sheetRowInput,
                  { color: theme.colors.textPrimary },
                ]}
              />
            </View>

            {txType === 'LENT' ? (
              <View
                style={[
                  styles.sheetRow,
                  {
                    borderBottomWidth: StyleSheet.hairlineWidth,
                    borderBottomColor: theme.colors.divider,
                  },
                ]}
              >
                <Text
                  style={[
                    theme.typography.callout,
                    { color: theme.colors.textSecondary },
                  ]}
                >
                  {t.fieldReturnDate}
                </Text>
                <TextInput
                  value={txDueDate}
                  onChangeText={setTxDueDate}
                  placeholder={t.returnDatePlaceholder}
                  placeholderTextColor={theme.colors.placeholder}
                  keyboardAppearance={theme.isDark ? 'dark' : 'light'}
                  style={[
                    theme.typography.callout,
                    styles.sheetRowInput,
                    { color: theme.colors.textPrimary },
                  ]}
                />
              </View>
            ) : null}

            <View style={styles.sheetRow}>
              <Text
                style={[
                  theme.typography.callout,
                  { color: theme.colors.textPrimary },
                ]}
              >
                {t.sendViaWhatsApp}
              </Text>
              <Switch
                value={sendViaWhatsApp}
                onValueChange={(val) => {
                  Haptics.selectionAsync().catch(() => {});
                  setSendViaWhatsApp(val);
                }}
                trackColor={{
                  false: theme.colors.glassFillSubtle,
                  true: theme.colors.emerald,
                }}
                thumbColor="#FFFFFF"
              />
            </View>
          </GlassSurface>

          {txError ? (
            <Text
              style={[
                theme.typography.caption,
                { color: theme.colors.danger, textAlign: 'center' },
              ]}
            >
              {txError}
            </Text>
          ) : null}

          <GlassButton
            title={sendViaWhatsApp ? t.ctaSaveAndWhatsApp : t.ctaSaveTx}
            variant={sendViaWhatsApp ? 'whatsapp' : 'primary'}
            size="lg"
            fullWidth
            loading={submitting}
            onPress={handleSaveTransaction}
            style={styles.sheetCta}
          />
        </ScrollView>
      </GlassModal>

      {/* Edit Account Modal */}
      <GlassModal
        visible={editVisible}
        onClose={() => setEditVisible(false)}
        title={t.editAccountTitle}
        presentation="sheet"
      >
        <ScrollView
          contentContainerStyle={styles.editForm}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          <GlassInput
            label={t.fieldFullName}
            value={editName}
            onChangeText={setEditName}
          />
          <GlassInput
            label={t.fieldWhatsAppNumber}
            value={editPhone}
            onChangeText={setEditPhone}
            keyboardType="phone-pad"
          />
          <GlassInput
            label={t.fieldReturnDate}
            value={editDueDate}
            onChangeText={setEditDueDate}
            placeholder={t.returnDatePlaceholder}
          />
          <GlassInput
            label={t.fieldNote}
            value={editNote}
            onChangeText={setEditNote}
          />
          <GlassButton
            title={t.ctaSaveChanges}
            variant="primary"
            size="lg"
            fullWidth
            onPress={handleSaveEdit}
            style={{ marginTop: 6 }}
          />
        </ScrollView>
      </GlassModal>
    </AmbientBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 20,
  },
  notFound: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  circleBtn: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileHeader: {
    alignItems: 'center',
    marginTop: 6,
    marginBottom: 22,
  },
  largeAvatarWrap: {
    borderRadius: 36,
    marginBottom: 12,
  },
  largeAvatar: {
    width: 72,
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
  },
  largeAvatarText: {
    fontSize: 24,
    fontWeight: '600',
    letterSpacing: -0.4,
  },
  personName: {
    textAlign: 'center',
  },
  balanceText: {
    marginTop: 14,
  },
  headerStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 9999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 18,
  },
  actionPill: {
    flex: 1,
  },
  cycleCard: {
    marginBottom: 20,
  },
  cycleHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 14,
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  miniSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  miniCol: {
    flex: 1,
    alignItems: 'center',
  },
  miniVertDivider: {
    width: StyleSheet.hairlineWidth,
    height: 32,
  },
  settledSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  youOweRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  settledSummaryIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabular: {
    fontVariant: ['tabular-nums'],
  },
  breakdownCard: {
    overflow: 'hidden',
    marginBottom: 20,
  },
  fifoRow: {
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  fifoTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  fifoTitleWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  fifoBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  fifoProgressTrack: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
    marginTop: 8,
  },
  fifoProgressFill: {
    height: '100%',
    borderRadius: 2,
  },
  historyHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  historyCard: {
    overflow: 'hidden',
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 14,
  },
  txRowMuted: {
    opacity: 0.72,
  },
  txIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  txBody: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 13,
    paddingRight: 14,
  },
  txMeta: {
    flex: 1,
    paddingRight: 10,
  },
  txTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  inlinePill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  txRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  txAmountCol: {
    alignItems: 'flex-end',
  },
  resendBtn: {
    padding: 4,
  },
  emptyHistory: {
    width: '100%',
  },
  emptyHistoryContent: {
    alignItems: 'center',
  },
  sheetContent: {
    gap: 14,
  },
  amountHeroWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  currencyPrefix: {
    fontSize: 34,
    fontWeight: '700',
    marginRight: 4,
  },
  amountHeroInput: {
    fontSize: 44,
    fontWeight: '700',
    letterSpacing: -1,
    fontVariant: ['tabular-nums'],
    minWidth: 72,
    textAlign: 'center',
    paddingVertical: 0,
  },
  quickChipsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    marginTop: -4,
  },
  quickChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  previewWrap: {
    alignItems: 'center',
    marginTop: -4,
  },
  sheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    minHeight: 48,
    gap: 12,
  },
  sheetRowInput: {
    flex: 1,
    textAlign: 'right',
    paddingVertical: 10,
  },
  sheetCta: {
    marginTop: 2,
  },
  editForm: {
    gap: 12,
  },
});
