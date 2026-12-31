import * as SQLite from 'expo-sqlite';
import type { GlassThemeMode } from '../theme';
import type { AppLanguage } from '../utils/i18n';
import type { TransactionType, WhatsAppLanguage } from '../utils/whatsapp';

export interface BorrowerRow {
  id: number;
  name: string;
  phone: string;
  note: string | null;
  due_date: string | null;
  created_at: string;
}

export interface BorrowerWithStats extends BorrowerRow {
  totalLent: number;
  totalRepaid: number;
  balance: number;
  transactionCount: number;
  lastActivityAt: string | null;
}

export interface TransactionRow {
  id: number;
  borrower_id: number;
  type: TransactionType;
  amount: number;
  note: string | null;
  due_date: string | null;
  whatsapp_sent: number;
  sync_uid: string | null;
  created_at: string;
}

export interface TransactionWithBorrower extends TransactionRow {
  borrower_name: string;
  borrower_phone: string;
}

export interface AppSettings {
  themeMode: GlassThemeMode;
  currency: string;
  appLang: AppLanguage;
  whatsappLang: WhatsAppLanguage;
  myName: string;
  myPhone: string;
}

const DEFAULT_SETTINGS: AppSettings = {
  themeMode: 'dark',
  currency: '৳',
  appLang: 'bn',
  whatsappLang: 'bn',
  myName: '',
  myPhone: '',
};

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync('money_trap.db');
      await db.execAsync(`
        PRAGMA journal_mode = WAL;
        PRAGMA foreign_keys = ON;

        CREATE TABLE IF NOT EXISTS borrowers (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          phone TEXT NOT NULL,
          note TEXT,
          due_date TEXT,
          created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS transactions (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          borrower_id INTEGER NOT NULL,
          type TEXT NOT NULL CHECK(type IN ('LENT', 'REPAID')),
          amount REAL NOT NULL CHECK(amount > 0),
          note TEXT,
          due_date TEXT,
          whatsapp_sent INTEGER NOT NULL DEFAULT 0,
          sync_uid TEXT,
          created_at TEXT NOT NULL,
          FOREIGN KEY (borrower_id) REFERENCES borrowers(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS app_settings (
          key TEXT PRIMARY KEY NOT NULL,
          value TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_transactions_borrower
          ON transactions(borrower_id, created_at DESC);
      `);
      // Safe migration for existing databases created before sync_uid existed
      try {
        await db.execAsync(`ALTER TABLE transactions ADD COLUMN sync_uid TEXT;`);
      } catch {
        // Column already exists
      }
      await db.execAsync(`
        CREATE UNIQUE INDEX IF NOT EXISTS idx_transactions_sync_uid
          ON transactions(sync_uid)
          WHERE sync_uid IS NOT NULL;
      `);
      return db;
    })();
  }
  return dbPromise;
}

export async function fetchAllBorrowers(): Promise<BorrowerRow[]> {
  const db = await getDb();
  return db.getAllAsync<BorrowerRow>(`
    SELECT id, name, phone, note, due_date, created_at
    FROM borrowers
    ORDER BY created_at DESC
  `);
}

export async function fetchBorrowersWithStats(): Promise<BorrowerWithStats[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{
    id: number;
    name: string;
    phone: string;
    note: string | null;
    due_date: string | null;
    created_at: string;
    total_lent: number;
    total_repaid: number;
    tx_count: number;
    last_activity: string | null;
  }>(`
    SELECT
      b.id,
      b.name,
      b.phone,
      b.note,
      b.due_date,
      b.created_at,
      COALESCE(SUM(CASE WHEN t.type = 'LENT' THEN t.amount ELSE 0 END), 0) AS total_lent,
      COALESCE(SUM(CASE WHEN t.type = 'REPAID' THEN t.amount ELSE 0 END), 0) AS total_repaid,
      COUNT(t.id) AS tx_count,
      MAX(t.created_at) AS last_activity
    FROM borrowers b
    LEFT JOIN transactions t ON t.borrower_id = b.id
    GROUP BY b.id
    ORDER BY
      (COALESCE(SUM(CASE WHEN t.type = 'LENT' THEN t.amount ELSE 0 END), 0) -
       COALESCE(SUM(CASE WHEN t.type = 'REPAID' THEN t.amount ELSE 0 END), 0)) DESC,
      COALESCE(MAX(t.created_at), b.created_at) DESC
  `);

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    phone: row.phone,
    note: row.note,
    due_date: row.due_date,
    created_at: row.created_at,
    totalLent: row.total_lent,
    totalRepaid: row.total_repaid,
    balance: Math.max(0, row.total_lent - row.total_repaid),
    transactionCount: row.tx_count,
    lastActivityAt: row.last_activity,
  }));
}

