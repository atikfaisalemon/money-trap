export type AppLanguage = 'bn' | 'en';

export interface Translations {
  // App & Tabs
  appName: string;
  tabHome: string;
  tabTransactions: string;
  tabSettings: string;
  addPersonA11y: string;

  // Home Screen
  openSettingsA11y: string;
  totalReceivable: string;
  youOweBadge: (amount: string) => string;
  activeCountBadge: (count: number) => string;
  allSettled: string;
  givenThisMonth: string;
  receivedThisMonth: string;
  searchPeoplePlaceholder: string;
  tabToReceive: string;
  tabToPay: string;
  tabSettled: string;
  settledOn: (date: string) => string;
  noTransactionsYet: string;
  youOweUpdated: (date: string) => string;
  youOweLabel: string;
  dueDateLabel: (date: string) => string;
  dueAndPaid: (date: string, pct: number) => string;
  paidSummary: (pct: number, amount: string) => string;
  noMatchingAccounts: string;
  noAccountsYet: string;
  noActiveReceivables: string;
  dontOweAnyone: string;
  noSettledAccountsYet: string;
  noMatchesForQuery: (query: string) => string;
  emptyFirstPersonSub: string;
  emptyReceivablesSub: string;
  emptyYouOweSub: string;
  emptySettledSub: string;
  addFirstPerson: string;
  viewToPay: (count: number) => string;
  viewSettled: (count: number) => string;

  // Person Detail
  accountNotFound: string;
  goBack: string;
  backA11y: string;
  accountOptionsA11y: string;
  manageAccount: string;
  editAccount: string;
  deleteAccount: string;
  deleteAccountTitle: string;
  deleteAccountConfirm: (name: string) => string;
  deleteTxTitle: string;
  deleteTxConfirm: (amount: string) => string;
  cancel: string;
  delete: string;
  youOwePerson: (name: string) => string;
  settledStatus: string;
  noBalanceDue: string;
  theyOweYou: string;
  btnGave: string;
  btnPayBack: string;
  btnReceived: string;
  btnTook: string;
  btnWhatsApp: string;
  repaymentProgress: string;
  percentRepaid: (pct: number) => string;
  remaining: string;
  repaidLabel: string;
  youOweAmount: (amount: string) => string;
  youOweSubtext: string;
  btnSettle: string;
  allPreviousSettled: string;
  completedCyclesSub: (count: number) => string;
  loanEntriesTitle: string;
  entriesCount: (count: number) => string;
  defaultHalatName: string;
  statusPaid: string;
  statusPartial: string;
  statusUnpaid: string;
  amountCleared: (amount: string) => string;
  amountOfPaid: (paid: string, total: string) => string;
  amountOfTotal: (total: string) => string;
  currentTransactions: string;
  pastSettledHistory: string;
  recordsCount: (count: number) => string;
  txGaveHalat: string;
  txPaidBack: string;
  txRepaymentReceived: string;
  txMoneyReceived: string;
  pillSettled: string;
  pillOverpaid: string;
  pillFlipped: string;
  balDuePrefix: string;
  balOwePrefix: string;
  emptyPersonHistory: string;

  // Transaction Sheet
  sheetTitleGiveHalat: string;
  sheetTitlePayBack: string;
  sheetTitleReceiveRepayment: string;
  sheetTitleReceiveMoney: string;
  chipFull: (amount: string) => string;
  chipHalf: (amount: string) => string;
  previewWillSettle: (zero: string) => string;
  previewOverpayment: (amount: string) => string;
  previewYouWillOwe: (amount: string) => string;
  previewNewReceivable: (amount: string) => string;
  fieldNote: string;
  notePlaceholder: string;
  fieldReturnDate: string;
  returnDatePlaceholder: string;
  sendViaWhatsApp: string;
  errorValidAmount: string;
  errorSaveTx: string;
  ctaSaveAndWhatsApp: string;
  ctaSaveTx: string;

