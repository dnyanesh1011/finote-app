# Finote engineering guide

## Phase 2 closed locally | Production NO-GO

Phase 2F.5 passed 317/317 automated tests and 58/58 user-reported Expo Go checks on OnePlus 15R, 29/29 per runtime. See [Phase 2 completion and gated handoff](docs/phase-2-completion.md). Phase 3 requires explicit authorization. Earlier status and approval statements below are historical.

## Phase 2F.4 closed locally | Production NO-GO

Read the [final acceptance and release gates](docs/phase-2f4-r5-motion.md). Glide is the default root-tab motion with 245ms opaque directional travel. Keep the persistent capsule, live icons, retained Statistics and Performance v2 modal gestures. Standard Expo Go acceptance passed 7/7, with Excellent smoothness and the previous freezing sensation reported completely eliminated. The cause remains unconfirmed. Minified physical comparison, signed Android verification and native measurements remain open. PIN stays deferred. Wait for explicit Phase 2F.5 authorization.

Earlier phase notes below describe their original scope and approval state.

## Phase 2F.4-R4 | Accepted before R5

Read [R4 findings and phone checklist](docs/phase-2f4-r4-visual-hierarchy.md). R3 passed 14/14 executable checks with PIN deferred. Keep opaque signed tab travel, one measured selection, semantic Inter roles, grouped Settings, lab-only diagnostics and the persistent feedback host. Preserve Performance v2. No checkpoint or Phase 2F.5. Production NO-GO.

Read [development status](docs/development-status.md) first. Phase 2E functional implementation and [Expo Go acceptance](docs/phase-2e-acceptance.md) are complete (22/22). Production remains NO-GO. Use pnpm.cmd lab for unified synthetic Expo Go testing on a trusted private Wi-Fi LAN. Require the LOCAL LAB banner. Never use a normal authenticated launch against an unknown environment. Phase 2F.0 [physical acceptance](docs/financial-remediation.md) passed 16/16. Read [Phase 2F.0-R](docs/phase-2f0-remediation.md) for final acceptance (12/12 targeted, overlapping H4 7/7). H2 and H4 containment approved locally. Keep client hard deletion disabled and unverified history accessible but excluded from confirmed totals and unsafe writes. Preserve immutable currencyOrigin, owner-scoped creation request IDs and reviewed transaction revisions. Keep historical confirmation restricted to verified synthetic lab records. Require explicit per-record evidence and a verified opening. [Phase 2F.1 navigation](docs/phase-2f1-gesture-navigation.md) passed 16/16 on OnePlus 15R. Follow the [application-wide motion standard](docs/motion-design-system.md) for all future interaction work. Preserve the 28 dp system-edge exclusion and responsive midpoint start limit, native Back, the UID boundary and the route exit gate. [Phase 2F.2 feedback](docs/phase-2f2-feedback-system.md) passed 18/18 functional phone checks. Overall motion and dialog/toast animations were Average, sheet gestures Good. The [motion investigation](docs/phase-2f-roadmap.md) records the path to Excellent. Use useFeedback, InlineNotice and Picker. Keep critical outcomes visible, show success only on acknowledgement, and never include account details or amounts in notices. [Phase 2F.3](docs/phase-2f3-visual-motion-refinement.md) is implemented locally on ee2f473. [Phase 2F.3-R](docs/phase-2f3-motion-performance-remediation.md) and Phase 2F.3 are closed locally upon verification of the authorized checkpoint. OnePlus 15R functional 13/13 and remediation 8/8 passed. Performance v2 earned 8/8 Excellent in minified Expo Go. Expanded gesture checks G1-G8 passed 8/8 with overall quality Good. These records overlap. Preserve the v2 default and accepted geometry. Require explicit authorization for demonstrated motion regression fixes. Production NO-GO. Use pnpm.cmd lab for functional checks and pnpm.cmd lab:benchmark for synthetic gesture acceptance. Keep diagnostics off during subjective acceptance. Never launch bare --no-dev against unknown services. Use the lab-only More > Feedback examples switch. Keep decisions independent of animation completion. Production remains NO-GO. Preserve all worktree changes, including untracked files. No further commits or pushes without approval.

## Phase 2F.4-R3 | Accepted before R4

Read [R3 findings and phone protocol](docs/phase-2f4-r3-auth-navigation.md). R2 passed 16/16. Preserve the one-shot strong prompt, secure cover, disabled local PIN and verified account fallback. Keep navigator-driven tabs and measured capsule. Never disable a loaded report query on tab blur. Keep account, period and UTC invalidation. Use LOCAL LAB > Tools > Show feedback examples in More for diagnostics. No checkpoint, release or Phase 2F.5 authorization.

