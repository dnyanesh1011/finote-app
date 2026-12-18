# Finote financial-integrity design

## Phase 2 closed locally | Production NO-GO

Phase 2F.5 passed 317/317 automated tests and 58/58 user-reported Expo Go checks on OnePlus 15R, 29/29 per runtime. See [Phase 2 completion and gated handoff](phase-2-completion.md). Phase 3 requires explicit authorization. Earlier status and approval statements below are historical. Replay preflight requires server reads. Wallet rename requires server preflight and an online transaction with session validation.

H2 and H4 are approved local containments. Disable client hard deletion until trusted complete inventory and serialization are available. Preserve unverified history for review, exclude it from confirmed totals and block unsafe writes until trusted reconciliation. Never infer currency.

See [local acceptance and containment decisions](phase-2f0-remediation.md). Production remains NO-GO.

## Current local contract

[Phase 2F.0-R remediation](phase-2f0-remediation.md) supersedes the historical write and approval behavior below. Local financial writes require explicit supported currency, confirmed v2 source documents and exact forward projections. Ordinary writes cannot promote legacy money. Require currencyOrigin and an expected transaction revision. Preserve revision-bound deletion tombstones and exact BigInt intermediates. Client wallet deletion is prohibited. New wallets start at zero with owner-scoped stable request IDs. Historical v2 alone supplies no currency evidence. Historical review is synthetic only. Production remains NO-GO.

## Objective and constraints

Keep the existing user-facing capabilities—multiple wallets, income/expense transactions, editing, deletion, receipt uploads, recent activity, and weekly/monthly/yearly statistics—while ensuring that transaction records and wallet totals cannot disagree because of a partial Firestore write or overlapping updates.

This document records the design and Phase 1 implementation. No production financial record was read, repaired, migrated, or deleted. Historical discrepancies must be reported for review; a transaction list alone cannot reveal an account's original opening balance.

## Phase 1 implementation decisions

- New transaction create/edit/delete operations use Firestore `runTransaction` and update transaction documents plus all affected wallet aggregates atomically. A bounded retry reruns a commit rejected as `permission-denied`, since concurrent stale commits can be denied by the cross-document rules before Firestore reports a retryable conflict; persistent denials still fail visibly.
- Monetary values remain stored as integer **major currency units**, preserving the existing schema. Integer minor units are used only for in-memory arithmetic. Fractional major-unit amounts and values outside the safe integer range are rejected. There is no silent format migration.
- Authentication UID is supplied by the authenticated service wrapper, document ownership is checked in service code, and repository Firestore rules constrain client reads and writes. These checks do not constrain privileged Admin SDK access.
- Receipt uploads happen before the Firestore transaction. A successful upload followed by a failed financial commit may leave an orphaned Cloudinary asset; the client reports this but cannot delete it automatically.
- Wallet deletion is disabled in this release, including for empty wallets. Wallets with transaction history are explicitly rejected; a query-then-delete client workflow is not considered safe against concurrent writes.
- Reporting timezone consistency and automatic missing-profile recovery are not included in this implementation and remain open work.

## Canonical state and invariant

- A transaction document is the record of an individual financial event.
- A wallet document contains the current balance and denormalized income/expense totals used by the dashboard and wallet list. These historical aggregates are not recalculated on read and may remain inconsistent until a separately approved reconciliation.
- A successful financial mutation updates the transaction document and every affected wallet in one Firestore transaction.
- A failed validation, ownership check, read, or Firestore commit changes none of those documents and returns an explicit failure.
- A wallet total is updated only by the financial mutation service (or a separately authorized reconciliation workflow), never by a generic wallet profile edit.
- The signed-in UID is the authority for access. A UID received from a form or route parameter is not proof of ownership.

The balance calculation should be specified centrally:

| Operation | Wallet balance delta | Income total delta | Expense total delta |
|---|---:|---:|---:|
| Create income `A` | `+A` | `+A` | `0` |
| Create expense `A` | `-A` | `0` | `+A` |
| Delete income `A` | `-A` | `-A` | `0` |
| Delete expense `A` | `+A` | `0` | `-A` |
| Edit | reverse old effect, then apply new effect | same rule | same rule |

Use the post-reversal balance to validate an expense edit in the same wallet; for a different destination wallet, validate its current balance. The current schema stores whole major-unit numbers; the service uses integer minor units internally to avoid floating-point drift and rejects fractional major-unit amounts instead of silently rounding. Any move to persisted minor units requires an explicit migration plan and approval.

