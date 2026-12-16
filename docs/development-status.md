# Finote handover · 2026-12-16

**Android pilot NO-GO.** Phase 2D implemented locally. Wait for explicit Phase 2E approval. All production gates below remain in place.

## Phase 2D evidence

The final demo-finote emulator run passed 102/102 tests across 15 files, including 85 prior tests and 17 new cases. Coverage includes hydration, account isolation, masking, search and rate lifecycles, mocked local storage exports, CSV safety and financial utility arithmetic.

The verified Phase 2C checkpoint is 7f78d19. Phase 2D remains uncommitted. [Profile, preferences, utilities and device verification](profile-settings-utilities.md) documents the architecture, CSV boundaries, calculator assumptions and test commands. The new account preview is isolated from Firebase and uses separate local preference keys. English remains the only supported language. No notification, account deletion, biometric, sync or private delivery infrastructure was added.

TypeScript and strict ESLint passed. Expo SDK 54.0.38 remains compatible and Doctor passed 18/18. Local Android development JS and production Hermes exports passed. The production bundle excluded preview launchers and sample markers. Existing Expo file-system 19.0.24 is now a direct dependency. Physical verification is pending. WSL ADB listed no device. No native performance claims.

### Proposed Phase 2E · pending approval

1. Capture physical Android baselines with all synthetic preview roots, including TalkBack, large text, cold start, low-motion and haptic behavior.
2. Refine press timing, focus restoration, keyboard dismissal, modal transitions and interrupted interactions based on those findings. Keep recycled rows free of entrance animations.
3. Verify local CSV saving and account transitions in an isolated Android test build. Compare frame timing and memory before and after, then repeat the full regression suite and production preview-exclusion checks.

## Phase 2C evidence

Checkpoint daedcd7 records only Phase 2B. Wallet and Statistics were subsequently committed as 7f78d19. [Verification and Android instructions](wallet-statistics.md) cover the shared wallet listener, focused history and reporting queries, local filters, v2 currency isolation, UTC boundaries and synthetic previews.

- 85/85 tests across 11 files, including the previous 69 tests and 16 additional cases. TypeScript passed. ESLint passed with zero errors and zero warnings.
- SDK 54 dependencies compatible. Expo Doctor 18/18. Android development JS and production Hermes exported locally. Production contained report labels and excluded the fixture launcher and sample markers.
- Synthetic tests cover preparation, mocked React rendering and listener cleanup. Android hardware, native performance, TalkBack and interactive save/delete verification are still pending. No new packages, Firebase configuration, financial writes or deployments.

### Original Phase 2D plan

1. Finish isolated Android checks for Home, Wallet and Statistics, including form behavior and accessibility.
2. Adopt the design system for Profile and Settings. Preserve authentication, session handling and existing profile-service contracts.
3. Update utility navigation, search and exchange-rate presentation. Keep informational rates separate from financial totals. Preserve privacy and receipt restrictions.
4. Add synthetic interaction, accessibility and account-switch tests. Repeat strict lint, TypeScript, emulator, Expo and Android export checks.

## Phase 2B evidence

Local checkpoints 511d197 and cd1476a preserve Phase 1D and Phase 2A respectively. The alternate index is historical. Do not reuse it. Phase 2B was subsequently committed as daedcd7.

Home now uses a single FlashList, separate per-currency summaries, UTC groups, accessible actions, loading and retry states, and dark/light presentation. Removed the second auth provider after adding lifecycle coverage. See [dashboard verification](dashboard-verification.md) for checkpoint scope, synthetic timings, test limitations and device commands.

Local checks cover 60 baseline cases plus nine dashboard tests, strict TypeScript, zero-warning lint, SDK compatibility, Expo Doctor 18/18 and both Android exports. No physical Android FPS, memory, TalkBack or visual validation has been performed.

### Original Phase 2C plan

1. Verify Home on physical Android hardware and capture a Wallet and Statistics reference using synthetic data.
2. Adopt the shared typography, per-currency display and accessible list states on Wallet. Preserve verified deletion, ownership and edit constraints.
3. Adopt responsive charts and screen-reader summaries on Statistics. Preserve UTC boundaries and isolate currencies. Reuse existing chart calculations.
4. Repeat lifecycle, financial, emulator, accessibility, bundle and device checks. Keep production release decisions separate.

## Phase 2A evidence

See the [frontend audit, preview instructions and Phase 2B proposal](frontend-architecture.md). Added opt-in semantic themes, Inter typography, accessible controls, financial displays, responsive surfaces and reduced-motion transitions. A separate development root renders synthetic examples without mounting Auth. Existing screen designs remain unchanged.

| Check | Result |
| --- | --- |
| Firestore demo-finote suite | 60/60 across five files, including all 52 baseline cases and eight presentation tests |
| TypeScript and ESLint | Both passed, zero warnings with ESLint --max-warnings 0 |
| Expo dependencies and Doctor | SDK 54 compatible, 18/18 after removing unused community blur |
| Local Android exports | Development JS and production Hermes succeeded. Production contained no preview flag or gallery strings. No EAS build or distribution. |
| Git | Tracked, staged and new-file whitespace checks. Credentials, exports, backups and inventory files excluded by ignore rules. |

Component tests render React with mocked native hosts. Device appearance, TalkBack, authentication transitions, frame pacing and haptics remain unverified. No Android device tooling was available locally. The existing Firebase Auth compat peer warning and Vite config warning remain.

The proposed Phase 1D checkpoint was committed under the subsequent Phase 2B authorization.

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