  // Edit & Add Person Modal
  editAccountTitle: string;
  newPersonTitle: string;
  selectContactTitle: string;
  selectContactSub: string;
  newPersonSub: string;
  searchContactsPlaceholder: string;
  noContactsFound: string;
  backToForm: string;
  pickFromContacts: string;
  fieldFullName: string;
  namePlaceholder: string;
  fieldWhatsAppNumber: string;
  phonePlaceholder: string;
  fieldExpectedReturnDate: string;
  fieldNoteOptional: string;
  personNotePlaceholder: string;
  errorEnterName: string;
  errorEnterPhone: string;
  errorSaveAccount: string;
  ctaCreateAccount: string;
  ctaSaveChanges: string;
  contactsPermTitle: string;
  contactsPermBody: string;
  contactsUnavailableTitle: string;
  contactsUnavailableBody: string;

  // Activity Screen
  transactionsTitle: string;
  filterAll: string;
  filterGiven: string;
  filterReceived: string;
  txShortGiven: string;
  txShortReceived: string;
  noActivityYet: string;
  noActivitySub: string;

  // Settings Screen
  settingsTitle: string;
  sectionAppLanguage: string;
  sectionAppearance: string;
  sectionWhatsAppLang: string;
  sectionCurrency: string;
  themeDark: string;
  themeLight: string;
  themeSystem: string;
  appLangBnSub: string;
  appLangEnSub: string;
  waLangBnSub: string;
  waLangEnSub: string;
  messagePreview: string;
  sampleBorrowerName: string;
  sampleNote: string;
  sectionBackup: string;
  exportBackupTitle: string;
  exportBackupSub: string;
  importBackupTitle: string;
  importBackupSub: string;
  backupShareDialogTitle: string;
  backupExportSuccessTitle: string;
  backupExportSuccessBody: (people: number, tx: number) => string;
  backupImportConfirmTitle: string;
  backupImportConfirmBody: (people: number, tx: number) => string;
  backupImportConfirmBtn: string;
  backupImportSuccessTitle: string;
  backupImportSuccessBody: (people: number, tx: number) => string;
  backupErrorTitle: string;
  backupInvalidFileBody: string;
  backupSharingUnavailableBody: string;
  backupGenericErrorBody: string;
  backupReminderTitle: string;
  backupReminderBody: string;
  backupReminderStats: (people: number, tx: number) => string;
  backupReminderExportBtn: string;
  backupReminderLaterBtn: string;
  aboutFooter: string;
}

