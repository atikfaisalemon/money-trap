# Money Trap

An offline-first personal loan and shared-expense ledger mobile app built with **Expo**, **React Native**, **Expo Router**, and **SQLite**. Track who owes you (and who you owe), send WhatsApp reminders, sync ledgers via smart links, and back up your data locally — with full **Bengali (`bn`)** and **English (`en`)** support.

---

## Features

- **Offline-First SQLite Ledger** — Stores borrowers, `LENT` / `REPAID` transactions, notes, due dates, and settings locally in `money_trap.db` using `expo-sqlite` (WAL mode + foreign keys).
- **Contact Integration** — Import people directly from your phone contacts via `expo-contacts`.
- **WhatsApp Reminders & Receipts** — Generate formatted Bengali or English transaction messages and open them directly in WhatsApp.
- **Smart Sync Links** — Share compact encoded deep links (`money-trap://sync`) so two people can mirror and merge transactions cleanly without a backend server.
- **Local Backup & Restore** — Export and import full ledger backups using `expo-file-system`, `expo-document-picker`, and `expo-sharing`, with built-in backup reminders.
- **Glassmorphism UI & Themes** — Custom glass components (`expo-blur`, `expo-glass-effect`, `expo-linear-gradient`, `expo-haptics`) with Dark and Light modes.
- **Bilingual & Multi-Currency** — Switch between Bengali (`bn`) and English (`en`), with customizable currency symbol (default `৳`).

---

## Tech Stack & Dependencies

### Core Framework

| Package | Version | Purpose |
| :--- | :--- | :--- |
| `expo` | `~58.1.5` | Managed Expo SDK runtime & tooling |
| `react` | `19.3.0` | UI library |
| `react-native` | `0.88.2` | Native mobile runtime (iOS & Android) |
| `expo-router` | `~58.1.2` | File-based navigation (`app/` directory) |
| `typescript` | `~6.0.3` | Static type checking (`devDependency`) |
| `@types/react` | `~19.3.0` | TypeScript definitions for React (`devDependency`) |

### Runtime & Native Modules

| Package | Version | Purpose |
| :--- | :--- | :--- |
| `expo-sqlite` | `~58.0.20` | Local SQLite database (`borrowers`, `transactions`, `app_settings`) |
| `expo-contacts` | `~58.0.12` | Read device contacts when adding people |
| `expo-file-system` | `~58.0.18` | Read/write local JSON backup files |
| `expo-document-picker` | `~58.0.5` | Pick backup files from device storage for restore |
| `expo-sharing` | `~58.0.25` | Native share sheet for exporting backups |
| `expo-linking` | `~58.0.18` | Deep linking (`money-trap://`) & WhatsApp links |
| `expo-constants` | `~58.0.16` | App and environment metadata |
| `expo-blur` | `~58.0.7` | Frosted glass blur surfaces |
| `expo-glass-effect` | `~58.0.6` | Native glass effect surfaces |
| `expo-linear-gradient` | `~58.0.4` | Ambient gradients & themed surfaces |
| `expo-haptics` | `~58.0.8` | Tactile haptic feedback on interactions |
| `expo-status-bar` | `~58.0.6` | Adaptive status bar styling |
| `@expo/vector-icons` | `^15.0.2` | Ionicons and vector icon sets |
| `react-native-safe-area-context` | `~5.11.1` | Safe-area insets for notches & gesture bars |
| `react-native-screens` | `~4.31.0` | Native navigation screen optimization |

---

## Prerequisites

Make sure you have the following installed before running the project:

