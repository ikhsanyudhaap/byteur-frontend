# ByteUR

A local-only Android app for monitoring mobile data and Wi-Fi usage in real time — no account, no backend, no data leaving the device.

## Features

- **Live usage totals** — mobile data and Wi-Fi usage for today, with history by day, week, month, or a custom date range.
- **Per-app breakdown** — see which apps are using data, split by foreground vs. background usage, so you can spot an app quietly burning data while you're not using it.
- **Sensitive permission flags** — per-app rows surface which sensitive permissions (location, camera, microphone, contacts, SMS, call log) an app has actually been granted, not just declared.
- **Billing-cycle aware** — set your carrier's billing cycle start day and get totals aligned to it instead of the calendar month.
- **Data limit alerts** — set a cap and get notified as usage approaches or crosses it.
- **Daily/weekly digest** — optional notification summarizing usage over the last day or week.
- **Home screen widgets** — small, medium, and large widgets showing current usage at a glance.
- **Quick actions** — long-press the app icon to jump straight to History or Settings.
- **PDF export** — generate and share a usage report for any period.
- **Bilingual** — full English and Indonesian localization.
- **Light/dark/system theme**, with a few gradient accent variants.

## How it works

ByteUR reads usage data directly from Android's `NetworkStatsManager` via a small native Expo module (`modules/network-usage-reader`). This requires the user to grant "Usage access" in system settings — the same permission Android's own Settings/Data Usage screen relies on. All processing and storage (SQLite, via `expo-sqlite`) happens on-device; nothing is sent to any server.

## Tech stack

- [Expo](https://expo.dev) / React Native, with [Expo Router](https://docs.expo.dev/router/introduction/) for navigation
- A custom native module (Kotlin) for reading `NetworkStatsManager` data and per-app permissions
- `expo-sqlite` for local history storage, `expo-background-task` for periodic checks
- `react-native-android-widget` for the home screen widgets

## Getting started

```bash
npm install
npx expo start
```

This app depends on native code (the usage-reader module, widgets), so it needs a development build — it won't run in Expo Go. Use `npx expo run:android` locally, or `eas build --profile development`.

### Useful commands

```bash
npx expo lint        # lint
npx tsc --noEmit      # typecheck
npm test              # unit tests
npx expo-doctor       # diagnose dependency/config issues
```

## License

MIT — see [LICENSE](LICENSE).