const bn: Translations = {
  // App & Tabs
  appName: 'Money Trap',
  tabHome: 'হোম',
  tabTransactions: 'লেনদেন',
  tabSettings: 'সেটিংস',
  addPersonA11y: 'নতুন ব্যক্তি যোগ করুন',

  // Home Screen
  openSettingsA11y: 'সেটিংস খুলুন',
  totalReceivable: 'মোট পাওনা (হালাত)',
  youOweBadge: (amount) => `মোট দেনা ${amount}`,
  activeCountBadge: (count) => `${count} জন সক্রিয়`,
  allSettled: 'সব পরিশোধিত',
  givenThisMonth: 'এই মাসে দিয়েছি',
  receivedThisMonth: 'এই মাসে পেয়েছি',
  searchPeoplePlaceholder: 'নাম বা নম্বর দিয়ে খুঁজুন',
  tabToReceive: 'পাবো',
  tabToPay: 'দিবো',
  tabSettled: 'পরিশোধিত',
  settledOn: (date) => `পরিশোধ ${date}`,
  noTransactionsYet: 'এখনো কোনো লেনদেন নেই',
  youOweUpdated: (date) => `আপনার দেনা · ${date}`,
  youOweLabel: 'দিবো',
  dueDateLabel: (date) => `তারিখ: ${date}`,
  dueAndPaid: (date, pct) => `তারিখ: ${date} · ${pct}% পরিশোধিত`,
  paidSummary: (pct, amount) => `${pct}% পরিশোধিত · ${amount} ফেরত`,
  noMatchingAccounts: 'কোনো হিসাব পাওয়া যায়নি',
  noAccountsYet: 'এখনো কোনো ব্যক্তি নেই',
  noActiveReceivables: 'কারো কাছে পাওনা নেই',
  dontOweAnyone: 'কারো কাছে আপনার দেনা নেই',
  noSettledAccountsYet: 'কোনো পরিশোধিত হিসাব নেই',
  noMatchesForQuery: (q) => `"${q}" নামে এই তালিকায় কেউ নেই।`,
  emptyFirstPersonSub:
    'যাকে হালাত দিয়েছেন তার নাম যোগ করুন এবং হোয়াটসঅ্যাপে হিসাব পাঠান।',
  emptyReceivablesSub:
    'সবার পাওনা পরিশোধ হয়ে গেছে! "দিবো" বা "পরিশোধিত" ট্যাব দেখুন।',
  emptyYouOweSub:
    'কেউ অতিরিক্ত টাকা দিলে বা আপনি কারো কাছ থেকে নিলে এখানে দেখাবে।',
  emptySettledSub: 'যাদের হিসাব ৳0 হয়ে গেছে তাদের এখানে দেখা যাবে।',
  addFirstPerson: 'প্রথম ব্যক্তি যোগ করুন',
  viewToPay: (count) => `দিবো দেখুন (${count})`,
  viewSettled: (count) => `পরিশোধিত দেখুন (${count})`,

  // Person Detail
  accountNotFound: 'হিসাব পাওয়া যায়নি',
  goBack: 'ফিরে যান',
  backA11y: 'পেছনে যান',
  accountOptionsA11y: 'হিসাবের অপশন',
  manageAccount: 'হিসাব পরিচালনা করুন',
  editAccount: 'তথ্য এডিট করুন',
  deleteAccount: 'হিসাব মুছে ফেলুন',
  deleteAccountTitle: 'হিসাব মুছে ফেলবেন?',
  deleteAccountConfirm: (name) =>
    `${name}-এর হিসাব ও সকল লেনদেন স্থায়ীভাবে মুছে যাবে।`,
  deleteTxTitle: 'লেনদেন মুছে ফেলবেন?',
  deleteTxConfirm: (amount) => `${amount}-এর এই লেনদেনটি মুছে ফেলবেন?`,
  cancel: 'বাতিল',
  delete: 'মুছুন',
  youOwePerson: (name) => `${name}-কে দিবো`,
  settledStatus: 'পরিশোধিত',
  noBalanceDue: 'কোনো বকেয়া নেই',
  theyOweYou: 'মোট পাবো (হালাত)',
  btnGave: 'দিয়েছি',
  btnPayBack: 'পরিশোধ',
  btnReceived: 'পেয়েছি',
  btnTook: 'নিয়েছি',
  btnWhatsApp: 'হোয়াটসঅ্যাপ',
  repaymentProgress: 'চলমান হিসাবের অগ্রগতি',
  percentRepaid: (pct) => `${pct}% পরিশোধিত`,
  remaining: 'বাকি আছে',
  repaidLabel: 'ফেরত পেয়েছি',
  youOweAmount: (amount) => `আপনার দেনা ${amount}`,
  youOweSubtext: 'অতিরিক্ত পরিশোধ বা নেওয়া টাকা। পরিশোধ করে হিসাব ক্লোজ করুন।',
  btnSettle: 'পরিশোধ',
  allPreviousSettled: 'আগের সব হিসাব পরিশোধিত',
  completedCyclesSub: (count) =>
    `${count}টি হিসাব সম্পূর্ণ পরিশোধিত · নতুন লেনদেন ০ থেকে শুরু হবে`,
  loanEntriesTitle: 'হালাতের তালিকা',
  entriesCount: (count) => `${count}টি এন্ট্রি`,
  defaultHalatName: 'হালাত',
  statusPaid: 'পরিশোধিত',
  statusPartial: 'আংশিক',
  statusUnpaid: 'বাকি',
  amountCleared: (amount) => `${amount} পরিশোধিত`,
  amountOfPaid: (paid, total) => `${total}-এর মধ্যে ${paid} পরিশোধ`,
  amountOfTotal: (total) => `মোট ${total}`,
  currentTransactions: 'চলমান লেনদেন',
  pastSettledHistory: 'আগের পরিশোধিত হিসাব',
  recordsCount: (count) => `${count}টি লেনদেন`,
  txGaveHalat: 'হালাত দিয়েছি',
  txPaidBack: 'দেনা পরিশোধ করেছি',
  txRepaymentReceived: 'টাকা ফেরত পেয়েছি',
  txMoneyReceived: 'টাকা নিয়েছি',
  pillSettled: 'পরিশোধিত',
  pillOverpaid: 'অতিরিক্ত',
  pillFlipped: 'পরিবর্তিত',
  balDuePrefix: 'বাকি ',
  balOwePrefix: 'দেনা ',
  emptyPersonHistory:
    'এখনো কোনো লেনদেন নেই। টাকা দিলে "দিয়েছি" অথবা টাকা নিলে "নিয়েছি" বাটনে ট্যাপ করুন।',

  // Transaction Sheet
  sheetTitleGiveHalat: 'হালাত দিয়েছি',
  sheetTitlePayBack: 'দেনা পরিশোধ করুন',
  sheetTitleReceiveRepayment: 'টাকা ফেরত পেয়েছি',
  sheetTitleReceiveMoney: 'টাকা নিয়েছি',
  chipFull: (amount) => `সম্পূর্ণ (${amount})`,
  chipHalf: (amount) => `অর্ধেক (${amount})`,
  previewWillSettle: (zero) => `হিসাব সম্পূর্ণ পরিশোধ হবে (${zero})`,
  previewOverpayment: (amount) => `অতিরিক্ত: আপনার দেনা হবে ${amount}`,
  previewYouWillOwe: (amount) => `আপনার মোট দেনা হবে ${amount}`,
  previewNewReceivable: (amount) => `নতুন মোট পাওনা হবে ${amount}`,
  fieldNote: 'নোট',
  notePlaceholder: 'যেমন: মেডিকেল / বাসা ভাড়া',
  fieldReturnDate: 'ফেরতের তারিখ',
  returnDatePlaceholder: 'ঐচ্ছিক (যেমন: ১৫ মে)',
  sendViaWhatsApp: 'হোয়াটসঅ্যাপে পাঠান',
  errorValidAmount: 'দয়া করে ০-এর বেশি সঠিক পরিমাণ লিখুন।',
  errorSaveTx: 'লেনদেন সেভ করা যায়নি। আবার চেষ্টা করুন।',
  ctaSaveAndWhatsApp: 'সেভ ও হোয়াটসঅ্যাপ পাঠান',
  ctaSaveTx: 'লেনদেন সেভ করুন',

  // Edit & Add Person Modal
  editAccountTitle: 'তথ্য এডিট করুন',
  newPersonTitle: 'নতুন ব্যক্তি যোগ করুন',
  selectContactTitle: 'কন্টাক্ট বাছাই করুন',
  selectContactSub: 'নাম ও হোয়াটসঅ্যাপ নম্বর বসাতে কন্টাক্টে ট্যাপ করুন',
  newPersonSub: 'হালাত ও লেনদেন হিসাব রাখার জন্য প্রোফাইল তৈরি করুন',
  searchContactsPlaceholder: 'কন্টাক্ট খুঁজুন...',
  noContactsFound: 'ফোন নম্বরসহ কোনো কন্টাক্ট পাওয়া যায়নি।',
  backToForm: 'ফর্মে ফিরে যান',
  pickFromContacts: 'কন্টাক্ট থেকে বাছাই করুন',
  fieldFullName: 'পুরো নাম',
  namePlaceholder: 'যেমন: রাহাত আহমেদ',
  fieldWhatsAppNumber: 'হোয়াটসঅ্যাপ নম্বর',
  phonePlaceholder: 'যেমন: 01712-345678',
  fieldExpectedReturnDate: 'ফেরত দেওয়ার তারিখ (ঐচ্ছিক)',
  fieldNoteOptional: 'নোট (ঐচ্ছিক)',
  personNotePlaceholder: 'যেমন: অফিসের সহকর্মী',
  errorEnterName: 'দয়া করে নাম লিখুন।',
  errorEnterPhone: 'দয়া করে হোয়াটসঅ্যাপ নম্বর লিখুন।',
  errorSaveAccount: 'হিসাব সেভ করা যায়নি। আবার চেষ্টা করুন।',
  ctaCreateAccount: 'হিসাব তৈরি করুন',
  ctaSaveChanges: 'পরিবর্তন সেভ করুন',
  contactsPermTitle: 'কন্টাক্ট অনুমতি প্রয়োজন',
  contactsPermBody: 'দ্রুত ব্যক্তি বাছাই করতে সেটিংস থেকে কন্টাক্ট অনুমতি দিন।',
  contactsUnavailableTitle: 'কন্টাক্ট পাওয়া যাচ্ছে না',
  contactsUnavailableBody: 'ফোনের কন্টাক্ট পড়া যায়নি।',

  // Activity Screen
  transactionsTitle: 'সকল লেনদেন',
  filterAll: 'সব',
  filterGiven: 'দিয়েছি',
  filterReceived: 'পেয়েছি',
  txShortGiven: 'দিয়েছি',
  txShortReceived: 'পেয়েছি',
  noActivityYet: 'এখনো কোনো লেনদেন নেই',
  noActivitySub: 'যেকোনো ব্যক্তির সাথে করা লেনদেন এখানে তারিখ অনুযায়ী দেখাবে।',

  // Settings Screen
  settingsTitle: 'সেটিংস',
  sectionAppLanguage: 'অ্যাপের ভাষা',
  sectionAppearance: 'থিম',
  sectionWhatsAppLang: 'হোয়াটসঅ্যাপ মেসেজের ভাষা',
  sectionCurrency: 'কারেন্সি (মুদ্রা)',
  themeDark: 'ডার্ক গ্লাস',
  themeLight: 'লাইট গ্লাস',
  themeSystem: 'সিস্টেম ডিফল্ট',
  appLangBnSub: 'অ্যাপের সব লেখা বাংলায় দেখাবে',
  appLangEnSub: 'Display the entire app in English',
  waLangBnSub: 'হিসাব আপডেট বাংলায় যাবে',
  waLangEnSub: 'হিসাব আপডেট ইংরেজিতে যাবে',
  messagePreview: 'মেসেজ প্রিভিউ',
  sampleBorrowerName: 'রাহাত আহমেদ',
  sampleNote: 'জরুরি প্রয়োজন',
  sectionBackup: 'ব্যাকআপ ও রিস্টোর',
  exportBackupTitle: 'ব্যাকআপ এক্সপোর্ট করুন',
  exportBackupSub: 'সকল হিসাব ও লেনদেন JSON ফাইল হিসেবে সেভ করুন',
  importBackupTitle: 'ব্যাকআপ ইমপোর্ট (রিস্টোর) করুন',
  importBackupSub: 'আগের ব্যাকআপ ফাইল থেকে সকল ডেটা ফিরিয়ে আনুন',
  backupShareDialogTitle: 'Money Trap ব্যাকআপ সেভ করুন',
  backupExportSuccessTitle: 'ব্যাকআপ তৈরি হয়েছে',
  backupExportSuccessBody: (people, tx) =>
    `${people} জন ব্যক্তি ও ${tx}টি লেনদেনের ব্যাকআপ তৈরি হয়েছে।`,
  backupImportConfirmTitle: 'ব্যাকআপ রিস্টোর করবেন?',
  backupImportConfirmBody: (people, tx) =>
    `এই ফাইলে ${people} জন ব্যক্তি ও ${tx}টি লেনদেন আছে। রিস্টোর করলে বর্তমান সব ডেটা মুছে এই ব্যাকআপের ডেটা বসে যাবে।`,
  backupImportConfirmBtn: 'রিস্টোর করুন',
  backupImportSuccessTitle: 'রিস্টোর সম্পন্ন',
  backupImportSuccessBody: (people, tx) =>
    `${people} জন ব্যক্তি ও ${tx}টি লেনদেন সফলভাবে ফিরে এসেছে।`,
  backupErrorTitle: 'ব্যাকআপ ত্রুটি',
  backupInvalidFileBody: 'সঠিক Money Trap ব্যাকআপ ফাইল (.json) বাছাই করুন।',
  backupSharingUnavailableBody: 'এই ডিভাইসে ফাইল শেয়ার করার সুবিধা পাওয়া যাচ্ছে না।',
  backupGenericErrorBody: 'কাজটি সম্পন্ন করা যায়নি। আবার চেষ্টা করুন।',
  backupReminderTitle: 'ব্যাকআপ এক্সপোর্ট করুন',
  backupReminderBody:
    'আপনার সব হালাত ও লেনদেনের হিসাব নিরাপদ রাখতে নিয়মিত ব্যাকআপ ফাইল সেভ করে রাখুন, যাতে ফোন বদলালে বা ডিলিট হয়ে গেলেও ডেটা না হারায়।',
  backupReminderStats: (people, tx) =>
    `${people} জন মানুষ · ${tx} টি লেনদেন`,
  backupReminderExportBtn: 'এখনই ব্যাকআপ এক্সপোর্ট করুন',
  backupReminderLaterBtn: 'পরে করব',
  aboutFooter: 'Money Trap v1.0 · অফলাইন SQLite স্টোরেজ',
};

