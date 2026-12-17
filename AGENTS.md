# Finote engineering guide

Read [development status](docs/development-status.md) first. Phase 2E functional implementation and [Expo Go acceptance](docs/phase-2e-acceptance.md) are complete (22/22). Production remains NO-GO. Use pnpm.cmd lab for unified synthetic Expo Go testing on a trusted private Wi-Fi LAN. Require the LOCAL LAB banner. Never use a normal authenticated launch against an unknown environment. Phase 2F.0 [physical acceptance](docs/financial-remediation.md) passed 16/16. Read [Phase 2F.0-R](docs/phase-2f0-remediation.md) for final acceptance (12/12 targeted, overlapping H4 7/7). H2 and H4 containment approved locally. Keep client hard deletion disabled and unverified history accessible but excluded from confirmed totals and unsafe writes. Preserve immutable currencyOrigin, owner-scoped creation request IDs and reviewed transaction revisions. Keep historical confirmation restricted to verified synthetic lab records. Require explicit per-record evidence and a verified opening. [Phase 2F.1 navigation](docs/phase-2f1-gesture-navigation.md) passed 16/16 on OnePlus 15R. Follow the [application-wide motion standard](docs/motion-design-system.md) for all future interaction work. Preserve the accepted 28-92 dp band, native Back, the UID boundary and the route exit gate. [Phase 2F.2 feedback](docs/phase-2f2-feedback-system.md) passed 18/18 functional phone checks. Overall motion and dialog/toast animations were Average, sheet gestures Good. The [mandatory motion investigation](docs/phase-2f-roadmap.md) must carry forward toward Excellent. Use useFeedback, InlineNotice and Picker. Keep critical outcomes visible, show success only on acknowledgement, and never include account details or amounts in notices. Preserve the accepted runtime and wait for explicit Phase 2F.3 authorization. Production remains NO-GO. Preserve all worktree changes, including untracked files. No further commits or pushes without approval.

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
