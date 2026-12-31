import type { TransactionType } from './whatsapp';

/** Legacy v1 single-transaction payload (kept for backwards compatibility) */
interface SmartSyncPayloadV1 {
  v: 1;
  id: string;
  t: 'L' | 'R';
  a: number;
  d: string;
  n?: string;
  due?: string;
  sn?: string;
  sp?: string;
}

/**
 * Compact tuple for v2 Full Account Smart Merge bundle:
 * [syncUid, 'L' | 'R', amount, createdAtIso, note?, dueDate?]
 */
type CompactSyncTxTuple = [
  string,
  'L' | 'R',
  number,
  string,
  string?,
  string?,
];

interface SmartSyncBundleV2 {
  v: 2;
  sn?: string;
  sp?: string;
  tx: CompactSyncTxTuple[];
}

export interface ParsedSyncItem {
  syncUid: string;
  senderType: TransactionType;
  /** Mirrored type for the receiver's ledger (sender LENT -> receiver REPAID/You Owe, and vice versa) */
  mirroredType: TransactionType;
  amount: number;
  dateIso: string;
  note?: string;
  dueDate?: string;
}

export interface ParsedSyncBundle {
  senderName?: string;
  senderPhone?: string;
  items: ParsedSyncItem[];
}

const MAX_BUNDLE_TX = 40;

const B64_CHARS =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

function utf8ToBytes(str: string): Uint8Array {
  const bytes: number[] = [];
  for (let i = 0; i < str.length; i++) {
    let code = str.charCodeAt(i);
    if (code < 0x80) {
      bytes.push(code);
    } else if (code < 0x800) {
      bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else if (code >= 0xd800 && code <= 0xdbff && i + 1 < str.length) {
      const next = str.charCodeAt(++i);
      code = 0x10000 + (((code - 0xd800) << 10) | (next - 0xdc00));
      bytes.push(
        0xf0 | (code >> 18),
        0x80 | ((code >> 12) & 0x3f),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f)
      );
    } else {
      bytes.push(
        0xe0 | (code >> 12),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f)
      );
    }
  }
  return new Uint8Array(bytes);
}

function bytesToUtf8(bytes: Uint8Array): string {
  let out = '';
  let i = 0;
  while (i < bytes.length) {
    const c = bytes[i++];
    if (c < 0x80) {
      out += String.fromCharCode(c);
    } else if (c < 0xe0) {
      const c2 = bytes[i++];
      out += String.fromCharCode(((c & 0x1f) << 6) | (c2 & 0x3f));
    } else if (c < 0xf0) {
      const c2 = bytes[i++];
      const c3 = bytes[i++];
      out += String.fromCharCode(
        ((c & 0x0f) << 12) | ((c2 & 0x3f) << 6) | (c3 & 0x3f)
      );
    } else {
      const c2 = bytes[i++];
      const c3 = bytes[i++];
      const c4 = bytes[i++];
      let code =
        ((c & 0x07) << 18) |
        ((c2 & 0x3f) << 12) |
        ((c3 & 0x3f) << 6) |
        (c4 & 0x3f);
      code -= 0x10000;
      out += String.fromCharCode(
        0xd800 + (code >> 10),
        0xdc00 + (code & 0x3ff)
      );
    }
  }
  return out;
}

function encodeBase64Url(str: string): string {
  const bytes = utf8ToBytes(str);
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b1 = bytes[i];
    const b2 = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const b3 = i + 2 < bytes.length ? bytes[i + 2] : 0;
    out += B64_CHARS[b1 >> 2];
    out += B64_CHARS[((b1 & 3) << 4) | (b2 >> 4)];
    if (i + 1 < bytes.length) {
      out += B64_CHARS[((b2 & 15) << 2) | (b3 >> 6)];
    }
    if (i + 2 < bytes.length) {
      out += B64_CHARS[b3 & 63];
    }
  }
  return out;
}

function decodeBase64Url(encoded: string): string {
  const clean = encoded.replace(/[^A-Za-z0-9\-_]/g, '');
  const bytes: number[] = [];
  for (let i = 0; i < clean.length; i += 4) {
    const c1 = B64_CHARS.indexOf(clean[i]);
    const c2 = i + 1 < clean.length ? B64_CHARS.indexOf(clean[i + 1]) : -1;
    const c3 = i + 2 < clean.length ? B64_CHARS.indexOf(clean[i + 2]) : -1;
    const c4 = i + 3 < clean.length ? B64_CHARS.indexOf(clean[i + 3]) : -1;
    if (c1 < 0 || c2 < 0) break;
    bytes.push((c1 << 2) | (c2 >> 4));
    if (c3 >= 0) bytes.push(((c2 & 15) << 4) | (c3 >> 2));
    if (c4 >= 0) bytes.push(((c3 & 3) << 6) | c4);
  }
  return bytesToUtf8(new Uint8Array(bytes));
}

export function mirrorTransactionType(
  senderType: TransactionType
): TransactionType {
  return senderType === 'LENT' ? 'REPAID' : 'LENT';
}

export interface SyncTxInput {
  syncUid: string;
  type: TransactionType;
  amount: number;
  dateIso: string;
  note?: string | null;
  dueDate?: string | null;
}

/**
 * Encodes up to the 40 most recent transactions for an account into a single
 * Smart Merge Catch-Up link so pasting the latest WhatsApp message merges
 * any missed transactions automatically without overwriting existing records.
 */
