# Finote handover · 2026-12-16

**Android pilot NO-GO.** Phase 1D local verification finished with an open Expo Doctor finding. Stop here. Phase 2 requires owner approval and a defined scope.

## Implemented locally

- 1A established atomic financial operations and owner checks.
- 1B added v2 minor units, UTC reporting, deletion safeguards and recovery.
- 1C reviewed Firestore security and replay protection. The historical suite reported 42 passes.
- 1D documented operational decisions, added offline migration planning and backup checks, and made unknown historical currencies explicit. See [agent guide](../AGENTS.md) for architecture, invariants, commands and safety limits.

## Phase 1D evidence

PowerShell resolved pnpm.ps1 under Restricted policy. The installed pnpm.cmd worked without changing policy. Used Node 26.12.1, pnpm 10.28.1 and Java 25.0.5.1. Firebase CLI used isolated settings. Expo checks used public metadata with dotenv disabled.

| Check | Final result |
| --- | --- |
| Offline Vitest | 9 planner and 8 reconciliation passes |
| Full demo-finote run | 52/52 across four files, including the 17 offline tests, 28 financial operations and 7 money/reporting tests. Baseline was 49/49. |
| Synthetic CLI smoke | Missing approval blocked output, approved candidate reconciled, overwrite refused |
| TypeScript and ESLint | Typecheck passed. ESLint exited 0 with 18 existing warnings in auth hooks, services, types and financial tests. |
| Expo SDK 54 compatibility | Dependencies up to date |
| Expo Doctor 1.21.9 | 17/18, exit 1. React Native Directory flags @react-native-community/blur as unmaintained. Tabs use expo-blur. Review removal separately. |
| Git | Tracked, staged and untracked whitespace checks passed with Windows CRLF handling. Review existing backups and inventory text files before staging. |

Reconciliation accepted unsupported codes through Intl defaults and could overlook contradictory or invalid opening amounts. Shared the planner allowlist and validated both opening representations. Three new cases cover these defects. Imported Buffer explicitly for ESLint, isolated Vitest from dotenv, excluded generated Expo and Modernize runtime files from lint, and ignored emulator debug logs. Vite warns about future native loading of the TypeScript config.

## Release gates

Confirm or quarantine legacy currency history. The runtime USD fallback cannot establish owner intent. Verify independent backups and rehearse an isolated Firebase restore. Synthetic restoration only checks local JSON. Obtain separate rules/index approval and deployment verification. Resolve public receipt delivery, upload controls and cleanup, currency provider restrictions, retention and monitoring. Require signed Android testing on two devices and OS versions and written approval before ten invitations. See [pilot criteria](production-roadmap.md#pilot-acceptance-criteria).
