import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useGlassTheme, type GlassThemeMode } from '../theme';
import {
  deleteBorrowerRecord,
  deleteTransactionRecord,
  fetchAllBorrowers,
  fetchAllTransactions,
  fetchAppSettings,
  fetchExistingSyncUids,
  hasTransactionWithSyncUid,
  insertBorrower,
  insertMissingSyncedTransactions,
  insertTransaction,
  saveAppSetting,
  updateBorrowerRecord,
  type AppSettings,
  type BorrowerRow,
  type TransactionWithBorrower,
} from './database';
import {
  computeLedger,
  type ActiveHalatEntry,
  type BorrowerLedgerStats,
  type DashboardSummary,
  type EnrichedTransaction,
} from '../utils/ledger';
import {
  getTranslations,
  type AppLanguage,
  type Translations,
} from '../utils/i18n';
import type { TransactionType, WhatsAppLanguage } from '../utils/whatsapp';

export type {
  ActiveHalatEntry,
  BorrowerLedgerStats,
  DashboardSummary,
  EnrichedTransaction,
};

interface MoneyTrapContextValue {
  loading: boolean;
  borrowers: BorrowerLedgerStats[];
  transactions: EnrichedTransaction[];
  summary: DashboardSummary;
  settings: AppSettings;
  t: Translations;
  addPersonModalVisible: boolean;
  openAddPersonModal: () => void;
  closeAddPersonModal: () => void;
  pasteSyncModalVisible: boolean;
  openPasteSyncModal: () => void;
  closePasteSyncModal: () => void;
  refresh: () => Promise<void>;
  reloadAll: () => Promise<void>;
  addBorrower: (input: {
    name: string;
    phone: string;
    note?: string;
    dueDate?: string;
  }) => Promise<number>;
  updateBorrower: (
    id: number,
    input: { name: string; phone: string; note?: string; dueDate?: string }
  ) => Promise<void>;
  deleteBorrower: (id: number) => Promise<void>;
  addTransaction: (input: {
    borrowerId: number;
    type: TransactionType;
    amount: number;
    note?: string;
    dueDate?: string;
    whatsappSent?: boolean;
    syncUid?: string;
    createdAt?: string;
  }) => Promise<{ id: number; createdAt: string; syncUid: string }>;
  checkSyncUidExists: (syncUid: string) => Promise<boolean>;
  getExistingSyncUids: (syncUids: string[]) => Promise<Set<string>>;
  importSyncedTransactions: (input: {
    borrowerId: number;
    items: {
      syncUid: string;
      type: TransactionType;
      amount: number;
      note?: string;
      dueDate?: string;
      createdAt: string;
    }[];
  }) => Promise<number>;
  deleteTransaction: (id: number) => Promise<void>;
  setThemeMode: (mode: GlassThemeMode) => Promise<void>;
  setCurrency: (currency: string) => Promise<void>;
  setAppLang: (lang: AppLanguage) => Promise<void>;
  setWhatsAppLang: (lang: WhatsAppLanguage) => Promise<void>;
  setMyProfile: (name: string, phone: string) => Promise<void>;
}

const MoneyTrapContext = createContext<MoneyTrapContextValue | null>(null);