## Phase 2F.4-R2 | Historical baseline

Read [R2 evidence](docs/phase-2f4-r2-material-privacy-refinement.md). Prior 12/13 with R9 open. Use LOCAL LAB > Tools > Security diagnostics for synthetic verification. Keep capture release and comparison controls in dev only. Preserve the single root owner, measured tab clearance and Performance v2. Never infer device enforcement from an API response.

## Phase 2F.4-R | Prior baseline

For all Finote UI/UX work use the repository [finote-liquid-glass skill](.agents/skills/finote-liquid-glass/SKILL.md). Read it before implementation even when automatic discovery is unavailable. Use existing Inter, violet semantic tokens and Performance v2. Never log credentials or action links. Read [remediation](docs/phase-2f4-remediation.md). No checkpoint or Phase 2F.5 without approval.

## Phase 2F.4 | Account acceptance pending

Read [account verification](docs/phase-2f4-profile-account-security.md). Preserve the single Auth observer and current session checks across awaits. Treat Firestore name as display data only. Use Auth email, verification and linked provider data. Keep credentials out of persistence and messages. Do not introduce deletion, private image claims, public uploads or automatic export. Keep draft and pending guards, neutral recovery feedback, account masking and device preference scope. Run recovery only against the synthetic Auth emulator during testing. No commit, push or 2F.5 until explicitly authorized.

## Architecture and conventions

- See [Phase 2D notes](docs/profile-settings-utilities.md). Use usePreferences and useVisibility, respect system motion restrictions and mask accessible amounts. Keep account financial data out of device preferences. Search is paged. Export requires explicit user action and a local folder. Never enable public receipt or profile uploads.

- Read [Wallet and Statistics verification](docs/wallet-statistics.md). Reuse useWallets under WalletProvider. Keep history owner-scoped, use existing UTC windows and reject mismatched or unconfirmed currency data. Local filter changes must not start extra reads. Use the synthetic ledger preview for UI checks.

- Use components/ui for new presentation work. See [frontend audit](docs/frontend-architecture.md) and [Home verification](docs/dashboard-verification.md) for synthetic previews and Android checks. Keep previews outside Router and Auth. Keep one root auth provider, stable UID queries and one scrolling surface on Home.

- Expo SDK 54, React Native, TypeScript, Expo Router and pnpm. Keep routes in app/, shared UI in components/, auth in context/ and subscriptions in hooks/. Use existing services for Firebase Auth, Firestore, Cloudinary and currency access. Keep calculation helpers pure in utils/.
- Validate at service boundaries. Scope reads and mutations to the authenticated UID. Keep financial writes in services/financial-operations.ts and wallet deletion in services/wallet-operations.ts. Maintain matching firestore.rules and emulator coverage. Add regression tests for every financial fix.
- Atomically update history, balances, income, expenses and known counts for every affected wallet. Reverse the old effect on edits. Reject negative final balances. Preserve stable submission IDs and replay tombstones. Client wallet deletion is blocked even with zero counters.
- Use safe integer minor units for v2 and matching major-unit projections. Legacy integer major units require explicit currency confirmation before migration. Never infer currency or opening balance, mix currencies in totals or round invalid precision. Use UTC reporting boundaries. See docs/financial-integrity.md, especially Phase 1B and 1D.

## Local verification on Windows

Use the installed command shim under Restricted PowerShell. Keep policy unchanged. Use synthetic inputs and local emulators only. demo-finote is for regression tests, demo-finote-lab is for the development app. Stop one before starting the other. Vitest disables dotenv loading.

```powershell
$env:EXPO_NO_DOTENV='1'
$env:CI='1'
$env:XDG_CONFIG_HOME=Join-Path $env:TEMP 'finote-demo-config'
pnpm.cmd exec vitest run tests/money-migration-planner.test.ts tests/reconcile-wallets.test.ts
pnpm.cmd test:emulator
pnpm.cmd typecheck
pnpm.cmd exec eslint .
pnpm.cmd exec expo install --check
npx.cmd --yes expo-doctor --verbose
git diff --check
git diff --cached --check
git ls-files --others --exclude-standard
```

Review untracked files separately. Never inspect .env.local, expose secrets, use production data, deploy rules/indexes/functions, migrate live data, provision paid services, upgrade Expo, redesign UI or distribute builds under this scope. Keep exports and approvals outside Git. Follow docs/backup-restoration-runbook.md and docs/operational-architecture-adr.md.
