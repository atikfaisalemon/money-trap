import { Alert, Linking } from 'react-native';
import {
  formatAmount,
  formatFullDate,
  normalizePhoneForWhatsApp,
} from './format';

export type WhatsAppLanguage = 'bn' | 'en';
export type TransactionType = 'LENT' | 'REPAID';

export interface TransactionMessageParams {
  borrowerName: string;
  type: TransactionType;
  amount: number;
  previousBalance: number;
  newBalance: number;
  note?: string | null;
  dueDate?: string | null;
  dateIso: string;
  currency: string;
  lang: WhatsAppLanguage;
  syncLink?: string;
}

export interface ReminderMessageParams {
  borrowerName: string;
  balance: number;
  dueDate?: string | null;
  currency: string;
  lang: WhatsAppLanguage;
  syncLink?: string;
}

export function buildTransactionMessage(params: TransactionMessageParams): string {
  const {
    borrowerName,
    type,
    amount,
    previousBalance,
    newBalance,
    note,
    dueDate,
    dateIso,
    currency,
    lang,
    syncLink,
  } = params;

  const formattedAmount = formatAmount(amount, currency);
  const formattedDate = formatFullDate(dateIso, lang);

  if (lang === 'bn') {
    const typeLabel =
      type === 'LENT' ? 'টাকা দেওয়া হয়েছে (হালাত)' : 'টাকা গ্রহণ/ফেরত পাওয়া গেছে';
    const prevLabel =
      previousBalance < 0
        ? `আগের হিসাব (আপনার পাওনা): ${formatAmount(previousBalance, currency)}`
        : `আগের বকেয়া: ${formatAmount(previousBalance, currency)}`;
    const newLabel =
      newBalance < 0
        ? `*বর্তমান হিসাব (আপনার পাওনা): ${formatAmount(newBalance, currency)}*`
        : newBalance === 0
        ? `*বর্তমান হিসাব: পরিশোধিত (${formatAmount(0, currency)})*`
        : `*বর্তমান মোট বকেয়া: ${formatAmount(newBalance, currency)}*`;

    const lines = [
      `*Money Trap - হিসাব আপডেট*`,
      ``,
      `নাম: ${borrowerName}`,
      `ধরন: ${typeLabel}`,
      `পরিমাণ: ${formattedAmount}`,
      `তারিখ: ${formattedDate}`,
      prevLabel,
      newLabel,
    ];
    if (dueDate?.trim() && newBalance > 0) {
      lines.push(`ফেরত দেওয়ার তারিখ: ${dueDate.trim()}`);
    }
    if (note?.trim()) {
      lines.push(`নোট: ${note.trim()}`);
    }
    if (syncLink?.trim()) {
      lines.push(
        ``,
        `Money Trap-এ হিসাব সিঙ্ক করতে লিংকে ট্যাপ করুন:`,
        syncLink.trim()
      );
    }
    return lines.join('\n');
  }

  const typeLabel =
    type === 'LENT' ? 'Money Given (Halat)' : 'Money Received / Repaid';
  const prevLabel =
    previousBalance < 0
      ? `Previous Balance (I Owe You): ${formatAmount(previousBalance, currency)}`
      : `Previous Due: ${formatAmount(previousBalance, currency)}`;
  const newLabel =
    newBalance < 0
      ? `*Current Balance (I Owe You): ${formatAmount(newBalance, currency)}*`
      : newBalance === 0
      ? `*Current Balance: Settled (${formatAmount(0, currency)})*`
      : `*Current Total Due: ${formatAmount(newBalance, currency)}*`;

  const lines = [
    `*Money Trap — Account Update*`,
    ``,
    `Name: ${borrowerName}`,
    `Type: ${typeLabel}`,
    `Amount: ${formattedAmount}`,
    `Date: ${formattedDate}`,
    prevLabel,
    newLabel,
  ];
  if (dueDate?.trim() && newBalance > 0) {
    lines.push(`Due Date: ${dueDate.trim()}`);
  }
  if (note?.trim()) {
    lines.push(`Note: ${note.trim()}`);
  }
  if (syncLink?.trim()) {
    lines.push(``, `Tap to sync in Money Trap:`, syncLink.trim());
  }
  return lines.join('\n');
}