export function MoneyTrapProvider({ children }: { children: React.ReactNode }) {
  const { setMode } = useGlassTheme();
  const [loading, setLoading] = useState(true);
  const [rawBorrowers, setRawBorrowers] = useState<BorrowerRow[]>([]);
  const [rawTransactions, setRawTransactions] = useState<
    TransactionWithBorrower[]
  >([]);
  const [settings, setSettings] = useState<AppSettings>({
    themeMode: 'dark',
    currency: '৳',
    appLang: 'bn',
    whatsappLang: 'bn',
    myName: '',
    myPhone: '',
  });
  const [addPersonModalVisible, setAddPersonModalVisible] = useState(false);
  const [pasteSyncModalVisible, setPasteSyncModalVisible] = useState(false);

  const refresh = useCallback(async () => {
    const [nextBorrowers, nextTransactions] = await Promise.all([
      fetchAllBorrowers(),
      fetchAllTransactions(),
    ]);
    setRawBorrowers(nextBorrowers);
    setRawTransactions(nextTransactions);
  }, []);

  const reloadAll = useCallback(async () => {
    const [loadedSettings, loadedBorrowers, loadedTx] = await Promise.all([
      fetchAppSettings(),
      fetchAllBorrowers(),
      fetchAllTransactions(),
    ]);
    setSettings(loadedSettings);
    setMode(loadedSettings.themeMode);
    setRawBorrowers(loadedBorrowers);
    setRawTransactions(loadedTx);
  }, [setMode]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [loadedSettings, loadedBorrowers, loadedTx] = await Promise.all([
          fetchAppSettings(),
          fetchAllBorrowers(),
          fetchAllTransactions(),
        ]);
        if (!mounted) return;
        setSettings(loadedSettings);
        setMode(loadedSettings.themeMode);
        setRawBorrowers(loadedBorrowers);
        setRawTransactions(loadedTx);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [setMode]);

  const ledger = useMemo(
    () => computeLedger(rawBorrowers, rawTransactions),
    [rawBorrowers, rawTransactions]
  );

  const addBorrower = useCallback(
    async (input: {
      name: string;
      phone: string;
      note?: string;
      dueDate?: string;
    }) => {
      const id = await insertBorrower(input);
      await refresh();
      return id;
    },
    [refresh]
  );

  const updateBorrower = useCallback(
    async (
      id: number,
      input: { name: string; phone: string; note?: string; dueDate?: string }
    ) => {
      await updateBorrowerRecord(id, input);
      await refresh();
    },
    [refresh]
  );

  const deleteBorrower = useCallback(
    async (id: number) => {
      await deleteBorrowerRecord(id);
      await refresh();
    },
    [refresh]
  );

  const addTransaction = useCallback(
    async (input: {
      borrowerId: number;
      type: TransactionType;
      amount: number;
      note?: string;
      dueDate?: string;
      whatsappSent?: boolean;
      syncUid?: string;
      createdAt?: string;
    }) => {
      const res = await insertTransaction(input);
      await refresh();
      return res;
    },
    [refresh]
  );

  const checkSyncUidExists = useCallback(async (syncUid: string) => {
    return hasTransactionWithSyncUid(syncUid);
  }, []);

  const getExistingSyncUids = useCallback(async (syncUids: string[]) => {
    return fetchExistingSyncUids(syncUids);
  }, []);

  const importSyncedTransactions = useCallback(
    async (input: {
      borrowerId: number;
      items: {
        syncUid: string;
        type: TransactionType;
        amount: number;
        note?: string;
        dueDate?: string;
        createdAt: string;
      }[];
    }) => {
      const count = await insertMissingSyncedTransactions(input);
      await refresh();
      return count;
    },
    [refresh]
  );

  const deleteTransaction = useCallback(
    async (id: number) => {
      await deleteTransactionRecord(id);
      await refresh();
    },
    [refresh]
  );

  const setThemeMode = useCallback(
    async (themeMode: GlassThemeMode) => {
      setMode(themeMode);
      setSettings((prev) => ({ ...prev, themeMode }));
      await saveAppSetting('themeMode', themeMode);
    },
    [setMode]
  );

  const setCurrency = useCallback(async (currency: string) => {
    setSettings((prev) => ({ ...prev, currency }));
    await saveAppSetting('currency', currency);
  }, []);

  const setAppLang = useCallback(async (appLang: AppLanguage) => {
    setSettings((prev) => ({ ...prev, appLang }));
    await saveAppSetting('appLang', appLang);
  }, []);

  const setWhatsAppLang = useCallback(async (whatsappLang: WhatsAppLanguage) => {
    setSettings((prev) => ({ ...prev, whatsappLang }));
    await saveAppSetting('whatsappLang', whatsappLang);
  }, []);

  const setMyProfile = useCallback(async (myName: string, myPhone: string) => {
    const cleanName = myName.trim();
    const cleanPhone = myPhone.trim();
    setSettings((prev) => ({ ...prev, myName: cleanName, myPhone: cleanPhone }));
    await Promise.all([
      saveAppSetting('myName', cleanName),
      saveAppSetting('myPhone', cleanPhone),
    ]);
  }, []);

  const t = useMemo(() => getTranslations(settings.appLang), [settings.appLang]);

  const value = useMemo<MoneyTrapContextValue>(
    () => ({
      loading,
      borrowers: ledger.borrowers,
      transactions: ledger.transactions,
      summary: ledger.summary,
      settings,
      t,
      addPersonModalVisible,
      openAddPersonModal: () => setAddPersonModalVisible(true),
      closeAddPersonModal: () => setAddPersonModalVisible(false),
      pasteSyncModalVisible,
      openPasteSyncModal: () => setPasteSyncModalVisible(true),
      closePasteSyncModal: () => setPasteSyncModalVisible(false),
      refresh,
      reloadAll,
      addBorrower,
      updateBorrower,
      deleteBorrower,
      addTransaction,
      checkSyncUidExists,
      getExistingSyncUids,
      importSyncedTransactions,
      deleteTransaction,
      setThemeMode,
      setCurrency,
      setAppLang,
      setWhatsAppLang,
      setMyProfile,
    }),
    [
      loading,
      ledger,
      settings,
      t,
      addPersonModalVisible,
      pasteSyncModalVisible,
      refresh,
      reloadAll,
      addBorrower,
      updateBorrower,
      deleteBorrower,
      addTransaction,
      checkSyncUidExists,
      getExistingSyncUids,
      importSyncedTransactions,
      deleteTransaction,
      setThemeMode,
      setCurrency,
      setAppLang,
      setWhatsAppLang,
      setMyProfile,
    ]
  );

  return (
    <MoneyTrapContext.Provider value={value}>
      {children}
    </MoneyTrapContext.Provider>
  );
}

export function useMoneyTrap(): MoneyTrapContextValue {
  const ctx = useContext(MoneyTrapContext);
  if (!ctx) {
    throw new Error('useMoneyTrap must be used within a MoneyTrapProvider');
  }
  return ctx;
}
