# Finote architecture and financial-integrity audit

## Scope and evidence

This audit follows the client-side path from Firebase Authentication through wallet and transaction writes to dashboard and statistics reads. It covers the app code, TypeScript models, Expo/package configuration, and repository-managed test and Firebase configuration. No Firebase project, production database, or user record was accessed or changed.

The worktree already contained user changes before this audit, including changes to `app.json`, `config/firebase.ts`, `components/transaction-list.tsx`, `package.json`, and `pnpm-lock.yaml`, plus untracked files. They were left untouched. No values from `.env.local` were inspected or included here.

## Data flow

1. `AuthProvider` observes Firebase Auth in [context/auth-context.tsx](../context/auth-context.tsx). It sets an in-memory user from the Firebase Auth record, then asynchronously reads `users/{uid}`. Sign-up separately writes that user document.
2. The transaction modal loads the signed-in user's wallet list through [hooks/use-firestore-data.ts](../hooks/use-firestore-data.ts), collects transaction fields, then calls [services/transaction-service.ts](../services/transaction-service.ts).
3. Before Phase 1, create/edit/delete changed wallet and transaction documents separately. The current [services/financial-operations.ts](../services/financial-operations.ts) validates inputs, uploads any receipt before entering Firestore, and updates the transaction and affected wallets together in `runTransaction`.
4. The Home screen subscribes to transaction documents for recent activity in [app/(tabs)/index.tsx](../app/(tabs)/index.tsx); [components/transaction-list.tsx](../components/transaction-list.tsx) renders them. Statistics query transaction documents through the three fetch functions in [services/transaction-service.ts](../services/transaction-service.ts).
5. In contrast, [components/home-card.tsx](../components/home-card.tsx) subscribes to wallet documents and sums `amount`, `totalIncome`, and `totalExpenses`. The Wallet screen also reads `amount` from wallet documents in [app/(tabs)/wallet.tsx](../app/(tabs)/wallet.tsx). Those figures are denormalized transaction aggregates, not sums of the transaction query.

This split explains how activity and charts can show transactions while the dashboard and wallet totals remain zero or stale: transaction documents and wallet aggregates are independently persisted, and existing records are not reconciled on read. It also means the displayed totals cannot establish whether old wallet opening balances or transaction history are correct.

## Findings

Severity guide: **Critical** means a normal operation can persist contradictory financial state; **High** means unauthorized or incomplete data operations are possible; **Moderate** means correctness, recovery, visibility, or performance can fail without an immediate cross-document financial write.

### Transactions and wallet balances can commit separately — Critical

- **Affected files:** [services/transaction-service.ts](../services/transaction-service.ts), [services/wallet-service.ts](../services/wallet-service.ts), [components/home-card.tsx](../components/home-card.tsx), [app/(tabs)/index.tsx](../app/(tabs)/index.tsx), [app/(tabs)/statistics.tsx](../app/(tabs)/statistics.tsx).
- **Root cause:** Wallet updates use ordinary reads and writes, followed by a separate transaction-document write/delete. The Home card reads wallet totals; activity and charts read transaction documents. There is no shared atomic boundary or reconciliation.
- **Proposed solution:** Make each create/edit/delete financial operation a Firestore `runTransaction` that reads and validates the transaction and all affected wallets, then commits every Firestore change together. Keep the existing transaction collection as the activity/statistics source and wallet totals as a denormalized projection maintained only by that operation. Add a read-only comparison/reconciliation report for existing data; do not silently rewrite old records.
- **Acceptance tests:** In the Firestore Emulator, assert create, edit, cross-wallet edit, and delete either update the transaction and every affected wallet together or change none of them. After each successful mutation, assert wallet balance/income/expense totals agree with the transaction effects. Verify activity and statistics still render the saved transaction. Run a read-only reconciliation against deliberately mismatched fixtures and assert it reports discrepancies without writes.

### Cloudinary failures can leave wallet changes without a transaction — Critical