export function buildAccountSyncLink(input: {
  senderName?: string;
  senderPhone?: string;
  transactions: SyncTxInput[];
}): string {
  // Sort newest first, take up to MAX_BUNDLE_TX, then store oldest -> newest
  const sorted = [...input.transactions]
    .sort(
      (a, b) =>
        new Date(b.dateIso).getTime() - new Date(a.dateIso).getTime()
    )
    .slice(0, MAX_BUNDLE_TX)
    .reverse();

  const tuples: CompactSyncTxTuple[] = sorted.map((t) => {
    const code: 'L' | 'R' = t.type === 'LENT' ? 'L' : 'R';
    const note = t.note?.trim() ? t.note.trim().slice(0, 80) : undefined;
    const due = t.dueDate?.trim() ? t.dueDate.trim().slice(0, 30) : undefined;
    if (due) {
      return [t.syncUid, code, t.amount, t.dateIso, note ?? '', due];
    }
    if (note) {
      return [t.syncUid, code, t.amount, t.dateIso, note];
    }
    return [t.syncUid, code, t.amount, t.dateIso];
  });

  const bundle: SmartSyncBundleV2 = {
    v: 2,
    tx: tuples,
  };
  if (input.senderName?.trim()) {
    bundle.sn = input.senderName.trim().slice(0, 60);
  }
  if (input.senderPhone?.trim()) {
    bundle.sp = input.senderPhone.trim().slice(0, 24);
  }

  const encoded = encodeBase64Url(JSON.stringify(bundle));
  return `money-trap://sync?d=${encoded}`;
}

export function parseSmartSyncLink(input: string): ParsedSyncBundle | null {
  if (!input) return null;

  const match = input.match(
    /(?:money-trap:\/\/sync|https?:\/\/[^\s]*sync[^\s]*)\?[^\s]*\bd=([A-Za-z0-9\-_%]+)/i
  );
  let dataParam = match?.[1] ? decodeURIComponent(match[1]) : '';

  if (!dataParam && input.includes('d=')) {
    const queryStart = input.indexOf('?');
    if (queryStart >= 0) {
      const query = input.slice(queryStart + 1).split(/\s/)[0];
      for (const part of query.split('&')) {
        const [k, v] = part.split('=');
        if (k === 'd' && v) {
          dataParam = decodeURIComponent(v);
          break;
        }
      }
    }
  }

  if (!dataParam) return null;

  try {
    const decoded = decodeBase64Url(dataParam);
    const raw = JSON.parse(decoded) as
      | Partial<SmartSyncBundleV2>
      | Partial<SmartSyncPayloadV1>;

    // v2 Full Account Smart Merge Bundle
    if (raw.v === 2 && Array.isArray((raw as SmartSyncBundleV2).tx)) {
      const bundle = raw as SmartSyncBundleV2;
      const items: ParsedSyncItem[] = [];
      const seen = new Set<string>();

      for (const tuple of bundle.tx) {
        if (!Array.isArray(tuple) || tuple.length < 4) continue;
        const [id, tCode, amount, dateIso, note, dueDate] = tuple;
        if (
          typeof id !== 'string' ||
          !id.trim() ||
          seen.has(id.trim()) ||
          (tCode !== 'L' && tCode !== 'R') ||
          typeof amount !== 'number' ||
          !Number.isFinite(amount) ||
          amount <= 0 ||
          typeof dateIso !== 'string'
        ) {
          continue;
        }
        seen.add(id.trim());
        const senderType: TransactionType = tCode === 'L' ? 'LENT' : 'REPAID';
        items.push({
          syncUid: id.trim(),
          senderType,
          mirroredType: mirrorTransactionType(senderType),
          amount,
          dateIso,
          note: typeof note === 'string' && note.trim() ? note.trim() : undefined,
          dueDate:
            typeof dueDate === 'string' && dueDate.trim()
              ? dueDate.trim()
              : undefined,
        });
      }

      if (items.length === 0) return null;
      return {
        senderName: typeof bundle.sn === 'string' ? bundle.sn : undefined,
        senderPhone: typeof bundle.sp === 'string' ? bundle.sp : undefined,
        items,
      };
    }

    // Legacy v1 single-transaction payload
    if (raw.v === 1) {
      const v1 = raw as Partial<SmartSyncPayloadV1>;
      if (
        typeof v1.id !== 'string' ||
        !v1.id.trim() ||
        (v1.t !== 'L' && v1.t !== 'R') ||
        typeof v1.a !== 'number' ||
        !Number.isFinite(v1.a) ||
        v1.a <= 0 ||
        typeof v1.d !== 'string'
      ) {
        return null;
      }
      const senderType: TransactionType = v1.t === 'L' ? 'LENT' : 'REPAID';
      return {
        senderName: typeof v1.sn === 'string' ? v1.sn : undefined,
        senderPhone: typeof v1.sp === 'string' ? v1.sp : undefined,
        items: [
          {
            syncUid: v1.id.trim(),
            senderType,
            mirroredType: mirrorTransactionType(senderType),
            amount: v1.a,
            dateIso: v1.d,
            note: typeof v1.n === 'string' ? v1.n : undefined,
            dueDate: typeof v1.due === 'string' ? v1.due : undefined,
          },
        ],
      };
    }

    return null;
  } catch {
    return null;
  }
}