## Mutation boundary

Implement a narrow transaction service operation per user action: create, edit, and delete. Each operation should:

1. Validate inputs with runtime schemas before writes.
2. Capture the authenticated UID at the service boundary and create Firestore references from trusted IDs. Create operation IDs outside the transaction callback so a Firestore retry does not allocate another document.
3. For image changes, complete Cloudinary upload first. Pass only a successful URL (or preserved prior URL) into the Firestore operation. Do not place network calls inside the Firestore callback.
4. Inside `runTransaction`, read the existing transaction for edits/deletes, verify that it exists and is owned by the authenticated user, read all involved wallet documents, verify their owners and existence, and validate balances using current snapshots.
5. Derive wallet totals from the old transaction effect and new transaction effect. Queue transaction and wallet writes only after all reads and validations complete.
6. Return success only after Firestore commits. On any failure, return a failure with a safe user-facing message and diagnostic logging that excludes credentials and financial payloads.

Keep image-upload failure separate from the Firestore commit. If upload succeeds but commit fails, report the financial failure and provide an observable cleanup/reconciliation path for the unused Cloudinary object. Retrying cleanup must never affect wallets or transactions.

## Ownership and input validation

- Use strict discriminated values for transaction type and known category identifiers.
- Check finite amount, supported precision, required wallet ID, valid date, authenticated UID, and sensible text/attachment bounds at the service boundary.
- Validate Firestore data read by services as untrusted runtime data; a TypeScript cast is not validation.
- Derive the wallet ID for edit/delete from the stored transaction, not from route parameters.
- Check `uid` on both transaction and wallet documents before applying a mutation.
- Add Firestore Security Rules as the authoritative defense for reads and writes; client-side checks are not a security boundary.
- Separate wallet metadata editing (name/image) from financial balance writes so profile updates cannot accidentally overwrite totals or owner identity.

## Wallet deletion

Deleting one wallet and an arbitrary number of transaction documents cannot be guaranteed as one client-side Firestore batch because batches have a write limit. Do not delete the wallet first and fire off unawaited cleanup. Current release behavior disables wallet deletion, including empty wallets, until a trusted workflow is implemented.

Recommended workflow: start an owner-checked, durable deletion state; remove related transactions in bounded, resumable chunks; remove the wallet only when cleanup completes; and report success only then. The current implementation rejects wallets with transaction history and does not permit client deletion of empty wallets. Keep confirmation and failures explicit when a trusted workflow is added.

## Read models and date policy

- Continue to use transaction subscriptions for recent activity and transaction queries for charts.
- Continue to use wallet documents for dashboard totals only after every transaction mutation updates those totals atomically.
- A read-only local-export diagnostic exists at `scripts/reconcile-wallets.mjs`. It compares income/expense aggregates and, only when an opening balance is provided, wallet balance. It cannot infer opening balances, connect to Firebase, or modify records. Do not make the report auto-correct records.
- Select one reporting timezone/calendar policy and use it consistently for range boundaries, day/month bucket keys, and displayed labels. Generate month ranges from normalized calendar-month starts.
- Keep error and loading states visible on dashboards and statistics. Clear user-scoped subscription data on sign-out or identity change, and do not query while the UID is unavailable.
- Retain current unbounded history behavior initially, but set a measured trigger for pagination in search and yearly statistics.

## Existing-record safeguards

Existing data may have missing wallet documents, partial transactions, inconsistent owner fields, or wallet totals that do not match the transaction history. A safe rollout must:

1. Back up/export the relevant data through an approved operational process.
2. Produce a read-only report of anomalies, including wallet ID, transaction references, and the calculated difference without exposing values in application logs.
3. Establish opening balances and intended ownership with the account owner; do not infer them from incomplete transaction history.
4. Obtain explicit approval for any repair strategy and test that strategy against a copy/emulator fixture.
5. Apply approved changes through a separately reviewed, idempotent migration with before/after counts and rollback evidence.

No automatic reconciliation or destructive database operation is authorized. The local reconciliation script is dry-run/report-only; any production export, repair plan, or application of changes requires separate approval.

## Required verification matrix

