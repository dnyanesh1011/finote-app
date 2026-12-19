<div align="center">

# Finote

**Personal finance, engineered for accuracy.**

A mobile financial management application combining exact monetary arithmetic, real-time financial reporting, account isolation and a refined native-inspired experience.

![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![React Native](https://img.shields.io/badge/React_Native-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![Expo](https://img.shields.io/badge/Expo_SDK_54-000020?style=flat-square&logo=expo)
![Firebase](https://img.shields.io/badge/Firebase-FFCA28?style=flat-square&logo=firebase&logoColor=black)
![Tests](https://img.shields.io/badge/Verified_baseline-317_tests-238636?style=flat-square)
![Status](https://img.shields.io/badge/Status-Pre--production-D97706?style=flat-square)

[Overview](#overview) · [Engineering](#engineering-highlights) · [Architecture](#architecture) · [Verification](#verification) · [Getting started](#getting-started)

</div>

## Overview

Finote helps users organize wallets, record income and expenses, understand spending patterns and manage personal financial records from a unified mobile interface.

This repository is a substantially re-engineered continuation of [Aayush Bharti's original Finote project](https://github.com/AayushBharti/finote-app), developed by [Dnyanesh Fulsundar](https://github.com/dnyanesh1011) with an emphasis on financial correctness, maintainability, security and interaction quality.

The central engineering challenge is not simply displaying transactions: it is keeping balances, transaction history, account boundaries and asynchronous operations consistent even when requests fail, overlap or are retried.

## Product capabilities

| Area | Capabilities |
| --- | --- |
| Wallets | Multiple wallets, balance tracking and currency-aware organization |
| Transactions | Income and expense recording, editing, deletion, categorization and search |
| Analytics | Weekly, monthly and yearly reporting; grouped bar charts, cash-flow trends, category breakdowns and savings rate |
| Account | Firebase authentication, profile management, password changes and account switching |
| Privacy | Biometric application lock, amount masking and application-level capture/privacy controls |
| Experience | Light, dark and system themes, interactive gestures, animated navigation and accessible feedback |
| Portability | CSV financial exports and local synthetic development scenarios |

## Engineering highlights

### Financial integrity

- Integer minor-unit arithmetic for exact monetary calculations, with explicit currency provenance.
- Atomic Firestore mutations to keep wallet balances and transaction records consistent.
- Revision checks, stable operation identifiers and replay protection for supported financial mutations.
- Historical-record quarantine and explicit reconciliation workflows for uncertain legacy currency data.
- Conservative restrictions on destructive wallet operations until trusted lifecycle management is available.

### Application architecture and performance

- Centralized authentication and account-scoped state management.
- Virtualized transaction history using FlashList and bounded dashboard queries.
- Retained Statistics presentation to avoid unnecessary remounting and repeated loading during tab navigation.
- Memoized chart geometry and targeted render optimizations.
- Isolated synthetic development and minified-runtime verification workflows.

### Interaction engineering

- Reanimated and Gesture Handler driven transitions with finger-following swipe-back, cancellation and interruption handling.
- Persistent animated navigation capsule and coordinated tab icon interactions.
- Reusable semantic typography, theme tokens, dialogs, toasts and bottom sheets.
- Reduced-motion support, haptic feedback and draft-exit safeguards.

### Security and privacy

- Ownership-aware Firestore authorization and financial validation rules.
- Account-scoped subscriptions, asynchronous callback invalidation and feedback isolation.
- Reauthentication for sensitive account operations.
- Biometric presentation locking, privacy shielding and capture-protection integration.
- Emulator-based adversarial verification and documented production-readiness gates.

## Architecture

```mermaid
flowchart TD
    UI[React Native screens and design system] --> STATE[Account-scoped providers and hooks]
    STATE --> SERVICES[Financial and account services]
    SERVICES --> DOMAIN[Money, currency and operation validation]
    SERVICES --> AUTH[Firebase Authentication]
    SERVICES --> DB[Cloud Firestore]
    RULES[Firestore Security Rules] -. Authorization and invariants .-> DB
    LAB[Synthetic development laboratory] -. Isolated configuration .-> AUTH
    LAB -. Isolated configuration .-> DB
    TESTS[Regression and emulator tests] -. Verification .-> SERVICES
    TESTS -. Verification .-> RULES
```

The application separates presentation, account state, financial operations and persistence. Client validation improves usability; Firestore rules independently enforce supported authorization and financial invariants.

## Technology stack

| Layer | Technology |
| --- | --- |
| Mobile | React Native, Expo SDK 54, TypeScript |
| Navigation | Expo Router |
| Animation and gestures | React Native Reanimated, React Native Gesture Handler |
| Lists | Shopify FlashList |
| Backend | Firebase Authentication, Cloud Firestore, Security Rules |
| Development | pnpm, Metro, Firebase Emulator Suite |
| Quality | Automated regression tests, TypeScript, ESLint, Expo Doctor, Hermes bundle verification |

## Verification

The following results describe the completed Phase 2 baseline, subsequently rechecked during the Phase 3A assurance review where applicable. They are historical engineering evidence, not live CI badges.

| Verification | Recorded result |
| --- | ---: |
| Automated regression suite | 317 / 317 passed |
| Automated test files | 38 |
| Skipped regression tests | 0 |
| Physical acceptance — standard Expo Go runtime | 29 / 29 passed |
| Physical acceptance — minified Expo Go runtime | 29 / 29 passed |
| Expo Doctor (Phase 2) | 18 / 18 checks passed |
| Synthetic lab verification (Phase 2) | 7 / 7 passed |

Physical acceptance was performed on a OnePlus 15R using Expo Go over a private LAN. Coverage included financial precision, interrupted operations, account isolation, privacy controls, large histories, navigation, themes and reduced motion.

These results do not establish native release-build performance, measured display FPS or production security certification.

## Getting started

### Prerequisites

- Git and Node.js
- pnpm
- Java runtime compatible with the Firebase Emulator Suite
- Expo Go compatible with the project's Expo SDK
- A development computer and Android device on the same private network

### Run the isolated development lab

```bash
git clone https://github.com/dnyanesh1011/finote-app.git
cd finote-app
pnpm install --frozen-lockfile
pnpm lab
```

Repository access is required while the repository is private. Scan the terminal QR code with Expo Go. The lab uses synthetic accounts and financial fixtures with local Firebase emulators rather than production records.

To test the minified synthetic JavaScript runtime, stop the existing lab and run:

```bash
pnpm lab:benchmark
```

To verify the lab configuration:

```bash
pnpm lab:check
```

On Windows PowerShell, use `pnpm.cmd` in place of `pnpm` if script execution policy blocks the PowerShell shim.

Never place administrative credentials or real financial records in the synthetic lab or commit environment secrets.

## Repository structure

```text
app/          Application routes and screens
components/   Reusable UI and interaction components
config/       Runtime and Firebase configuration
context/      Shared account and application state
dev/          Synthetic fixtures and development tools
hooks/        Reusable application hooks
services/     Financial, account and persistence operations
utils/        Domain and presentation utilities
scripts/      Development and verification tooling
tests/        Automated regression coverage
docs/         Engineering decisions and verification records
```

## Project status

**Pre-production — not yet approved for real financial use.**

The financial foundation, application experience and initial architecture assurance milestones are complete. Trusted pilot authorization and further production hardening are in progress. Independent human assurance, operational readiness and signed Android release qualification remain outstanding.

Public receipt/profile uploads are not enabled pending private media delivery. No live pilot, store release or production-readiness claim is made for this redevelopment.

## Attribution and license

- **Original project:** [Aayush Bharti](https://github.com/AayushBharti) — [Finote upstream repository](https://github.com/AayushBharti/finote-app).
- **Redevelopment and engineering contributions:** [Dnyanesh Fulsundar](https://github.com/dnyanesh1011).

Original contributors and their Git history are preserved. See the repository's [LICENSE](LICENSE) for applicable licensing terms.

---

<div align="center">

**Finote — correctness first, experience by design.**

</div>
