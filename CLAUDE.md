# CLAUDE.md

Guidance for Claude Code working in this repo.

## App

ByteUR — local-only Android app for monitoring mobile data and Wi-Fi usage in real time (per-app breakdown, permission flags, billing-cycle-aware totals, limit alerts, widgets). No account, no backend.

## Stack

Expo (managed + CNG/prebuild), React Native, TypeScript. Android-only — no iOS bundle identifier is configured.

## Backend

None — fully local/offline app.

## Before touching a screen, read

- `docs/planning-templates/mobile-ui-checklist.md` — rules for every new screen
- `docs/planning-templates/ui-foundation-checklist.md` — foundational setup (font, theme, tab bar, icons)
- `docs/planning-templates/app-store-release-checklist.md` — steps before a build/submit

## Conventions

- Default theme is **light**, not system.
- Every screen ships bilingual (EN/ID) — no English-only placeholders.
