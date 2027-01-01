<div align="center">
  <img src="public/icon.svg" alt="AltumKhata Logo" width="108" height="108" />

  <h1>AltumKhata — डिजिटल बहीखाता</h1>
  <p><strong>A modern, offline-first digital ledger (Khata) app for Indian shopkeepers & small businesses.</strong></p>
  <p>Designed with a crisp iOS Liquid Glass aesthetic, built with React, Tailwind CSS, Framer Motion, and Capacitor for Android.</p>

  <p>
    <a href="https://github.com/Bakedpotato32/altumkhata/releases/latest">
      <img src="https://img.shields.io/github/v/release/Bakedpotato32/altumkhata?label=Download%20APK&color=2563EB&style=for-the-badge" alt="Download Latest APK" />
    </a>
    <a href="https://github.com/Bakedpotato32/altumkhata/actions">
      <img src="https://img.shields.io/github/actions/workflow/status/Bakedpotato32/altumkhata/build-apk.yml?label=Build&style=for-the-badge" alt="Build Status" />
    </a>
    <img src="https://img.shields.io/badge/Platform-Android%20%7C%20Web-4F46E5?style=for-the-badge" alt="Platform" />
  </p>
</div>

---

## Download Android APK

Get the latest compiled Android APK directly from the [**Releases page**](https://github.com/Bakedpotato32/altumkhata/releases/latest).

Every push to `main` automatically compiles the APK via **GitHub Actions** and attaches it to a new release ready to download and install on Android.

---

## Features

- **Customer & Supplier Ledger** — Track *Gave Credit (उधार दिया)* and *Got Paid (जमा लिया)* with running balances, favorites, credit limits, and archive support.
- **Fast Entry Modal + Built-in Calculator** — Record quick amounts with a built-in glass calculator keypad or itemized bills, payment modes (`Cash`, `UPI`, `Bank`), custom shop tags, entry dates, and next-pay promise dates. No forced keyboard popup on open.
- **WhatsApp Reminders & Receipt Studio** — Send polite, monthly, or firm WhatsApp payment reminders, share direct invoice messages, or export high-resolution **PNG slips / PDF bills** with an embedded **UPI QR code** and multiple receipt themes.
- **Daily Cashbook & Reports** — Log cash/UPI sales and expenses, view summaries, and keep your shop finances organized.
- **Reminders Hub** — One-stop view for overdue and over-limit accounts with quick call and WhatsApp actions.
- **Offline-First & Private** — All data stays locally on your device with optional **PIN Lock**, **Hide Balances** privacy toggle, **JSON Backup / Restore** (Merge or Replace), and **Light / Dark Liquid Glass** themes.
- **Bilingual UI** — Instant switching between casual **Hindi (हिन्दी)** and **English**.
- **Smooth Mobile UX** — Consistent, non-jumping bottom sheets across tabs, haptic feedback, and 60fps Framer Motion transitions.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| UI & State | React 18, Context API |
| Styling & Motion | Tailwind CSS v4, Framer Motion, Lucide Icons |
| Mobile Runtime | Capacitor 6 (Android) |
| Receipts & Media | `modern-screenshot`, `jspdf`, `qrcode`, `canvas-confetti` |
| Build & CI/CD | Vite 5, GitHub Actions, Gradle |

---

## Local Development

### Prerequisites
- Node.js 18+ (22 recommended)
- npm
- Java JDK 17 & Android SDK (only needed for local APK builds)

### Run Web App
```bash
git clone https://github.com/Bakedpotato32/altumkhata.git
cd altumkhata
npm install
npm run dev
```

### Build Production Bundle
```bash
npm run build
```

### Sync & Build Android APK Locally
```bash
npm run build
npx cap sync android
cd android && ./gradlew assembleDebug
```
The compiled APK will be output to `android/app/build/outputs/apk/debug/app-debug.apk`.

---

## Project Structure

```text
altumkhata/
├── .github/workflows/build-apk.yml   # Automated CI build + GitHub Release publisher
├── android/                          # Capacitor Android project & vector launcher icon
├── assets/icon.svg                   # Minimal Khatabook vector source icon
├── public/icon.svg                   # Web favicon & in-app emblem
├── src/
│   ├── components/                   # Liquid Glass modals, sheets, dock, views & receipt studio
│   ├── context/                      # Khata data, Language (HI/EN), and Theme contexts
│   ├── utils/                        # Haptics, receipt export, WhatsApp helpers, compression
│   ├── App.jsx
│   └── index.css
└── package.json
```

---

## Contributing & Feedback

Issues, ideas, and pull requests are welcome. If you spot a bug or want to suggest a feature, feel free to open an issue on GitHub.

<div align="center">
  <sub>Made with ❤️ for local businesses • <strong>AltumKhata</strong></sub>
</div>