export function buildReminderMessage(params: ReminderMessageParams): string {
  const { borrowerName, balance, dueDate, currency, lang, syncLink } = params;
  const formattedBalance = formatAmount(balance, currency);
  const syncFooter = syncLink?.trim()
    ? lang === 'bn'
      ? `\n\nMoney Trap-এ পুরো হিসাব সিঙ্ক করতে এই মেসেজ কপি করে পেস্ট করুন:\n${syncLink.trim()}`
      : `\n\nCopy & paste this message in Money Trap to sync all records:\n${syncLink.trim()}`
    : '';

  if (lang === 'bn') {
    if (balance < 0) {
      return (
        [
          `আসসালামু আলাইকুম ${borrowerName},`,
          `Money Trap হিসাব অনুযায়ী আপনার কাছে আমার বর্তমান দেনা *${formattedBalance}*।`,
          `খুব শীঘ্রই পরিশোধ করে দেবো ইনশাআল্লাহ। ধন্যবাদ!`,
        ].join('\n') + syncFooter
      );
    }
    if (balance === 0) {
      return (
        [
          `আসসালামু আলাইকুম ${borrowerName},`,
          `Money Trap হিসাব অনুযায়ী আমাদের বর্তমান হিসাব সম্পূর্ণ পরিশোধিত (*${formattedBalance}*)। ধন্যবাদ!`,
        ].join('\n') + syncFooter
      );
    }
    const lines = [
      `আসসালামু আলাইকুম ${borrowerName},`,
      `Money Trap হিসাব অনুযায়ী আপনার কাছে বর্তমান বকেয়া *${formattedBalance}*।`,
    ];
    if (dueDate?.trim()) {
      lines.push(`ফেরত দেওয়ার সম্ভাব্য তারিখ: ${dueDate.trim()}।`);
    }
    lines.push(`সময়মতো পরিশোধ করলে উপকৃত হব। ধন্যবাদ!`);
    return lines.join('\n') + syncFooter;
  }

  if (balance < 0) {
    return (
      [
        `Hi ${borrowerName},`,
        `Quick update from Money Trap: I currently owe you *${formattedBalance}*.`,
        `I will settle it soon. Thank you!`,
      ].join('\n') + syncFooter
    );
  }
  if (balance === 0) {
    return (
      [
        `Hi ${borrowerName},`,
        `Quick update from Money Trap: our account is completely settled (*${formattedBalance}*). Thank you!`,
      ].join('\n') + syncFooter
    );
  }

  const lines = [
    `Hi ${borrowerName},`,
    `Friendly reminder from Money Trap: your current due balance is *${formattedBalance}*.`,
  ];
  if (dueDate?.trim()) {
    lines.push(`Expected return date: ${dueDate.trim()}.`);
  }
  lines.push(`Thank you!`);
  return lines.join('\n') + syncFooter;
}

/**
 * Opens WhatsApp directly to the borrower's chat with a pre-filled message.
 * Returns true if the URL was launched successfully.
 */
export async function openWhatsAppChat(
  rawPhone: string,
  message: string
): Promise<boolean> {
  const phone = normalizePhoneForWhatsApp(rawPhone);
  if (!phone) {
    Alert.alert(
      'Missing Phone Number',
      'Please add a valid WhatsApp phone number for this person first.'
    );
    return false;
  }

  const encoded = encodeURIComponent(message);
  const deepLink = `whatsapp://send?phone=${phone}&text=${encoded}`;
  const webLink = `https://wa.me/${phone}?text=${encoded}`;

  try {
    const canOpenNative = await Linking.canOpenURL(deepLink);
    if (canOpenNative) {
      await Linking.openURL(deepLink);
      return true;
    }
    await Linking.openURL(webLink);
    return true;
  } catch {
    Alert.alert(
      'Could Not Open WhatsApp',
      'Make sure WhatsApp is installed on this device or try again later.'
    );
    return false;
  }
}