1. **Node.js** (v20 LTS or newer recommended; tested on Node v23.5.0) — [Download Node.js](https://nodejs.org/)
2. **npm** (bundled with Node.js, v10+)
3. **Git** — [Download Git](https://git-scm.com/)
4. **To run on a physical phone (easiest):**
   - Install **Expo Go** from the [Apple App Store](https://apps.apple.com/app/expo-go/id982107779) (iOS) or [Google Play Store](https://play.google.com/store/apps/details?id=host.exp.exponent) (Android).
5. **Optional — for local emulators/simulators:**
   - **iOS Simulator:** macOS with [Xcode](https://developer.apple.com/xcode/) installed.
   - **Android Emulator:** [Android Studio](https://developer.android.com/studio) with an Android Virtual Device (AVD) configured.

Verify your Node and npm installation:

```bash
node -v
npm -v
```

---

## Getting Started (Step-by-Step)

### 1. Clone the Repository

```bash
git clone https://github.com/atikfaisalemon/money-trap.git
cd money-trap
```

### 2. Install Dependencies

```bash
npm install
```

> **Note:** If you ever add new Expo/React Native packages later, always use `npx expo install <package-name>` instead of `npm install` so Expo resolves SDK-compatible versions automatically.

### 3. Start the Development Server

```bash
npx expo start
```

This starts the Metro bundler and displays a QR code in your terminal.

### 4. Open the App

Choose any of the following options:

- **Physical Device (Expo Go):**
  - **Android:** Open the **Expo Go** app and scan the QR code from the terminal.
  - **iOS:** Open the built-in **Camera** app and scan the QR code to launch in Expo Go.
  - *(Make sure your computer and phone are on the same Wi-Fi network. If not, run `npx expo start --tunnel`.)*
- **Android Emulator:**
  ```bash
  npm run android
  ```
- **iOS Simulator (macOS only):**
  ```bash
  npm run ios
  ```
- **Web Browser:**
  ```bash
  npm run web
  ```

---

## Available Scripts & Useful Commands

| Command | Description |
| :--- | :--- |
| `npm start` / `npx expo start` | Start the Expo Metro development server |
| `npm run android` | Start and open on Android emulator / connected device |
| `npm run ios` | Start and open on iOS simulator (macOS only) |
| `npm run web` | Start and open in web browser |
| `npx tsc --noEmit` | Run TypeScript type checking |
| `npx expo-doctor` | Diagnose dependency and Expo configuration issues |
| `npx expo install --fix` | Automatically fix mismatched Expo package versions |
| `npx expo start -c` | Start Metro with a cleared cache |

---

## Building Standalone Apps with EAS

This project is pre-configured with [EAS Build](https://docs.expo.dev/build/introduction/) via `eas.json` (Android package: `com.moneytrap.app`, iOS bundle ID: `com.moneytrap.app`).

### 1. Log in to Expo

```bash
npx eas-cli@latest login
```

### 2. Build Profiles

- **Android APK (Internal / Preview Testing):**
  ```bash
  npx eas-cli@latest build --platform android --profile preview
  ```
- **Development Build (with dev client):**
  ```bash
  npx eas-cli@latest build --platform android --profile development
  npx eas-cli@latest build --platform ios --profile development
  ```
- **Production Build (Play Store / App Store):**
  ```bash
  npx eas-cli@latest build --platform all --profile production
  ```

> **Note:** `ios/` and `android/` folders are intentionally excluded (Continuous Native Generation). Native configuration lives in `app.json` and Expo config plugins.

---

## Project Structure

```text
money-trap/
├── app/                        # Expo Router screens & layouts
│   ├── _layout.tsx             # Root stack navigator, theme & DB providers, global modals
│   ├── sync.tsx                # Deep-link sync handler screen (money-trap://sync)
│   ├── (tabs)/                 # Bottom tab navigation
│   │   ├── _layout.tsx         # Custom GlassTabBar setup
│   │   ├── index.tsx           # Home / Ledger overview
│   │   ├── activity.tsx        # Transaction history & activity feed
│   │   └── settings.tsx        # Theme, language, currency, profile & backup settings
│   └── person/
│       └── [id].tsx            # Individual person ledger & transaction details
├── components/                 # Reusable UI components & modals
│   ├── AddPersonModal.tsx      # Add borrower (manual or via device contacts)
│   ├── BackupReminderModal.tsx # Periodic backup reminder dialog
│   ├── SyncLinkModal.tsx       # Smart sync link preview & merge confirmation
│   ├── TitlePeekMascot.tsx     # Animated mascot header element
│   └── glass/                  # Glassmorphism UI kit (Card, Button, Input, Modal, TabBar...)
├── db/
│   ├── database.ts             # SQLite schema, migrations & CRUD queries
│   └── MoneyTrapContext.tsx    # App-wide React context for ledger state & settings
├── theme/                      # Design tokens & Dark/Light GlassThemeContext
├── utils/
│   ├── backup.ts               # JSON export & import backup utilities
│   ├── format.ts               # Currency & date formatting helpers
│   ├── i18n.ts                 # Bengali (bn) & English (en) translations
│   ├── ledger.ts               # Balance calculation helpers
│   ├── syncLink.ts             # Smart sync payload encoder/decoder (v1 & v2)
│   └── whatsapp.ts             # WhatsApp message builder & launcher
├── web/
│   └── sync.html               # Web redirect helper for smart sync links
├── assets/                     # App icons, splash screen, mascot & branding assets
├── app.json                    # Expo configuration, plugins, permissions & deep-link scheme
├── eas.json                    # EAS Build profiles (development, preview APK, production)
├── package.json                # Dependencies & npm scripts
└── tsconfig.json               # TypeScript compiler configuration
```

---

## Database Schema

The local SQLite database (`money_trap.db`) is automatically initialized on first launch with three tables:

- **`borrowers`** — Stores each person's `id`, `name`, `phone`, `note`, `due_date`, and `created_at`.
- **`transactions`** — Stores `id`, `borrower_id` (foreign key with `ON DELETE CASCADE`), `type` (`LENT` or `REPAID`), `amount`, `note`, `due_date`, `whatsapp_sent`, `sync_uid`, and `created_at`.
- **`app_settings`** — Key-value store for `themeMode`, `currency`, `appLang`, `whatsappLang`, `myName`, and `myPhone`.

---

## Troubleshooting

- **Phone cannot connect to Metro server:**
  Run `npx expo start --tunnel` so Expo creates a tunnel URL that works even across different networks or strict firewalls.
- **Stale cache or bundler errors after pulling updates:**
  ```bash
  npx expo start -c
  ```
- **Dependency version mismatch warnings:**
  ```bash
  npx expo-doctor
  npx expo install --fix
  ```
- **Contacts permission denied on device:**
  Enable Contacts permission for Expo Go / Money Trap in your phone's system settings to use the contact picker feature.

---

## License

This project is licensed under the terms of the [LICENSE](./LICENSE) file.
