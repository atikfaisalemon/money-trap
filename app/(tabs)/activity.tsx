import React, { useMemo, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useGlassTheme } from '../../theme';
import {
  AmbientBackground,
  GlassCard,
  GlassSegmentedControl,
  GlassSurface,
} from '../../components/glass';
import { useMoneyTrap } from '../../db/MoneyTrapContext';
import { formatAmount, formatShortDate } from '../../utils/format';

type FilterMode = 'ALL' | 'LENT' | 'REPAID';

export default function ActivityScreen() {
  const { theme } = useGlassTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { transactions, settings, t, refresh } = useMoneyTrap();

  const [filter, setFilter] = useState<FilterMode>('ALL');
  const [refreshing, setRefreshing] = useState(false);

  const filtered = useMemo(() => {
    if (filter === 'ALL') return transactions;
    return transactions.filter((tx) => tx.type === filter);
  }, [transactions, filter]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refresh();
    } finally {
      setRefreshing(false);
    }
  };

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
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={theme.colors.textSecondary}
          />
        }
      >
        <Text
          style={[
            theme.typography.largeTitle,
            styles.title,
            { color: theme.colors.textPrimary },
          ]}
        >
          {t.transactionsTitle}
        </Text>

        {/* Liquid Glass Filter Segmented Control */}
        <GlassSegmentedControl
          value={filter}
          onChange={setFilter}
          style={styles.filterRow}
          options={[
            { value: 'ALL', label: t.filterAll, accentColor: theme.colors.accent },
            { value: 'LENT', label: t.filterGiven, accentColor: theme.colors.danger },
            { value: 'REPAID', label: t.filterReceived, accentColor: theme.colors.emerald },
          ]}
        />

        {/* Inset Grouped Activity Timeline */}
        {filtered.length > 0 ? (
          <GlassCard variant="regular" radius={theme.radii.lg} padding={0}>
            {filtered.map((tx, index) => {
              const isLent = tx.type === 'LENT';
              const isLast = index === filtered.length - 1;
              return (
                <Pressable
                  key={tx.id}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    router.push(`/person/${tx.borrower_id}`);
                  }}
                  style={({ pressed }) => [
                    styles.txRow,
                    pressed && { backgroundColor: theme.colors.glassFillSubtle },
                  ]}
                >
                  <GlassSurface
                    tone="subtle"
                    borderRadius={19}
                    backgroundColor={
                      isLent
                        ? theme.colors.dangerSoft
                        : theme.colors.emeraldSoft
                    }
                    borderColor={
                      isLent
                        ? theme.colors.dangerBorder
                        : theme.colors.emeraldBorder
                    }
                    sheen="subtle"
                    topHighlight
                    style={styles.txIconWrap}
                    contentStyle={styles.txIcon}
                  >
                    <Ionicons
                      name={isLent ? 'arrow-up-outline' : 'arrow-down-outline'}
                      size={18}
                      color={
                        isLent ? theme.colors.danger : theme.colors.emerald
                      }
                    />
                  </GlassSurface>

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
                      <View style={styles.txNameRow}>
                        <Text
                          numberOfLines={1}
                          style={[
                            theme.typography.headline,
                            { color: theme.colors.textPrimary, fontSize: 15 },
                          ]}
                        >
                          {tx.borrower_name}
                        </Text>
                        {tx.isCycleSettler ? (
                          <View
                            style={[
                              styles.settledPill,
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
                              styles.settledPill,
                              { backgroundColor: theme.colors.warningSoft },
                            ]}
                          >
                            <Text
                              style={[
                                theme.typography.micro,
                                { color: theme.colors.warning },
                              ]}
                            >
                              {tx.balanceAfter < 0
                                ? t.pillOverpaid
                                : t.pillFlipped}
                            </Text>
                          </View>
                        ) : null}
                      </View>
                      <View style={styles.txSubRow}>
                        <Text
                          numberOfLines={1}
                          style={[
                            theme.typography.caption,
                            { color: theme.colors.textSecondary },
                          ]}
                        >
                          {isLent ? t.txShortGiven : t.txShortReceived} ·{' '}
                          {formatShortDate(tx.created_at, settings.appLang)}
                          {tx.note ? ` · ${tx.note}` : ''}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.txRight}>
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
                      <View style={styles.txRightSub}>
                        <Text
                          style={[
                            theme.typography.micro,
                            styles.tabular,
                            {
                              color:
                                tx.balanceAfter < 0
                                  ? theme.colors.warning
                                  : theme.colors.textTertiary,
                            },
                          ]}
                        >
                          {tx.balanceAfter < 0
                            ? t.balOwePrefix
                            : t.balDuePrefix}
                          {formatAmount(tx.balanceAfter, settings.currency)}
                        </Text>
                        {tx.whatsapp_sent === 1 ? (
                          <Ionicons
                            name="logo-whatsapp"
                            size={11}
                            color={theme.colors.whatsapp}
                          />
                        ) : null}
                      </View>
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
            <Ionicons
              name="receipt-outline"
              size={30}
              color={theme.colors.textTertiary}
            />
            <Text
              style={[
                theme.typography.headline,
                { color: theme.colors.textPrimary, marginTop: 12 },
              ]}
            >
              {t.noActivityYet}
            </Text>
            <Text
              style={[
                theme.typography.callout,
                styles.emptySub,
                { color: theme.colors.textSecondary },
              ]}
            >
              {t.noActivitySub}
            </Text>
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
  title: {
    marginBottom: 16,
  },
  filterRow: {
    marginBottom: 18,
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 16,
  },
  txIconWrap: {
    marginRight: 12,
  },
  txIcon: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  txBody: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 13,
    paddingRight: 16,
  },
  txMeta: {
    flex: 1,
    paddingRight: 12,
  },
  txNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  settledPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  txSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  txRight: {
    alignItems: 'flex-end',
  },
  txRightSub: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
  },
  tabular: {
    fontVariant: ['tabular-nums'],
  },
  emptyCard: {
    width: '100%',
  },
  emptyCardContent: {
    alignItems: 'center',
  },
  emptySub: {
    textAlign: 'center',
    marginTop: 6,
    maxWidth: 260,
  },
});
