import React, { useMemo, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useGlassTheme } from '../../theme';
import {
  AmbientBackground,
  GlassButton,
  GlassCard,
  GlassSegmentedControl,
  GlassSurface,
} from '../../components/glass';
import { useMoneyTrap } from '../../db/MoneyTrapContext';
import { TitlePeekMascot } from '../../components/TitlePeekMascot';
import { formatAmount, formatShortDate, getInitials } from '../../utils/format';

type ListTab = 'RECEIVABLE' | 'YOU_OWE' | 'SETTLED';

export default function OverviewScreen() {
  const { theme } = useGlassTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const {
    borrowers,
    summary,
    settings,
    t,
    refresh,
    openAddPersonModal,
  } = useMoneyTrap();

  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState<ListTab>('RECEIVABLE');
  const [refreshing, setRefreshing] = useState(false);
  const [peekTrigger, setPeekTrigger] = useState(0);

  const filteredBorrowers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return borrowers.filter((b) => {
      const matchesTab =
        activeTab === 'RECEIVABLE'
          ? b.balance > 0
          : activeTab === 'YOU_OWE'
          ? b.balance < 0
          : b.balance === 0;
      if (!matchesTab) return false;
      if (!q) return true;
      return (
        b.name.toLowerCase().includes(q) ||
        b.phone.toLowerCase().includes(q)
      );
    });
  }, [borrowers, activeTab, query]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refresh();
    } finally {
      setRefreshing(false);
    }
  };

  const hasAnyBorrowers = borrowers.length > 0;

  return (
    <AmbientBackground>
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
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={theme.colors.textSecondary}
          />
        }
      >
        {/* iOS Large Title Header */}
        <View style={styles.header}>
          <View style={styles.titleCluster}>
            <Pressable
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                setPeekTrigger((c) => c + 1);
              }}
              style={styles.titleMask}
            >
              <Text
                numberOfLines={1}
                style={[
                  styles.appTitle,
                  { color: theme.colors.textPrimary },
                ]}
              >
                {t.appName}
              </Text>
            </Pressable>
            <TitlePeekMascot triggerCount={peekTrigger} />
          </View>

          <Pressable
            accessibilityLabel={t.openSettingsA11y}
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              router.push('/(tabs)/settings');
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
              contentStyle={styles.headerIconBtn}
            >
              <Ionicons
                name="options-outline"
                size={20}
                color={theme.colors.textPrimary}
              />
            </GlassSurface>
          </Pressable>
        </View>

        {/* Hero Apple Wallet Liquid Glass Summary Card */}
        <GlassCard
          variant="elevated"
          radius={theme.radii.xl}
          padding={22}
          style={styles.heroCard}
        >
          <View style={styles.heroTopRow}>
            <Text
              style={[
                theme.typography.callout,
                { color: theme.colors.textSecondary },
              ]}
            >
              {t.totalReceivable}
            </Text>

            {summary.totalYouOwe > 0 ? (
              <Pressable
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setActiveTab('YOU_OWE');
                }}
              >
                <GlassSurface
                  tone="subtle"
                  borderRadius={theme.radii.pill}
                  backgroundColor={theme.colors.warningSoft}
                  borderColor={theme.colors.warningBorder}
                  sheen="subtle"
                  topHighlight
                  contentStyle={styles.statusBadge}
                >
                  <Text
                    style={[
                      theme.typography.caption,
                      styles.tabular,
                      { color: theme.colors.warning, fontWeight: '600' },
                    ]}
                  >
                    {t.youOweBadge(
                      formatAmount(summary.totalYouOwe, settings.currency)
                    )}
                  </Text>
                </GlassSurface>
              </Pressable>
            ) : (
              <GlassSurface
                tone="subtle"
                borderRadius={theme.radii.pill}
                backgroundColor={
                  summary.activeCount > 0
                    ? theme.colors.accentSoft
                    : theme.colors.emeraldSoft
                }
                borderColor={
                  summary.activeCount > 0
                    ? theme.colors.accentBorder
                    : theme.colors.emeraldBorder
                }
                sheen="subtle"
                topHighlight
                contentStyle={styles.statusBadge}
              >
                <Text
                  style={[
                    theme.typography.caption,
                    {
                      color:
                        summary.activeCount > 0
                          ? theme.colors.accent
                          : theme.colors.emerald,
                      fontWeight: '600',
                    },
                  ]}
                >
                  {summary.activeCount > 0
                    ? t.activeCountBadge(summary.activeCount)
                    : t.allSettled}
                </Text>
              </GlassSurface>
            )}
          </View>

          <Text
            style={[
              theme.typography.heroAmount,
              styles.heroAmount,
              { color: theme.colors.textPrimary },
            ]}
          >
            {formatAmount(summary.totalActiveHalat, settings.currency)}
          </Text>

          <View style={styles.metricsRow}>
            <GlassSurface
              tone="subtle"
              borderRadius={theme.radii.md}
              borderColor={theme.colors.specularBorderSubtle}
              sheen="subtle"
              topHighlight
              style={styles.metricTile}
              contentStyle={styles.metricCol}
            >
              <View style={styles.metricLabelRow}>
                <View
                  style={[
                    styles.dot,
                    { backgroundColor: theme.colors.danger },
                  ]}
                />
                <Text
                  numberOfLines={1}
                  style={[
                    theme.typography.caption,
                    { color: theme.colors.textSecondary },
                  ]}
                >
                  {t.givenThisMonth}
                </Text>
              </View>
              <Text
                style={[
                  theme.typography.headline,
                  styles.tabular,
                  { color: theme.colors.textPrimary },
                ]}
              >
                {formatAmount(summary.thisMonthLent, settings.currency)}
              </Text>
            </GlassSurface>

            <GlassSurface
              tone="subtle"
              borderRadius={theme.radii.md}
              borderColor={theme.colors.specularBorderSubtle}
              sheen="subtle"
              topHighlight
              style={styles.metricTile}
              contentStyle={styles.metricCol}
            >
              <View style={styles.metricLabelRow}>
                <View
                  style={[
                    styles.dot,
                    { backgroundColor: theme.colors.emerald },
                  ]}
                />
                <Text
                  numberOfLines={1}
                  style={[
                    theme.typography.caption,
                    { color: theme.colors.textSecondary },
                  ]}
                >
                  {t.receivedThisMonth}
                </Text>
              </View>
              <Text
                style={[
                  theme.typography.headline,
                  styles.tabular,
                  { color: theme.colors.emerald },
                ]}
              >
                {formatAmount(summary.thisMonthRepaid, settings.currency)}
              </Text>
            </GlassSurface>
          </View>
        </GlassCard>

        {/* iOS Liquid Glass Search Pill */}
        <View style={[styles.searchWrap, theme.shadows.subtle]}>
          <GlassSurface
            tone="input"
            borderRadius={theme.radii.pill}
            borderColor={theme.colors.specularBorder}
            sheen="subtle"
            topHighlight
            contentStyle={styles.searchRow}
          >
            <Ionicons
              name="search"
              size={17}
              color={theme.colors.textTertiary}
            />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder={t.searchPeoplePlaceholder}
              placeholderTextColor={theme.colors.placeholder}
              keyboardAppearance={theme.isDark ? 'dark' : 'light'}
              style={[
                theme.typography.body,
                styles.searchInput,
                { color: theme.colors.textPrimary },
              ]}
            />
            {query.length > 0 ? (
              <Pressable onPress={() => setQuery('')} hitSlop={8}>
                <Ionicons
                  name="close-circle"
                  size={17}
                  color={theme.colors.textTertiary}
                />
              </Pressable>
            ) : null}
          </GlassSurface>
        </View>

        {/* 3-Way Liquid Glass Segmented Control: To Receive / To Pay / Settled */}
        <GlassSegmentedControl
          value={activeTab}
          onChange={setActiveTab}
          style={styles.tabRow}
          options={[
            {
              value: 'RECEIVABLE',
              label: t.tabToReceive,
              count: summary.activeCount,
              accentColor: theme.colors.accent,
            },
            {
              value: 'YOU_OWE',
              label: t.tabToPay,
              count: summary.youOweCount,
              accentColor: theme.colors.warning,
              badgeSoftBg: theme.colors.warningSoft,
            },
            {
              value: 'SETTLED',
              label: t.tabSettled,
              count: summary.settledCount,
              accentColor: theme.colors.emerald,
            },
          ]}
        />

        {/* Authentic iOS Inset Grouped Liquid Glass List */}
        {filteredBorrowers.length > 0 ? (
          <GlassCard
            variant="regular"
            radius={theme.radii.lg}
            padding={0}
            style={styles.groupCard}
          >
            {filteredBorrowers.map((person, index) => {
              const isSettled = person.balance === 0;
              const isYouOwe = person.balance < 0;
              const isLast = index === filteredBorrowers.length - 1;
              const hasPartialRepayment =
                person.balance > 0 && person.activeCycleRepaid > 0;

              let subtitle: string;
              if (isSettled) {
                const settledDate =
                  person.lastSettledAt ?? person.lastActivityAt;
                subtitle = settledDate
                  ? t.settledOn(formatShortDate(settledDate, settings.appLang))
                  : t.noTransactionsYet;
              } else if (isYouOwe) {
                subtitle = person.lastActivityAt
                  ? t.youOweUpdated(
                      formatShortDate(person.lastActivityAt, settings.appLang)
                    )
                  : t.youOweLabel;
              } else if (person.due_date) {
                subtitle = hasPartialRepayment
                  ? t.dueAndPaid(person.due_date, person.repaidPercent)
                  : t.dueDateLabel(person.due_date);
              } else if (hasPartialRepayment) {
                subtitle = t.paidSummary(
                  person.repaidPercent,
                  formatAmount(person.activeCycleRepaid, settings.currency)
                );
              } else {
                subtitle = person.phone;
              }

              return (
                <Pressable
                  key={person.id}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    router.push(`/person/${person.id}`);
                  }}
                  style={({ pressed }) => [
                    styles.personRow,
                    pressed && { backgroundColor: theme.colors.glassFillSubtle },
                  ]}
                >
                  <GlassSurface
                    tone="subtle"
                    borderRadius={21}
                    backgroundColor={
                      isYouOwe ? theme.colors.warningSoft : theme.colors.avatarBg
                    }
                    borderColor={
                      isYouOwe
                        ? theme.colors.warningBorder
                        : theme.colors.specularBorder
                    }
                    sheen="subtle"
                    topHighlight
                    style={styles.avatarWrap}
                    contentStyle={styles.avatar}
                  >
                    <Text
                      style={[
                        styles.avatarText,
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

                  <View
                    style={[
                      styles.personBody,
                      !isLast && {
                        borderBottomWidth: StyleSheet.hairlineWidth,
                        borderBottomColor: theme.colors.divider,
                      },
                    ]}
                  >
                    <View style={styles.personMeta}>
                      <Text
                        numberOfLines={1}
                        style={[
                          theme.typography.headline,
                          { color: theme.colors.textPrimary, fontSize: 16 },
                        ]}
                      >
                        {person.name}
                      </Text>
                      <Text
                        numberOfLines={1}
                        style={[
                          theme.typography.caption,
                          { color: theme.colors.textSecondary, marginTop: 2 },
                        ]}
                      >
                        {subtitle}
                      </Text>
                      {hasPartialRepayment ? (
                        <View
                          style={[
                            styles.miniProgressTrack,
                            { backgroundColor: theme.colors.divider },
                          ]}
                        >
                          <View
                            style={[
                              styles.miniProgressFill,
                              {
                                width: `${person.repaidPercent}%`,
                                backgroundColor: theme.colors.emerald,
                              },
                            ]}
                          />
                        </View>
                      ) : null}
                    </View>

                    <View style={styles.personRight}>
                      <View style={styles.balanceCol}>
                        <Text
                          style={[
                            theme.typography.headline,
                            styles.tabular,
                            {
                              color: isYouOwe
                                ? theme.colors.warning
                                : isSettled
                                ? theme.colors.textSecondary
                                : theme.colors.textPrimary,
                              fontSize: 16,
                            },
                          ]}
                        >
                          {formatAmount(person.balance, settings.currency)}
                        </Text>
                        {isYouOwe ? (
                          <Text
                            style={[
                              theme.typography.micro,
                              { color: theme.colors.warning, marginTop: 1 },
                            ]}
                          >
                            {t.youOweLabel}
                          </Text>
                        ) : isSettled && person.transactionCount > 0 ? (
                          <Ionicons
                            name="checkmark-circle"
                            size={15}
                            color={theme.colors.emerald}
                            style={styles.settledIcon}
                          />
                        ) : null}
                      </View>

                      <Ionicons
                        name="chevron-forward"
                        size={16}
                        color={theme.colors.textTertiary}
                      />
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </GlassCard>
        ) : (
          <GlassCard
            variant="subtle"
            radius={theme.radii.lg}
            padding={28}
            style={styles.emptyCard}
            contentStyle={styles.emptyCardContent}
          >
            <View
              style={[
                styles.emptyIconWrap,
                {
                  backgroundColor:
                    activeTab === 'RECEIVABLE' &&
                    hasAnyBorrowers &&
                    !query.trim()
                      ? theme.colors.emeraldSoft
                      : activeTab === 'YOU_OWE'
                      ? theme.colors.warningSoft
                      : theme.colors.accentSoft,
                },
              ]}
            >
              <Ionicons
                name={
                  activeTab === 'RECEIVABLE' && hasAnyBorrowers && !query.trim()
                    ? 'checkmark-done-outline'
                    : activeTab === 'YOU_OWE'
                    ? 'wallet-outline'
                    : 'people-outline'
                }
                size={28}
                color={
                  activeTab === 'RECEIVABLE' && hasAnyBorrowers && !query.trim()
                    ? theme.colors.emerald
                    : activeTab === 'YOU_OWE'
                    ? theme.colors.warning
                    : theme.colors.accent
                }
              />
            </View>
            <Text
              style={[
                theme.typography.headline,
                { color: theme.colors.textPrimary, marginTop: 14 },
              ]}
            >
              {query.trim()
                ? t.noMatchingAccounts
                : !hasAnyBorrowers
                ? t.noAccountsYet
                : activeTab === 'RECEIVABLE'
                ? t.noActiveReceivables
                : activeTab === 'YOU_OWE'
                ? t.dontOweAnyone
                : t.noSettledAccountsYet}
            </Text>
            <Text
              style={[
                theme.typography.callout,
                styles.emptySubtext,
                { color: theme.colors.textSecondary },
              ]}
            >
              {query.trim()
                ? t.noMatchesForQuery(query.trim())
                : !hasAnyBorrowers
                ? t.emptyFirstPersonSub
                : activeTab === 'RECEIVABLE'
                ? t.emptyReceivablesSub
                : activeTab === 'YOU_OWE'
                ? t.emptyYouOweSub
                : t.emptySettledSub}
            </Text>
            {!query.trim() && !hasAnyBorrowers ? (
              <GlassButton
                title={t.addFirstPerson}
                icon="add"
                variant="primary"
                size="md"
                onPress={openAddPersonModal}
                style={styles.emptyCta}
              />
            ) : !query.trim() &&
              activeTab === 'RECEIVABLE' &&
              summary.youOweCount > 0 ? (
              <GlassButton
                title={t.viewToPay(summary.youOweCount)}
                variant="glass"
                size="sm"
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setActiveTab('YOU_OWE');
                }}
                style={styles.emptyCta}
              />
            ) : !query.trim() &&
              activeTab === 'RECEIVABLE' &&
              summary.settledCount > 0 ? (
              <GlassButton
                title={t.viewSettled(summary.settledCount)}
                variant="glass"
                size="sm"
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setActiveTab('SETTLED');
                }}
                style={styles.emptyCta}
              />
            ) : null}
          </GlassCard>
        )}
      </ScrollView>
    </AmbientBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
    gap: 8,
  },
  titleCluster: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'visible',
  },
  titleMask: {
    zIndex: 3,
  },
  appTitle: {
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  headerIconBtn: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCard: {
    marginBottom: 16,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusBadge: {
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  heroAmount: {
    marginTop: 6,
    marginBottom: 16,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  metricTile: {
    flex: 1,
  },
  metricCol: {
    paddingHorizontal: 13,
    paddingVertical: 11,
    gap: 4,
  },
  metricLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  tabular: {
    fontVariant: ['tabular-nums'],
  },
  searchWrap: {
    marginBottom: 14,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    height: 44,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 0,
  },
  tabRow: {
    marginBottom: 14,
  },
  avatarWrap: {
    marginRight: 13,
  },
  groupCard: {
    overflow: 'hidden',
  },
  personRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 16,
  },
  avatar: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  personBody: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingRight: 14,
  },
  personMeta: {
    flex: 1,
    paddingRight: 12,
  },
  miniProgressTrack: {
    height: 3,
    borderRadius: 2,
    overflow: 'hidden',
    marginTop: 7,
    maxWidth: 130,
  },
  miniProgressFill: {
    height: '100%',
    borderRadius: 2,
  },
  personRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  balanceCol: {
    alignItems: 'flex-end',
  },
  settledIcon: {
    marginTop: 2,
  },
  emptyCard: {
    width: '100%',
  },
  emptyCardContent: {
    alignItems: 'center',
  },
  emptyIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptySubtext: {
    textAlign: 'center',
    marginTop: 6,
    maxWidth: 260,
  },
  emptyCta: {
    marginTop: 18,
  },
});
