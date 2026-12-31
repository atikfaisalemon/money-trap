import type { BorrowerRow, TransactionRow } from '../db/database';

export type HalatEntryStatus = 'UNPAID' | 'PARTIAL' | 'PAID';

export interface ActiveHalatEntry {
  transactionId: number;
  createdAt: string;
  dueDate: string | null;
  note: string | null;
  originalAmount: number;
  /** Effective halat amount in this cycle (equals originalAmount unless it flipped a negative balance). */
  effectiveAmount: number;
  repaidAmount: number;
  remainingAmount: number;
  repaidPercent: number;
  status: HalatEntryStatus;
}

export interface EnrichedTransaction extends TransactionRow {
  borrower_name: string;
  borrower_phone: string;
  /** Signed balance before this transaction (>0 receivable, <0 you owe). */
  previousBalance: number;
  /** Signed balance after this transaction (>0 receivable, <0 you owe). */
  balanceAfter: number;
  cycleIndex: number;
  isActiveCycle: boolean;
  isCycleSettler: boolean;
  /** True when a transaction flipped balance across zero (e.g. overpayment). */
  didFlipDirection: boolean;
}

export interface BorrowerLedgerStats extends BorrowerRow {
  /** Signed live balance: > 0 means they owe you (Receivable), < 0 means you owe them (You Owe), 0 means Settled. */
  balance: number;
  /** Lent total in the current active positive cycle (0 when settled or you owe). */
  activeCycleLent: number;
  /** Repaid total in the current active positive cycle (0 when settled or you owe). */
  activeCycleRepaid: number;
  /** Percentage of current active positive cycle repaid (0-100). */
  repaidPercent: number;
  /** Individual LENT entries in the current active positive cycle with Auto-FIFO allocation. */
  activeHalatEntries: ActiveHalatEntry[];
  /** Number of past cycles that reached or crossed 0 balance. */
  settledCyclesCount: number;
  /** ISO date when the most recent cycle was settled. */
  lastSettledAt: string | null;
  /** Lifetime totals (kept for reference). */
  totalLent: number;
  totalRepaid: number;
  transactionCount: number;
  lastActivityAt: string | null;
}

export interface DashboardSummary {
  /** Total others owe you (sum of positive balances). */
  totalActiveHalat: number;
  /** Total you owe others (sum of abs(negative balances)). */
  totalYouOwe: number;
  /** Net position: totalActiveHalat - totalYouOwe. */
  netBalance: number;
  /** Total lent/given during the current calendar month. */
  thisMonthLent: number;
  /** Total received/repaid during the current calendar month. */
  thisMonthRepaid: number;
  /** Count of people with balance > 0 (Receivable). */
  activeCount: number;
  /** Count of people with balance < 0 (You Owe). */
  youOweCount: number;
  /** Count of people with balance === 0 (Settled). */
  settledCount: number;
}

export function roundCurrency(value: number): number {
  const rounded = Math.round((value + Number.EPSILON) * 100) / 100;
  return Object.is(rounded, -0) || Math.abs(rounded) < 0.005 ? 0 : rounded;
}

function isSameMonth(isoDate: string, refYear: number, refMonth: number): boolean {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return false;
  return d.getFullYear() === refYear && d.getMonth() === refMonth;
}

export interface RawTransactionWithBorrower extends TransactionRow {
  borrower_name: string;
  borrower_phone: string;
}

/**
 * 4-in-1 Ledger Engine:
 * 1. Live Running Balance (increases on LENT, decreases on REPAID)
 * 2. Active Cycle / Settled Reset (cycles reset cleanly at 0)
 * 3. Auto-FIFO Entry-wise Halat Tracking (oldest unpaid halat paid off first)
 * 4. Two-Way Signed Ledger (overpayment or borrowing flips cleanly to "You Owe")
 */