- **Affected files:** [services/transaction-service.ts](../services/transaction-service.ts), [services/images-service.ts](../services/images-service.ts), [services/wallet-service.ts](../services/wallet-service.ts).
- **Root cause:** Transaction wallet mutations run before Cloudinary upload. A failed upload returns before the transaction document is saved, although the wallet has already changed. A later Firestore write failure has the same split outcome. A successful upload followed by a Firestore failure can also leave an unreferenced Cloudinary object.
- **Proposed solution:** Complete and validate any required upload before starting the Firestore transaction; never perform network uploads inside a transaction callback because Firestore may retry it. Commit the resulting image URL with the financial documents. If the Firestore commit fails after an upload, surface the failure and use a bounded, observable cleanup/reconciliation path for the orphaned image; image cleanup must not alter financial state.
- **Acceptance tests:** Force upload failure and assert no wallet or transaction changes. Force Firestore commit failure after upload and assert wallet and transaction remain unchanged, the error is surfaced, and any orphan cleanup is observable/retryable.

### Concurrent wallet mutations can lose updates — Critical

- **Affected files:** [services/transaction-service.ts](../services/transaction-service.ts), [services/wallet-service.ts](../services/wallet-service.ts).
- **Root cause:** Services fetch a wallet, calculate absolute totals in client memory, and later write those values. Two overlapping operations can read the same old balance and overwrite each other's calculations.
- **Proposed solution:** Use Firestore transactions for the read/validate/derive/write sequence, including both wallets when an edit moves a transaction. Derive new balances from the transaction's current committed values inside the callback, and allow Firestore's conflict retry behavior to resolve contention.
- **Acceptance tests:** Start concurrent income/expense operations against one wallet and concurrent edits involving a shared wallet. Assert the final totals equal the serial result, no update is lost, and insufficient-funds checks remain correct after retries.

### Same-wallet expense edits validate against a stale balance — High

- **Affected files:** [services/transaction-service.ts](../services/transaction-service.ts), [app/(modals)/transaction-modal.tsx](../app/(modals)/transaction-modal.tsx).
- **Root cause:** `revertAndUpdateWallets` reads `newWallet` before reverting the old transaction. For a same-wallet expense edit, it first checks the reverted balance, then also checks the stale pre-revert `newWallet.amount`. Example: a wallet had 100, an 80 expense left 20, and editing that expense to 50 should fit the original 100; the second check incorrectly compares 20 with 50 and rejects it.
- **Proposed solution:** Inside the atomic transaction, validate the new expense against the post-reversal balance for the same wallet. For a different wallet, validate against that wallet's current transaction snapshot. Do not retain two inconsistent checks over different balance states.
- **Acceptance tests:** With opening balance 100 and existing expense 80, editing to 50 succeeds and leaves 50; editing to 120 fails with no changes. Cover expense-to-income, income-to-expense, and moving between wallets, including a concurrent mutation between form load and save.

### Wallet service failures are ignored during transaction edits — High

- **Affected files:** [services/transaction-service.ts](../services/transaction-service.ts), [services/wallet-service.ts](../services/wallet-service.ts).
- **Root cause:** `revertAndUpdateWallets` awaits `createOrUpdateWallet` but does not check its `{ success: false }` return value. The wallet service catches Firestore errors and returns a response rather than throwing, so the transaction service may report success and save the transaction after a failed wallet update.
- **Proposed solution:** Remove nested non-atomic wallet-service calls from financial mutation logic. Let one transaction service operation own validation, wallet updates, transaction persistence, and error propagation. Treat any failed operation as failure; do not return a success-shaped response.
- **Acceptance tests:** Inject a wallet read/write failure during edit and assert the caller receives a failure and neither transaction nor wallet state changes. Verify UI remains open and displays an actionable error.

### Transaction deletion trusts a caller-supplied wallet ID — High