const en: Translations = {
  // App & Tabs
  appName: 'Money Trap',
  tabHome: 'Home',
  tabTransactions: 'Transactions',
  tabSettings: 'Settings',
  addPersonA11y: 'Add new person',

  // Home Screen
  openSettingsA11y: 'Open settings',
  totalReceivable: 'Total Receivable',
  youOweBadge: (amount) => `You Owe ${amount}`,
  activeCountBadge: (count) => `${count} active`,
  allSettled: 'All settled',
  givenThisMonth: 'Given This Month',
  receivedThisMonth: 'Received This Month',
  searchPeoplePlaceholder: 'Search by name or phone',
  tabToReceive: 'To Receive',
  tabToPay: 'To Pay',
  tabSettled: 'Settled',
  settledOn: (date) => `Settled ${date}`,
  noTransactionsYet: 'No transactions yet',
  youOweUpdated: (date) => `You owe · ${date}`,
  youOweLabel: 'To pay',
  dueDateLabel: (date) => `Due ${date}`,
  dueAndPaid: (date, pct) => `Due ${date} · ${pct}% paid`,
  paidSummary: (pct, amount) => `${pct}% paid · ${amount} repaid`,
  noMatchingAccounts: 'No matching accounts',
  noAccountsYet: 'No people added yet',
  noActiveReceivables: 'Nothing to receive',
  dontOweAnyone: "You don't owe anyone",
  noSettledAccountsYet: 'No settled accounts yet',
  noMatchesForQuery: (q) => `No accounts in this tab match "${q}".`,
  emptyFirstPersonSub:
    'Add someone you lent money to and send instant WhatsApp updates.',
  emptyReceivablesSub:
    'All receivables are cleared! Check To Pay or Settled.',
  emptyYouOweSub:
    'If someone overpays or you borrow from them, it will appear here.',
  emptySettledSub: 'Accounts with a 0 balance will appear here.',
  addFirstPerson: 'Add First Person',
  viewToPay: (count) => `View To Pay (${count})`,
  viewSettled: (count) => `View Settled (${count})`,

  // Person Detail
  accountNotFound: 'Account not found',
  goBack: 'Go Back',
  backA11y: 'Go back',
  accountOptionsA11y: 'Account options',
  manageAccount: 'Manage this account',
  editAccount: 'Edit Details',
  deleteAccount: 'Delete Account',
  deleteAccountTitle: 'Delete Account?',
  deleteAccountConfirm: (name) =>
    `This will permanently delete ${name} and all their transactions.`,
  deleteTxTitle: 'Delete Transaction?',
  deleteTxConfirm: (amount) => `Remove this ${amount} transaction?`,
  cancel: 'Cancel',
  delete: 'Delete',
  youOwePerson: (name) => `You owe ${name}`,
  settledStatus: 'Settled',
  noBalanceDue: 'No balance due',
  theyOweYou: 'They owe you',
  btnGave: 'Gave',
  btnPayBack: 'Pay Back',
  btnReceived: 'Received',
  btnTook: 'Received',
  btnWhatsApp: 'WhatsApp',
  repaymentProgress: 'Repayment Progress',
  percentRepaid: (pct) => `${pct}% repaid`,
  remaining: 'Remaining',
  repaidLabel: 'Repaid',
  youOweAmount: (amount) => `You owe ${amount}`,
  youOweSubtext: 'From overpayment or money received. Pay back to settle.',
  btnSettle: 'Settle',
  allPreviousSettled: 'All Previous Loans Settled',
  completedCyclesSub: (count) =>
    `${count} completed ${count === 1 ? 'cycle' : 'cycles'} · Next entry starts fresh from 0`,
  loanEntriesTitle: 'Loan Entries',
  entriesCount: (count) => `${count} ${count === 1 ? 'entry' : 'entries'}`,
  defaultHalatName: 'Loan (Halat)',
  statusPaid: 'Paid',
  statusPartial: 'Partial',
  statusUnpaid: 'Unpaid',
  amountCleared: (amount) => `${amount} cleared`,
  amountOfPaid: (paid, total) => `${paid} of ${total} paid`,
  amountOfTotal: (total) => `of ${total}`,
  currentTransactions: 'Current Transactions',
  pastSettledHistory: 'Past Settled History',
  recordsCount: (count) => `${count} ${count === 1 ? 'record' : 'records'}`,
  txGaveHalat: 'Money Given',
  txPaidBack: 'Paid Back',
  txRepaymentReceived: 'Repayment Received',
  txMoneyReceived: 'Money Received',
  pillSettled: 'Settled',
  pillOverpaid: 'Overpaid',
  pillFlipped: 'Flipped',
  balDuePrefix: 'Due ',
  balOwePrefix: 'Owe ',
  emptyPersonHistory:
    'No transactions yet. Tap "Gave" to lend money or "Received" if they gave you money.',

  // Transaction Sheet
  sheetTitleGiveHalat: 'Give Money (Halat)',
  sheetTitlePayBack: 'Pay Back Debt',
  sheetTitleReceiveRepayment: 'Receive Repayment',
  sheetTitleReceiveMoney: 'Receive Money',
  chipFull: (amount) => `Full (${amount})`,
  chipHalf: (amount) => `Half (${amount})`,
  previewWillSettle: (zero) => `Will settle account (${zero})`,
  previewOverpayment: (amount) => `Overpayment: You will owe ${amount}`,
  previewYouWillOwe: (amount) => `You will owe ${amount}`,
  previewNewReceivable: (amount) => `New receivable: ${amount}`,
  fieldNote: 'Note',
  notePlaceholder: 'e.g. Medical / Rent',
  fieldReturnDate: 'Return Date',
  returnDatePlaceholder: 'Optional (e.g. May 15)',
  sendViaWhatsApp: 'Send via WhatsApp',
  errorValidAmount: 'Please enter a valid amount greater than 0.',
  errorSaveTx: 'Could not save transaction. Please try again.',
  ctaSaveAndWhatsApp: 'Save & Send WhatsApp',
  ctaSaveTx: 'Save Transaction',

  // Edit & Add Person Modal
  editAccountTitle: 'Edit Details',
  newPersonTitle: 'Add New Person',
  selectContactTitle: 'Select Contact',
  selectContactSub: 'Tap a contact to fill name & WhatsApp number',
  newPersonSub: 'Create a profile to track money given and received',
  searchContactsPlaceholder: 'Search contacts...',
  noContactsFound: 'No contacts with phone numbers found.',
  backToForm: 'Back to Form',
  pickFromContacts: 'Pick from Contacts',
  fieldFullName: 'Full Name',
  namePlaceholder: 'e.g. Rahat Ahmed',
  fieldWhatsAppNumber: 'WhatsApp Number',
  phonePlaceholder: 'e.g. 01712-345678',
  fieldExpectedReturnDate: 'Expected Return Date (Optional)',
  fieldNoteOptional: 'Note (Optional)',
  personNotePlaceholder: 'e.g. Office colleague',
  errorEnterName: 'Please enter a name.',
  errorEnterPhone: 'Please enter a WhatsApp phone number.',
  errorSaveAccount: 'Could not save account. Please try again.',
  ctaCreateAccount: 'Create Account',
  ctaSaveChanges: 'Save Changes',
  contactsPermTitle: 'Contacts Permission Needed',
  contactsPermBody:
    'Allow Contacts access in Settings to pick a person quickly.',
  contactsUnavailableTitle: 'Contacts Unavailable',
  contactsUnavailableBody: 'Could not read device contacts.',

  // Activity Screen
  transactionsTitle: 'Transactions',
  filterAll: 'All',
  filterGiven: 'Given',
  filterReceived: 'Received',
  txShortGiven: 'Given',
  txShortReceived: 'Received',
  noActivityYet: 'No transactions yet',
  noActivitySub:
    'Transactions you record with anyone will appear here in chronological order.',

  // Settings Screen
  settingsTitle: 'Settings',
  sectionAppLanguage: 'APP LANGUAGE',
  sectionAppearance: 'APPEARANCE',
  sectionWhatsAppLang: 'WHATSAPP MESSAGE LANGUAGE',
  sectionCurrency: 'CURRENCY',
  themeDark: 'Dark Glass',
  themeLight: 'Light Glass',
  themeSystem: 'System Default',
  appLangBnSub: 'অ্যাপের সব লেখা বাংলায় দেখাবে',
  appLangEnSub: 'Display the entire app in English',
  waLangBnSub: 'WhatsApp updates sent in Bangla',
  waLangEnSub: 'Clean English receipt format',
  messagePreview: 'Message Preview',
  sampleBorrowerName: 'Rahat Ahmed',
  sampleNote: 'Emergency help',
  sectionBackup: 'BACKUP & RESTORE',
  exportBackupTitle: 'Export Backup',
  exportBackupSub: 'Save all people & transactions as a JSON file',
  importBackupTitle: 'Import Backup',
  importBackupSub: 'Restore all data from a previous backup file',
  backupShareDialogTitle: 'Save Money Trap Backup',
  backupExportSuccessTitle: 'Backup Ready',
  backupExportSuccessBody: (people, tx) =>
    `Exported ${people} ${people === 1 ? 'person' : 'people'} and ${tx} ${tx === 1 ? 'transaction' : 'transactions'}.`,
  backupImportConfirmTitle: 'Restore Backup?',
  backupImportConfirmBody: (people, tx) =>
    `This file contains ${people} ${people === 1 ? 'person' : 'people'} and ${tx} ${tx === 1 ? 'transaction' : 'transactions'}. Restoring will replace all current data in the app.`,
  backupImportConfirmBtn: 'Restore',
  backupImportSuccessTitle: 'Restore Complete',
  backupImportSuccessBody: (people, tx) =>
    `Restored ${people} ${people === 1 ? 'person' : 'people'} and ${tx} ${tx === 1 ? 'transaction' : 'transactions'}.`,
  backupErrorTitle: 'Backup Error',
  backupInvalidFileBody: 'Please select a valid Money Trap backup (.json) file.',
  backupSharingUnavailableBody: 'File sharing is not available on this device.',
  backupGenericErrorBody: 'Something went wrong. Please try again.',
  backupReminderTitle: 'Export Your Backup',
  backupReminderBody:
    'Keep all your halat accounts and transactions safe. Export a quick backup file so you never lose your records.',
  backupReminderStats: (people, tx) =>
    `${people} people · ${tx} transactions`,
  backupReminderExportBtn: 'Export Backup Now',
  backupReminderLaterBtn: 'Remind Me Later',
  aboutFooter: 'Money Trap v1.0 · Offline-first SQLite storage',
};

export const translations: Record<AppLanguage, Translations> = { bn, en };

export function getTranslations(lang: AppLanguage): Translations {
  return translations[lang] ?? bn;
}