| Area | Required cases |
|---|---|
| Atomicity | Create, edit, move-wallet, and delete; injected failure at each read/write/commit boundary leaves all financial documents unchanged. |
| Concurrency | Simultaneous income, expense, edit, and delete against one or two wallets; final totals equal a valid serialized execution. |
| Balance validation | Expense with exact available funds; insufficient funds; same-wallet expense edit using the reversed balance; income/expense type changes. |
| Ownership | Unauthenticated request, non-owner transaction, non-owner wallet, mismatched route wallet, missing documents, and malformed owner fields. |
| Uploads | Upload failure before Firestore leaves data unchanged; Firestore failure after upload leaves financial state unchanged and surfaces cleanup work. |
| Runtime validation | Invalid type/date/amount/category/wallet/UID and amount precision are rejected before writes. |
| Dates | Local/UTC boundaries, daylight-saving changes, month-end, year boundary, and leap-year grouping use the selected policy. |
| Deletion workflow | Multi-batch history, retry after partial cleanup, duplicate request, interruption, ownership, and truthful completion status. |
| Read model | Successful mutations update Home totals and wallet list; activity and chart data show the same committed transaction; permission errors are visible. |
| Recovery | Missing user profile recovery is idempotent and does not alter financial records. |

## Phase 1B closure: money, dates, deletion, and recovery

The Phase 1 decisions above describe the initial implementation. The current Phase 1B implementation supersedes them as follows:

### Versioned money representation

- `moneyVersion: 2` marks records whose canonical amount fields are integer minor units. Transactions use `amountMinorUnits`; wallets use `amountMinorUnits`, `totalIncomeMinorUnits`, and `totalExpensesMinorUnits`. They must be safe integers, and the existing major-unit fields are retained as synchronized compatibility projections.
- **Current code behavior (not an approved historical mapping):** legacy records without version 2 fields are read as whole USD major units because the prior UI presented `$`. This is an assumption, not data evidence. Do not use it to classify, migrate, or reconcile historical records until the data owner explicitly approves the mapping. New wallets default to USD but may select INR or another explicitly supported two-decimal currency. Existing wallet currency is not editable. Financial operations reject non-finite, non-positive, over-precision, unsupported-currency, and unsafe-range inputs.
- Accepted decimal text is parsed to integer cents before calculations. Arithmetic, balance validation, aggregates, and reconciliation use integer minor units; conversion to major units is only for compatible storage/display.

### Migration and rollback (not executed)

1. Obtain explicit approval, create and verify a restorable export/backup, and run `node scripts/reconcile-wallets.mjs <local-export.json>` against a local copy. Resolve invalid owners, duplicate/missing records, opening balances, and reported aggregate differences with the data owner; do not infer missing opening balances.
2. Test an idempotent migration against a production-like copy. For each v1 whole-major value, calculate the exact integer minor-unit representation and confirm it is safe; preserve all existing major-unit fields and add version 2 fields in the same migration operation. Reject/report fractional legacy values, overflow, ambiguous currency, and malformed records for manual review.
3. Review and approve the tested rules/index manifests and release order. Deploy rules/indexes only with explicit approval; release a v2-aware client that dual-reads legacy/v2 and writes v2 plus compatibility projections. Monitor counts and reconciliation output.
4. Rollback by reverting to a v2-aware client release or shipping a corrected v2-aware client. Do not remove v2 fields or enable legacy financial writes as a rollback shortcut. A data rollback requires restoring the verified backup through a separately approved procedure and must include writes made since the backup.
5. No production export, migration, reconciliation write, rule/index deployment, or rollback has been carried out for this phase.

### Reporting, wallet deletion, and presentation

- Reporting is UTC: date query boundaries, bucket keys and yearly/monthly/weekly labels use UTC calendar units. A picker selection is interpreted as the selected local calendar date and persisted as UTC midnight; the transaction label renders that UTC date. Tests cover local-offset/year boundaries, UTC midnight, month-end, and leap day.
- New tracked wallets maintain `transactionCount` atomically with transaction mutations. A wallet is deletable only in a Firestore transaction if it belongs to the caller and the count is exactly zero. Rules require that count and financial mutations update it, so concurrent transaction creation conflicts on the wallet. Legacy wallets without a trustworthy count and wallets with history remain undeletable. No related transaction is deleted during wallet removal.
- `Intl.NumberFormat` is centralized; INR uses `en-IN`. Totals of unlike currencies are shown separately, and a statistics chart refuses to combine multiple currencies. Chart axes use compact notation. Legacy currency is treated as USD, not converted.
- Missing authenticated profiles are recovered with a transaction that creates only if absent. Existing profile documents and fields are preserved. Authentication-generation guards prevent a slow prior account request from publishing into the current session.

### Cloudinary operational boundary