export function computeLedger(
  borrowers: BorrowerRow[],
  rawTransactions: RawTransactionWithBorrower[],
  now: Date = new Date()
): {
  borrowers: BorrowerLedgerStats[];
  transactions: EnrichedTransaction[];
  summary: DashboardSummary;
} {
  const txByBorrower = new Map<number, RawTransactionWithBorrower[]>();
  for (const tx of rawTransactions) {
    const list = txByBorrower.get(tx.borrower_id);
    if (list) {
      list.push(tx);
    } else {
      txByBorrower.set(tx.borrower_id, [tx]);
    }
  }

  const enrichedAll: EnrichedTransaction[] = [];
  const borrowerStats: BorrowerLedgerStats[] = [];

  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();
  let thisMonthLent = 0;
  let thisMonthRepaid = 0;

  for (const tx of rawTransactions) {
    if (isSameMonth(tx.created_at, currentYear, currentMonth)) {
      if (tx.type === 'LENT') {
        thisMonthLent = roundCurrency(thisMonthLent + tx.amount);
      } else {
        thisMonthRepaid = roundCurrency(thisMonthRepaid + tx.amount);
      }
    }
  }

  for (const borrower of borrowers) {
    const list = txByBorrower.get(borrower.id) ?? [];
    const chronological = [...list].sort((a, b) => {
      if (a.created_at !== b.created_at) {
        return a.created_at < b.created_at ? -1 : 1;
      }
      return a.id - b.id;
    });

    let runningBalance = 0;
    let cycleIndex = 0;
    let cycleLent = 0;
    let cycleRepaid = 0;
    let settledCyclesCount = 0;
    let lastSettledAt: string | null = null;
    let lifetimeLent = 0;
    let lifetimeRepaid = 0;
    let lastActivityAt: string | null = null;

    // Track LENT entries in the current positive cycle for Auto-FIFO breakdown
    let currentCycleLentEntries: {
      tx: RawTransactionWithBorrower;
      effectiveAmount: number;
    }[] = [];

    const tempEnriched: EnrichedTransaction[] = [];

    for (const tx of chronological) {
      const previousBalance = runningBalance;
      let isCycleSettler = false;
      let didFlipDirection = false;

      if (tx.type === 'LENT') {
        if (previousBalance === 0) {
          cycleIndex += 1;
          cycleLent = 0;
          cycleRepaid = 0;
          currentCycleLentEntries = [];
        }

        runningBalance = roundCurrency(previousBalance + tx.amount);
        lifetimeLent = roundCurrency(lifetimeLent + tx.amount);

        if (previousBalance < 0 && runningBalance === 0) {
          // Paid back exactly what was owed
          isCycleSettler = true;
          settledCyclesCount += 1;
          lastSettledAt = tx.created_at;
        } else if (previousBalance < 0 && runningBalance > 0) {
          // Paid back what was owed AND lent extra -> settled old cycle, started new positive cycle
          didFlipDirection = true;
          settledCyclesCount += 1;
          lastSettledAt = tx.created_at;
          cycleIndex += 1;
          cycleLent = runningBalance;
          cycleRepaid = 0;
          currentCycleLentEntries = [{ tx, effectiveAmount: runningBalance }];
        } else if (runningBalance > 0) {
          cycleLent = roundCurrency(cycleLent + tx.amount);
          currentCycleLentEntries.push({ tx, effectiveAmount: tx.amount });
        }
      } else {
        // tx.type === 'REPAID' (Money received from this person)
        if (previousBalance === 0) {
          cycleIndex += 1;
          cycleLent = 0;
          cycleRepaid = 0;
          currentCycleLentEntries = [];
        }

        runningBalance = roundCurrency(previousBalance - tx.amount);
        lifetimeRepaid = roundCurrency(lifetimeRepaid + tx.amount);

        if (previousBalance > 0 && runningBalance === 0) {
          // Exactly settled the halat
          isCycleSettler = true;
          settledCyclesCount += 1;
          lastSettledAt = tx.created_at;
          cycleRepaid = roundCurrency(cycleRepaid + tx.amount);
        } else if (previousBalance > 0 && runningBalance < 0) {
          // Overpayment: settled old positive cycle and flipped into "You Owe"
          didFlipDirection = true;
          settledCyclesCount += 1;
          lastSettledAt = tx.created_at;
          cycleIndex += 1;
          cycleLent = 0;
          cycleRepaid = Math.abs(runningBalance);
          currentCycleLentEntries = [];
        } else if (previousBalance > 0 && runningBalance > 0) {
          cycleRepaid = roundCurrency(cycleRepaid + tx.amount);
        } else {
          // Already <= 0, increasing "You Owe"
          cycleRepaid = roundCurrency(cycleRepaid + tx.amount);
        }
      }

      lastActivityAt = tx.created_at;

      tempEnriched.push({
        ...tx,
        previousBalance,
        balanceAfter: runningBalance,
        cycleIndex,
        isActiveCycle: false,
        isCycleSettler,
        didFlipDirection,
      });
    }

    const isPositiveActive = runningBalance > 0;
    const isNonZeroActive = runningBalance !== 0;

    const activeCycleLent = isPositiveActive ? cycleLent : 0;
    const activeCycleRepaid = isPositiveActive ? cycleRepaid : 0;
    const repaidPercent =
      isPositiveActive && activeCycleLent > 0
        ? Math.min(100, Math.round((activeCycleRepaid / activeCycleLent) * 100))
        : 0;

    // Auto-FIFO allocation for active positive cycle LENT entries
    const activeHalatEntries: ActiveHalatEntry[] = [];
    if (isPositiveActive) {
      let repaymentPool = activeCycleRepaid;
      for (const item of currentCycleLentEntries) {
        const allocated = roundCurrency(
          Math.min(item.effectiveAmount, Math.max(0, repaymentPool))
        );
        const remaining = roundCurrency(item.effectiveAmount - allocated);
        repaymentPool = roundCurrency(repaymentPool - allocated);

        const status: HalatEntryStatus =
          remaining <= 0 ? 'PAID' : allocated > 0 ? 'PARTIAL' : 'UNPAID';
        const pct =
          item.effectiveAmount > 0
            ? Math.min(100, Math.round((allocated / item.effectiveAmount) * 100))
            : 0;

        activeHalatEntries.push({
          transactionId: item.tx.id,
          createdAt: item.tx.created_at,
          dueDate: item.tx.due_date,
          note: item.tx.note,
          originalAmount: item.tx.amount,
          effectiveAmount: item.effectiveAmount,
          repaidAmount: allocated,
          remainingAmount: remaining,
          repaidPercent: pct,
          status,
        });
      }
    }

    for (const item of tempEnriched) {
      item.isActiveCycle = isNonZeroActive && item.cycleIndex === cycleIndex;
      enrichedAll.push(item);
    }

    borrowerStats.push({
      ...borrower,
      balance: runningBalance,
      activeCycleLent,
      activeCycleRepaid,
      repaidPercent,
      activeHalatEntries,
      settledCyclesCount,
      lastSettledAt,
      totalLent: lifetimeLent,
      totalRepaid: lifetimeRepaid,
      transactionCount: chronological.length,
      lastActivityAt,
    });
  }

  // Sort borrowers: highest abs(balance) first within positive/negative, then most recent activity
  borrowerStats.sort((a, b) => {
    if (Math.abs(b.balance) !== Math.abs(a.balance)) {
      return Math.abs(b.balance) - Math.abs(a.balance);
    }
    const aTime = a.lastActivityAt ?? a.created_at;
    const bTime = b.lastActivityAt ?? b.created_at;
    return bTime.localeCompare(aTime);
  });

  enrichedAll.sort((a, b) => {
    if (a.created_at !== b.created_at) {
      return a.created_at > b.created_at ? -1 : 1;
    }
    return b.id - a.id;
  });

  let totalActiveHalat = 0;
  let totalYouOwe = 0;
  let activeCount = 0;
  let youOweCount = 0;
  let settledCount = 0;

  for (const b of borrowerStats) {
    if (b.balance > 0) {
      totalActiveHalat = roundCurrency(totalActiveHalat + b.balance);
      activeCount += 1;
    } else if (b.balance < 0) {
      totalYouOwe = roundCurrency(totalYouOwe + Math.abs(b.balance));
      youOweCount += 1;
    } else {
      settledCount += 1;
    }
  }

  return {
    borrowers: borrowerStats,
    transactions: enrichedAll,
    summary: {
      totalActiveHalat,
      totalYouOwe,
      netBalance: roundCurrency(totalActiveHalat - totalYouOwe),
      thisMonthLent,
      thisMonthRepaid,
      activeCount,
      youOweCount,
      settledCount,
    },
  };
}
