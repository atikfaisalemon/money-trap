import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import {
  exportDatabaseBackup,
  restoreDatabaseBackup,
  type MoneyTrapBackup,
} from '../db/database';

export { restoreDatabaseBackup };

export type BackupErrorCode = 'SHARING_UNAVAILABLE' | 'INVALID_FORMAT' | 'IO_ERROR';

export class BackupError extends Error {
  code: BackupErrorCode;

  constructor(code: BackupErrorCode, message?: string) {
    super(message ?? code);
    this.name = 'BackupError';
    this.code = code;
  }
}

function isValidBackup(raw: unknown): raw is MoneyTrapBackup {
  if (!raw || typeof raw !== 'object') return false;
  const obj = raw as Partial<MoneyTrapBackup>;
  if (obj.app !== 'money-trap' || obj.version !== 1) return false;
  if (!obj.data || typeof obj.data !== 'object') return false;
  if (!Array.isArray(obj.data.borrowers)) return false;
  if (!Array.isArray(obj.data.transactions)) return false;
  if (!Array.isArray(obj.data.app_settings)) return false;
  return true;
}

/**
 * Exports all Money Trap accounts, transactions, and settings to a JSON file
 * and opens the native Share sheet so the user can save it safely.
 */
export async function exportBackupToFile(
  dialogTitle = 'Save Money Trap Backup'
): Promise<{
  uri: string;
  borrowersCount: number;
  transactionsCount: number;
}> {
  const sharingAvailable = await Sharing.isAvailableAsync();
  if (!sharingAvailable) {
    throw new BackupError('SHARING_UNAVAILABLE');
  }

  const backup = await exportDatabaseBackup();
  const dateStamp = backup.exportedAt.slice(0, 10);
  const fileName = `money-trap-backup-${dateStamp}.json`;
  const file = new File(Paths.cache, fileName);

  file.write(JSON.stringify(backup, null, 2));

  await Sharing.shareAsync(file.uri, {
    mimeType: 'application/json',
    UTI: 'public.json',
    dialogTitle,
  });

  return {
    uri: file.uri,
    borrowersCount: backup.data.borrowers.length,
    transactionsCount: backup.data.transactions.length,
  };
}

/**
 * Lets the user pick a `.json` Money Trap backup file and validates its format.
 */
export async function pickAndParseBackupFile(): Promise<
  { canceled: true } | { canceled: false; backup: MoneyTrapBackup }
> {
  const picked = await DocumentPicker.getDocumentAsync({
    type: ['application/json', 'text/plain', '*/*'],
    copyToCacheDirectory: true,
    multiple: false,
  });

  if (picked.canceled || !picked.assets?.length) {
    return { canceled: true };
  }

  const asset = picked.assets[0];
  let content: string;
  try {
    const file = new File(asset.uri);
    content = await file.text();
  } catch {
    throw new BackupError('IO_ERROR');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new BackupError('INVALID_FORMAT');
  }

  if (!isValidBackup(parsed)) {
    throw new BackupError('INVALID_FORMAT');
  }

  return { canceled: false, backup: parsed };
}