The app validates supported local image types, an optional 10 MB limit, folder names, configured public cloud-name shape, and returned Cloudinary HTTPS URLs. API secrets are not bundled; upload uses a client-visible unsigned preset. Configure that preset server-side with strict allowed formats, size limits, folder restrictions and quotas. A successful upload followed by a failed Firestore commit can orphan an asset; no production image is deleted and no automated cleanup service exists. Cleanup must be an auditable, server-side operational workflow.

### Current verification scope and known limitations

Firestore Emulator rules validate client writes but cannot restrict Admin SDK writes. Consider moving financial mutations to an authenticated trusted backend before expanding distribution. Legacy whole-dollar history may already contain inaccuracies and cannot be fixed without approved opening balances and reconciliation. Emulator tests and local exports do not certify production configuration; rules/index deployment, backup/restore rehearsal, release-build checks, monitoring, Cloudinary preset review, and explicit migration approval remain release prerequisites.

### Phase 1C independent-review correction

The independent review found that a client could relabel an existing transaction and wallet together in one batch because the rules only required matching currency codes. Repository rules now require the wallet currency to remain unchanged during financial updates, the transaction currency to remain unchanged during financial updates, and both wallet/transaction records to use the repository-supported currency allow-list. A paired-update adversarial emulator test verifies the batch is denied and neither record changes.

The same review identified test gaps for wallet delete/create races, stale `permission-denied` retry, and resubmitting a completed submission ID. Tests now exercise concurrent delete/create and assert either the transaction wins with its wallet/count preserved or deletion wins and creation fails; a controlled stale-snapshot test verifies exactly one retry after financial state changes and no retry for unchanged permission denials; and the service is retried with the same submission ID to verify no duplicate aggregate change. These tests are regression evidence only, not production deployment approval.

### Follow-up: durable deletion idempotency

A follow-up security review found that resubmitting a create request with the same ID after deletion could recreate a deleted transaction. Each successful deletion now atomically writes a minimal, permanent `financialOperationTombstones/{transactionId}` document containing only the owner UID. The transaction delete rule requires that tombstone and the corresponding wallet mutation in the same atomic commit. Tombstone creation is allowed only when the matching owned transaction is deleted and its wallet financial fields change; updates, deletes, and listing are denied. Transaction creates are denied whenever a tombstone exists. The service checks the tombstone before uploading a receipt and rechecks it inside `runTransaction`, so a race cannot bypass the rules. Emulator tests cover same-ID service replay after deletion, a concurrent same-ID replay/delete, unchanged wallet totals, forged tombstone creation, cross-user reads, tombstone read/update/list/delete constraints, and direct transaction replay. The independent follow-up review found no remaining vulnerability in this fix.

The permanent tombstone is necessary to prevent identifier reuse after deletion; it retains a UID and random transaction ID, not transaction details. Its indefinite retention and interaction with any future account-erasure policy require explicit operational review. This fix changes repository rules only; rules have not been deployed.

## Phase 1D: historical currency confirmation and offline migration

The read-only reconciler no longer supplies an implicit USD code for records without a stored `currencyCode`. It reports a null currency and enumerates unversioned wallets and transactions requiring owner confirmation. Integer minor-unit comparison may still reveal aggregate differences, but the report does not claim a currency until confirmed.

Phase 1D retained a USD compatibility fallback. Phase 2F.0 removed the implicit assignment from mutations. Existing currency labels created under the old policy require independent confirmation.

The offline planner at `scripts/plan-money-migration.mjs`:

- requires JSON `wallets`/`transactions` input and an exact byte-identical backup file;
- records source/backup SHA-256 and wallet/transaction counts;
- lists each legacy wallet/transaction needing owner confirmation, validates the wallet owner UID and supported two-decimal currency from a separate approval manifest, and rejects unsupported versions, malformed data, duplicate IDs, ownership errors, and reconciliation mismatches;
- creates v2 integer minor-unit values while preserving all major-unit compatibility projections; it never adjusts balances or totals;
- emits deterministic dry-run reports and only writes a new local candidate when every check passes. It has no Firebase connection, does not read app environment variables, and refuses to overwrite files.

Synthetic fixtures test missing approvals, explicit currency overrides, invalid owners/codes, checksum/count mismatches, pre/post reconciliation, deterministic output, idempotent v2 reruns, and backup restoration in memory. See [development status](./development-status.md) for verification results. See [backup-restoration-runbook.md](./backup-restoration-runbook.md). The planner does not perform Firebase restoration or production migration.