- **Affected files:** [services/transaction-service.ts](../services/transaction-service.ts), [app/(modals)/transaction-modal.tsx](../app/(modals)/transaction-modal.tsx).
- **Root cause:** `deleteTransaction` accepts `walletId` separately from the transaction document and uses that argument to update a wallet without confirming it matches the transaction's stored wallet or belongs to the authenticated user. The insufficient-balance condition is also attached to income deletion, the case that reduces wallet balance, but has no ownership or relationship guard.
- **Proposed solution:** Accept the authenticated UID and transaction ID as the operation inputs. Read the transaction in the transaction callback, derive the wallet ID from that document, check transaction and wallet ownership, and apply the correct balance constraint before deleting either document.
- **Acceptance tests:** Attempt deletion with a mismatched wallet ID, a non-owner UID, a missing wallet, and a missing transaction. Each must fail without modifying any document. Verify deleting income cannot make the wallet negative and deleting expense correctly restores the balance.

### Wallet deletion can report success before cleanup, and large cleanup batches can fail — High

- **Affected files:** [services/wallet-service.ts](../services/wallet-service.ts), [app/(modals)/wallet-modal.tsx](../app/(modals)/wallet-modal.tsx).
- **Root cause:** `deleteWallet` deletes the wallet, starts `deleteTransactionByWalletId` without awaiting its result, and reports success. The cleanup batches every matching transaction into one Firestore batch; a batch above Firestore's write limit fails after the wallet is already gone. The query does not constrain results by owner.
- **Proposed solution:** Make deletion ownership-checked and use a durable, resumable deletion workflow for related transactions (or explicitly disallow deletion while transactions remain). Do not remove the wallet or report completion until the chosen workflow has completed; process bounded chunks and report partial failure. Preserve confirmation and clearly describe the outcome.
- **Acceptance tests:** Verify delete completion waits for transaction cleanup, cleanup failure remains visible and resumable, a wallet with more transactions than one Firestore batch can be safely handled, and another user's transactions are never selected. Verify the UI only reports success after completion.

### Runtime transaction validation is too permissive — High

- **Affected files:** [services/transaction-service.ts](../services/transaction-service.ts), [app/(modals)/transaction-modal.tsx](../app/(modals)/transaction-modal.tsx), [types.ts](../types.ts).
- **Root cause:** Service validation is limited to truthy `amount`, `walletId`, and `type`; it does not enforce finite numeric amounts, known transaction types, valid dates, required owner identity, category constraints, or supported amount precision. TypeScript types do not validate Firestore data at runtime. The modal strips all non-digits from amount input, preventing fractional amounts while not defining a consistent monetary unit.
- **Proposed solution:** Define shared runtime schemas for transaction/wallet input and Firestore records (Zod is already in dependencies). Validate at the service boundary and revalidate documents read from Firestore before deriving balances. Agree and document the monetary precision/unit before changing storage; reject unsupported values rather than coercing them.
- **Acceptance tests:** Reject `NaN`, infinity, zero/negative values, unknown type, malformed date, invalid wallet/owner, invalid category, and excess precision with no writes. Verify all existing supported values still round-trip and amounts display and aggregate according to the agreed precision.

### Mutation services lack ownership enforcement; repository rules are absent — High

- **Affected files:** [services/transaction-service.ts](../services/transaction-service.ts), [services/wallet-service.ts](../services/wallet-service.ts), [services/user-service.ts](../services/user-service.ts), [config/firebase.ts](../config/firebase.ts).
- **Root cause:** Services accept document IDs and owner IDs from client inputs but do not verify `auth.currentUser` ownership of existing records. Wallet create/update uses merge writes with caller-provided fields, and transaction create/update can write caller-provided `uid`. No repository-managed `firestore.rules`, `firestore.indexes.json`, or `firebase.json` was found. This audit cannot determine the rules currently deployed in a remote Firebase project.
- **Proposed solution:** Enforce owner identity in service inputs and every financial transaction; treat Firestore Security Rules as the authoritative boundary for user-owned documents. Add version-controlled rules and index declarations, emulator-based rules tests, and an explicit deployment review. Never rely on client checks alone.
- **Acceptance tests:** Firestore Emulator rules tests prove unauthenticated access and cross-user reads/writes/deletes are denied while a user can access only owned documents. Service tests prove mismatched UID/owner/document relationships are rejected. Deploy-preflight confirms required indexes exist and the tested rules match the deployment artifact.