export async function fetchAllTransactions(): Promise<TransactionWithBorrower[]> {
  const db = await getDb();
  return db.getAllAsync<TransactionWithBorrower>(`
    SELECT
      t.id,
      t.borrower_id,
      t.type,
      t.amount,
      t.note,
      t.due_date,
      t.whatsapp_sent,
      t.sync_uid,
      t.created_at,
      b.name AS borrower_name,
      b.phone AS borrower_phone
    FROM transactions t
    INNER JOIN borrowers b ON b.id = t.borrower_id
    ORDER BY t.created_at DESC, t.id DESC
  `);
}

export async function insertBorrower(input: {
  name: string;
  phone: string;
  note?: string;
  dueDate?: string;
}): Promise<number> {
  const db = await getDb();
  const now = new Date().toISOString();
  const result = await db.runAsync(
    `INSERT INTO borrowers (name, phone, note, due_date, created_at)
     VALUES (?, ?, ?, ?, ?)`,
    input.name.trim(),
    input.phone.trim(),
    input.note?.trim() || null,
    input.dueDate?.trim() || null,
    now
  );
  return result.lastInsertRowId;
}

export async function updateBorrowerRecord(
  id: number,
  input: {
    name: string;
    phone: string;
    note?: string;
    dueDate?: string;
  }
): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `UPDATE borrowers
     SET name = ?, phone = ?, note = ?, due_date = ?
     WHERE id = ?`,
    input.name.trim(),
    input.phone.trim(),
    input.note?.trim() || null,
    input.dueDate?.trim() || null,
    id
  );
}

export async function deleteBorrowerRecord(id: number): Promise<void> {
  const db = await getDb();
  await db.runAsync(`DELETE FROM borrowers WHERE id = ?`, id);
}

function generateSyncUid(): string {
  const ts = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 7);
  return `mt_${ts}_${rand}`;
}

export async function hasTransactionWithSyncUid(syncUid: string): Promise<boolean> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ id: number }>(
    `SELECT id FROM transactions WHERE sync_uid = ? LIMIT 1`,
    syncUid
  );
  return Boolean(row);
}

export async function fetchExistingSyncUids(
  syncUids: string[]
): Promise<Set<string>> {
  const unique = Array.from(new Set(syncUids.filter(Boolean)));
  if (unique.length === 0) return new Set();
  const db = await getDb();
  const placeholders = unique.map(() => '?').join(', ');
  const rows = await db.getAllAsync<{ sync_uid: string }>(
    `SELECT sync_uid FROM transactions WHERE sync_uid IN (${placeholders})`,
    ...unique
  );
  return new Set(rows.map((r) => r.sync_uid));
}

export async function insertMissingSyncedTransactions(input: {
  borrowerId: number;
  items: {
    syncUid: string;
    type: TransactionType;
    amount: number;
    note?: string;
    dueDate?: string;
    createdAt: string;
  }[];
}): Promise<number> {
  if (input.items.length === 0) return 0;
  const db = await getDb();
  let inserted = 0;

  await db.withTransactionAsync(async () => {
    for (const item of input.items) {
      const res = await db.runAsync(
        `INSERT OR IGNORE INTO transactions
          (borrower_id, type, amount, note, due_date, whatsapp_sent, sync_uid, created_at)
         VALUES (?, ?, ?, ?, ?, 0, ?, ?)`,
        input.borrowerId,
        item.type,
        item.amount,
        item.note?.trim() || null,
        item.dueDate?.trim() || null,
        item.syncUid,
        item.createdAt
      );
      if (res.changes > 0) {
        inserted += 1;
      }
    }
  });

  return inserted;
}