### Firestore subscriptions can use stale constraints or retain previous-user data — Moderate

- **Affected files:** [hooks/use-firestore-data.ts](../hooks/use-firestore-data.ts), [app/(tabs)/wallet.tsx](../app/(tabs)/wallet.tsx), [components/home-card.tsx](../components/home-card.tsx), [app/(tabs)/index.tsx](../app/(tabs)/index.tsx), [app/(modals)/search-modal.tsx](../app/(modals)/search-modal.tsx).
- **Root cause:** The hook effect depends only on `enabled`, not the query or its constraints. The Wallet screen enables a query even while `user?.uid` can be undefined. When disabled, the hook sets loading false but does not clear old data. Dashboard/search callers receive subscription errors but do not surface them.
- **Proposed solution:** Make the authenticated UID an explicit hook input or memoize stable query constraints and subscribe/unsubscribe when collection, constraints, or enabled state changes. Do not create a user-scoped query before a UID exists. Clear data on identity change/disable, expose typed errors, and render an error state where the hook is used.
- **Acceptance tests:** Change auth UID while the component remains mounted and assert the listener switches and old data is cleared before the new snapshot. Test initial signed-out state, sign-out, permission-denied and network errors; no query should contain an undefined UID or leak prior-user data.

### Weekly and monthly statistics use different calendar semantics — Moderate

- **Affected files:** [services/transaction-service.ts](../services/transaction-service.ts), [utils/common.ts](../utils/common.ts).
- **Root cause:** Weekly buckets compare `toISOString()` UTC dates, while monthly grouping uses local month/year. `getLast7Days`/`getLast12Months` build bucket keys using UTC ISO strings, and monthly dates near the end of a month can overflow when `setMonth` is applied to today's day-of-month. This can put transactions near local midnight into a different weekly bucket and can create incorrect month labels/ranges.
- **Proposed solution:** Define the reporting timezone/calendar policy once and use it in query boundaries, bucket generation, and transaction grouping. Generate month buckets from a normalized first-of-month date, not from an arbitrary current day. Preserve consistent inclusivity for the selected reporting period.
- **Acceptance tests:** With fixed dates, verify daily grouping around UTC/local midnight and daylight-saving transitions, and monthly grouping on the 28th–31st, year boundaries, and leap years. The same transaction must be assigned consistently under the documented timezone policy.

### Missing user documents are not recovered — Moderate

- **Affected files:** [context/auth-context.tsx](../context/auth-context.tsx), [services/user-service.ts](../services/user-service.ts), [app/(auth)/sign-up.tsx](../app/(auth)/sign-up.tsx).
- **Root cause:** `updateUserData` only reads an existing profile and logs when it is absent. Sign-up creates Auth first and then writes the Firestore profile; a failed write can leave a valid Auth account without the expected profile. Profile updates use `updateDoc`, which also fails if the profile is missing.
- **Proposed solution:** On authenticated profile load, idempotently merge a minimal profile from Firebase Auth defaults when the document is missing. Preserve existing profile fields, surface recovery failures, and make sign-up/profile update retryable without changing wallet or transaction records.
- **Acceptance tests:** Sign in with an Auth user whose profile document is missing and verify a minimal owned document is recovered once, existing profile fields remain unchanged, and a transient write failure is surfaced and retryable.

### Client configuration and image uploads need production controls — Moderate

- **Affected files:** [config/currency-exchange-api.ts](../config/currency-exchange-api.ts), [services/currency-service.ts](../services/currency-service.ts), [services/images-service.ts](../services/images-service.ts), [config/firebase.ts](../config/firebase.ts).
- **Root cause:** Values designated `EXPO_PUBLIC` are part of a client application and must be treated as public, not as secret storage. The currency request places its configured key in a URL, and image uploads use a client-visible upload preset. This audit did not read or reproduce any environment values.
- **Proposed solution:** Move any privileged currency credential behind a trusted backend or use a keyless/public provider endpoint; restrict provider keys by platform, API, and quota where supported. Apply upload format/size controls and provider-side quotas. Keep Firebase client identifiers public by design but restrict their use and rely on Auth and Security Rules for access control.
- **Acceptance tests:** Inspect a release bundle/configuration using dummy credentials and confirm no privileged secret is shipped or logged. Verify provider restrictions reject unauthorized use, upload size/type limits work, and Firebase rules still enforce ownership with client identifiers visible.

### Tests, rules, and query-index coverage are missing from the repository — High

- **Affected files:** `package.json`, [config/firebase.ts](../config/firebase.ts), and repository root (no checked-in test files, Firestore rules, index manifest, or Firebase CLI config found).
- **Root cause:** `package.json` defines no test or typecheck script/test framework. No tracked `*.test.*`/`*.spec.*` test files or repository-managed Firestore rules/index configuration were found. Existing query shapes combine owner filters with ordering/range constraints and need deployment index coverage.
- **Proposed solution:** Add focused service tests and Firebase Emulator rules/index tests before production financial changes. Check in the rules/index configuration and scripts needed to reproduce those checks. Avoid adding a large test framework unless the selected tests require it.
- **Acceptance tests:** A clean checkout can run the documented typecheck, lint, focused financial-service tests, and emulator security/index tests; CI blocks release on failures. The query set used by dashboard, search, and statistics has no missing-index errors in the emulator/deployment preflight.

### Unbounded transaction reads can become a performance bottleneck — Moderate

- **Affected files:** [app/(modals)/search-modal.tsx](../app/(modals)/search-modal.tsx), [services/transaction-service.ts](../services/transaction-service.ts), [hooks/use-firestore-data.ts](../hooks/use-firestore-data.ts).
- **Root cause:** Search subscribes to every transaction for the user, and yearly statistics fetches the complete transaction history. The current scale may be small, but read and memory cost grows with account history.
- **Proposed solution:** Keep current behavior at the initial scale but measure representative users' query sizes and latency. Add pagination or bounded server-side filtering for search/history before an evidenced threshold makes the unbounded subscription costly.
- **Acceptance tests:** With a large synthetic history, measure subscription payload and statistics load time; verify any pagination preserves ordering, deduplicates items, and does not omit records at page boundaries.

## Repository checks

- `pnpm typecheck` — **passed**.
- `pnpm exec expo install --check` — **passed**; Expo reported dependencies up to date for the configured SDK.
- `pnpm lint` — **passed with 4 warnings and 0 errors**. Warnings remain in `exchange-rate-modal.tsx`, `update-profile-modal.tsx`, `more.tsx`, and `statistics.tsx`.
- `pnpm test` — **passed: 18 tests across 2 files**, using the Firestore Emulator with project ID `demo-finote`; production Firebase was not contacted.

These checks ran against the current worktree, which includes pre-existing user edits. Expo SDK and unrelated runtime dependencies were not upgraded.

## Phase 1 findings and implementation status

### Zero dashboard totals

The zero/stale balance symptom is caused by the split persisted read models, not a confirmed dashboard field-mapping error. [components/home-card.tsx](../components/home-card.tsx) sums the wallet fields `amount`, `totalIncome`, and `totalExpenses`; recent activity and statistics read transaction documents. The wallet fields are stored aggregates, not values recalculated from those transaction queries. Therefore, a historical transaction with a missing or stale wallet update appears in activity/statistics while the dashboard remains zero or stale. Phase 1 makes new transaction mutations atomic; it deliberately does not reconcile old records.