export async function insertTransaction(input: {
  borrowerId: number;
  type: TransactionType;
  amount: number;
  note?: string;
  dueDate?: string;
  whatsappSent?: boolean;
  syncUid?: string;
  createdAt?: string;
}): Promise<{ id: number; createdAt: string; syncUid: string }> {
  const db = await getDb();
  const now = input.createdAt ?? new Date().toISOString();
  const syncUid = input.syncUid?.trim() || generateSyncUid();
  const result = await db.runAsync(
    `INSERT INTO transactions (borrower_id, type, amount, note, due_date, whatsapp_sent, sync_uid, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    input.borrowerId,
    input.type,
    input.amount,
    input.note?.trim() || null,
    input.dueDate?.trim() || null,
    input.whatsappSent ? 1 : 0,
    syncUid,
    now
  );

  if (input.dueDate?.trim() && input.type === 'LENT') {
    await db.runAsync(
      `UPDATE borrowers SET due_date = ? WHERE id = ?`,
      input.dueDate.trim(),
      input.borrowerId
    );
  }

  return { id: result.lastInsertRowId, createdAt: now, syncUid };
}

export async function deleteTransactionRecord(id: number): Promise<void> {
  const db = await getDb();
  await db.runAsync(`DELETE FROM transactions WHERE id = ?`, id);
}

export async function fetchAppSettings(): Promise<AppSettings> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ key: string; value: string }>(
    `SELECT key, value FROM app_settings`
  );
  const map = new Map(rows.map((r) => [r.key, r.value]));

  const themeModeRaw = map.get('themeMode');
  const themeMode: GlassThemeMode =
    themeModeRaw === 'light' || themeModeRaw === 'dark' || themeModeRaw === 'system'
      ? themeModeRaw
      : DEFAULT_SETTINGS.themeMode;

  const appLangRaw = map.get('appLang');
  const appLang: AppLanguage =
    appLangRaw === 'en' || appLangRaw === 'bn'
      ? appLangRaw
      : DEFAULT_SETTINGS.appLang;

  const langRaw = map.get('whatsappLang');
  const whatsappLang: WhatsAppLanguage =
    langRaw === 'en' || langRaw === 'bn'
      ? langRaw
      : DEFAULT_SETTINGS.whatsappLang;

  return {
    themeMode,
    currency: map.get('currency') || DEFAULT_SETTINGS.currency,
    appLang,
    whatsappLang,
    myName: map.get('myName') || '',
    myPhone: map.get('myPhone') || '',
  };
}

export async function saveAppSetting(
  key: keyof AppSettings,
  value: string
): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO app_settings (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    key,
    value
  );
}

export interface BackupSettingRow {
  key: string;
  value: string;
}

export interface MoneyTrapBackup {
  app: 'money-trap';
  version: 1;
  exportedAt: string;
  data: {
    borrowers: BorrowerRow[];
    transactions: TransactionRow[];
    app_settings: BackupSettingRow[];
  };
}

export async function exportDatabaseBackup(): Promise<MoneyTrapBackup> {
  const db = await getDb();
  const [borrowers, transactions, appSettings] = await Promise.all([
    db.getAllAsync<BorrowerRow>(
      `SELECT id, name, phone, note, due_date, created_at
       FROM borrowers
       ORDER BY id ASC`
    ),
    db.getAllAsync<TransactionRow>(
      `SELECT id, borrower_id, type, amount, note, due_date, whatsapp_sent, sync_uid, created_at
       FROM transactions
       ORDER BY id ASC`
    ),
    db.getAllAsync<BackupSettingRow>(
      `SELECT key, value FROM app_settings ORDER BY key ASC`
    ),
  ]);

  return {
    app: 'money-trap',
    version: 1,
    exportedAt: new Date().toISOString(),
    data: {
      borrowers,
      transactions,
      app_settings: appSettings,
    },
  };
}

export async function restoreDatabaseBackup(
  backup: MoneyTrapBackup
): Promise<{ borrowersCount: number; transactionsCount: number }> {
  const db = await getDb();

  await db.withTransactionAsync(async () => {
    await db.execAsync(`
      DELETE FROM transactions;
      DELETE FROM borrowers;
      DELETE FROM app_settings;
    `);

    for (const b of backup.data.borrowers) {
      await db.runAsync(
        `INSERT INTO borrowers (id, name, phone, note, due_date, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
        b.id,
        b.name,
        b.phone,
        b.note ?? null,
        b.due_date ?? null,
        b.created_at
      );
    }

    for (const tx of backup.data.transactions) {
      await db.runAsync(
        `INSERT INTO transactions (id, borrower_id, type, amount, note, due_date, whatsapp_sent, sync_uid, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        tx.id,
        tx.borrower_id,
        tx.type,
        tx.amount,
        tx.note ?? null,
        tx.due_date ?? null,
        tx.whatsapp_sent ? 1 : 0,
        tx.sync_uid ?? null,
        tx.created_at
      );
    }

    for (const setting of backup.data.app_settings) {
      await db.runAsync(
        `INSERT INTO app_settings (key, value) VALUES (?, ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
        setting.key,
        setting.value
      );
    }
  });

  return {
    borrowersCount: backup.data.borrowers.length,
    transactionsCount: backup.data.transactions.length,
  };
}