### Implemented protections

- Atomic create/edit/delete, ownership checks, missing-document handling, validation, same-wallet post-reversal balance checks, cross-wallet edits, duplicate create IDs, and bounded retry for rule-level permission denials during concurrent commits are implemented in [services/financial-operations.ts](../services/financial-operations.ts).
- Wallet metadata writes preserve financial aggregates. Wallet deletion is rejected for wallets with transactions and is disabled for empty wallets until a trusted deletion workflow exists; see [services/wallet-operations.ts](../services/wallet-operations.ts).
- Receipt uploads occur before Firestore transactions. A failed upload makes no financial write; a failed commit after upload reports a possible orphan. No Cloudinary deletion credentials or automated cleanup worker are configured.
- The Firestore ownership/aggregate rules, indexes, emulator config, and tests are repository-managed in [firestore.rules](../firestore.rules), [firestore.indexes.json](../firestore.indexes.json), [firebase.json](../firebase.json), and [tests/](../tests). These manifests are not deployed.
- [scripts/reconcile-wallets.mjs](../scripts/reconcile-wallets.mjs) accepts a local JSON export and is read-only. It can compare aggregate income/expenses with transaction totals; it checks balance differences only when an explicit integer `openingBalance` is supplied. It cannot infer opening balances or connect to Firebase.

### Remaining risks and follow-up

- Historical wallet aggregates may still be inconsistent; review a verified export and opening balances before any separately approved repair.
- Client Firestore rules do not constrain privileged Admin SDK writes or other trusted backends. Production deployment of the rules/indexes requires separate review and explicit approval.
- Whole major-unit numbers remain the stored format. Fractional major-unit transaction inputs are rejected; changing to integer minor-unit storage requires a separately approved, tested data migration.
- Weekly statistics still use UTC-based grouping while monthly ranges use local calendar dates; a consistent reporting timezone policy and boundary tests remain follow-up work.
- Missing profile-document recovery, automated orphan-image cleanup, safe wallet deletion, CI integration, and production monitoring remain incomplete.

## Phase 1B closure update

The following implementation supersedes any Phase 1 status above where they conflict:

- Version 2 money records store integer minor-unit fields (`amountMinorUnits`, wallet total minor-unit fields) as canonical and retain major-unit projections for compatible reads. Legacy records without `moneyVersion: 2` are interpreted as whole USD major units, matching the prior dollar presentation. No production record has been migrated. New wallets can explicitly choose USD, INR, and the supported two-decimal currency list; an existing wallet's currency is immutable through the client. Decimal input accepts at most two places and is converted to safe integer minor units without floating-point financial arithmetic.
- A migration must first export and back up data, run the deterministic read-only reconciler on the export, obtain explicit user approval for every repair and opening balance, then deploy reviewed rules/indexes before a controlled dual-read/v2-write application rollout. Preserve old major-unit projections. Rollback means restoring the prior app build that understands v2 projections or shipping a corrected v2-aware build; do not remove v2 fields or deploy legacy-write rules as an emergency rollback. Any historical migration needs a separately approved reversible script and before/after evidence.
- Wallets created with `transactionCount: 0` can be deleted only when that rules-maintained count remains zero, in a Firestore transaction. A concurrent transaction creation conflicts on the wallet and cannot race through deletion. Legacy wallets without a trustworthy counter remain undeletable. Any wallet with history is blocked.
- Weekly, monthly, and yearly transaction ranges/buckets now use UTC calendar semantics. Date-picker selections are converted from local calendar selection to UTC midnight; displayed transaction dates use UTC.
- Authenticated profile loading uses create-if-missing recovery and request-generation guards. Existing documents are preserved; sign-out and account switching do not allow stale profile results to replace the active identity.
- Currency formatting is centralized, uses `en-IN` for INR, preserves the USD default/legacy interpretation, formats aggregate totals separately per currency, and uses compact currency notation for chart axes. Statistics reject mixed-currency totals.
- Cloudinary uploads validate local image type/size, constrain folders, validate the public cloud name and returned HTTPS Cloudinary URL, and no longer log payloads/responses. Unsigned preset restrictions and quotas must be configured at Cloudinary; orphan cleanup still requires an operational process.
- The reconciler is local-export-only, read-only, deterministic, and reports malformed dates/amounts, missing wallets, duplicate IDs, owner/currency inconsistencies, invalid openings, aggregate/count differences, and optional balance differences. It performs no Firebase access.

### Phase 1B remaining deployment gates

Emulator rules are a client-side boundary only; privileged Admin SDK access can bypass them. Review whether financial writes should move to a trusted backend before broader distribution. Rules and indexes remain undeployed. Production migration, reconciliation writes, asset deletion, provider preset configuration, monitoring, and release rollout all require explicit operational approval. Legacy wallets without counters require an approved migration or remain non-deletable.

## Phase 1C security verification update

The independent review found a medium-severity integrity gap: paired direct writes could relabel both a wallet and its transaction to another currency without converting amounts. The local rules now make wallet currency immutable during aggregate writes, transaction currency immutable during financial edits, and restrict both to the supported currency allow-list. The emulator regression test attempts the paired batch and verifies denial with unchanged records. The review's noted gaps for concurrent wallet delete/create, stale permission-denied retry, and duplicate service submission are covered by targeted tests. These local fixes do not change the deployment status of rules/indexes.

The automatic USD fallback for version 1 records remains an unapproved historical assumption. It is not evidence that every legacy record was denominated in USD. Confirm the currency mapping with the data owner or implement a reviewed unknown-currency state before release; do not infer or migrate those records without approval.

### Follow-up: deleted transaction ID replay

A follow-up review found that reusing a create submission ID after its transaction had been deleted could recreate the transaction and apply its wallet effect again. The local fix adds an owner-scoped `financialOperationTombstones/{transactionId}` record in the same Firestore transaction as deletion. Rules permit tombstone creation only with the matching owned transaction deletion and wallet aggregate mutation; tombstones cannot be updated/deleted or listed, and transaction creation is denied while one exists. The service checks the tombstone before image upload and again inside the financial transaction. Emulator coverage verifies service replay after deletion is rejected without wallet changes, a concurrent same-ID replay/delete leaves consistent state, cross-user reads and owner deletes are denied, tombstone update/list and forged creation are denied, and direct transaction replay is denied. The independent follow-up review found no remaining vulnerability in this fix. Tombstones retain only the owner UID and transaction ID indefinitely; retention policy and account-erasure requirements need operational review before release.

## Phase 1D operational findings

- `scripts/reconcile-wallets.mjs` previously treated a missing currency code as USD. The local reconciler now reports missing currency as unknown and enumerates unversioned wallets/transactions requiring owner confirmation. `utils/money.ts` still has a legacy USD runtime fallback for compatibility; that assumption is not verified and remains a release blocker for accounts containing unconfirmed history.
- The new offline planner requires a byte-identical backup, reports SHA-256 and record counts, requires a UID-matched owner currency approval, compares reconciliation, and writes only a new local candidate. It cannot reach Firebase and does not apply repairs. See [development status](./development-status.md) for verification results.
- The current currency provider key is `EXPO_PUBLIC_*` and therefore client-visible; its value and provider restrictions were not inspected. Never use a privileged key in the application. Cloudinary continues to return public URLs under an unsigned client preset; real-user receipt uploads remain blocked until private delivery, server-side size/rate limits, ownership, and orphan cleanup are resolved.
- The architectural comparison, retention/tombstone trade-off, environment separation, monitoring boundary, and ten-user Android pilot gates are recorded in [operational-architecture-adr.md](./operational-architecture-adr.md) and [production-roadmap.md](./production-roadmap.md). No backend, paid service, secret, production data, or deployment was changed.
