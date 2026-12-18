# Finote production roadmap

## Phase 3A accepted locally | Production NO-GO

The [architecture decision](phase-3a-architecture-adr.md) approves selective trusted operations provisionally. All [14 gates](production-readiness-matrix.md) and [13 findings](phase-3a-independent-assurance.md) remain open. Historical milestones below retain their original evidence. No implementation is authorized.

### Approved provisional Phase 3B sequence

| Milestone | Required outcome | Dependency and evidence before progression |
| --- | --- | --- |
| 3B.1 Trusted pilot admission and suspension | Decide trusted membership authority and enforce owner plus active membership for all data paths | A01. Follow the [handoff](phase-3b1-admission-handoff.md). Prove direct SDK denial, revocation and compatibility |
| 3B.2 Financial schema hardening | Strict created timestamp, metadata types and bounds, immutable identity and financial fields. Coordinate profile contract with 3C | A03-A04. Inventory existing shapes before requiring fields. Test legacy compatibility and ordered query completeness under 3B.1 |
| 3B.3 Durable financial operation recovery | Bind opaque operation identity to owner and intent, preserve retries across process death and reconcile uncertain acknowledgements | A05. Use 3B.2 schema and agree custody with 3C. Test account replacement, repeat submission and legitimate second purchase |
| 3B.4 Consistent financial exports | Verify a consistent snapshot or abort on drift. Check ownership throughout pagination and save | A06. Exercise real page boundaries with concurrent moves, inserts and deletes. A13 file custody remains in 3C |
| 3B.5 Backup and restoration rehearsal | Approve recovery point and time objectives and rehearse isolated synthetic recovery, including reconciliation | Restore identity mapping, ledger, membership, operation IDs and tombstones. Demonstrate recovery independently of CSV. Production backup configuration requires separate approval |
| 3B.6 Trusted historical reconciliation | Authenticate complete inventory, document independent currency and opening evidence, review deterministic plan digests | Require 3B.5 recovery evidence. Prove barriers, version guards, restartable batches and recovery on synthetic records. No production migration |
| 3B.7 Trusted wallet lifecycle | Serialize administrative actions with complete transaction inventory and safe archival | Use 3B.6 barriers and verified provenance. Race against creates, moves and reversal. Require zero orphans. Client deletion stays disabled |
| 3B.8 Integrated verification | Exercise adversarial emulator contracts, full regressions, relevant physical acceptance and recovery drills | Document coverage and exceptions, reconcile all affected wallets, retest findings and obtain explicit closure. Signed qualification remains 3E |

No reordering is required. Define the shared write barrier, recovery objectives, compatibility and rollback contracts during design, before committing to data shapes. Test each milestone as it lands. Require the rehearsal before any historical or lifecycle exercise involving writes outside fixtures. Live work, infrastructure, expenditure and deployments require separate approvals. Independent human review must challenge the design and retest remediation before pilot approval.

## Phase 2 closed locally | Production NO-GO

Local automated gates passed. See the [integrated verification report and OnePlus protocol](phase-2f5-integrated-verification.md) for the seven corrected issues, remaining limitations and physical requirements. Earlier milestones below are historical. Current containment keeps client wallet deletion disabled and quarantines unverified history. Physical acceptance passed 58/58 and checkpoint closure was approved. See [Phase 2 completion and gated handoff](phase-2-completion.md) before seeking Phase 3 authorization.

## Release gates after local acceptance

Production remains NO-GO. Require all of the following before pilot release.

- Independent external financial and security review.
- Historical currency and opening-balance evidence inventory.
- Trusted production reconciliation and migration.
- Coordinated client and Firestore security-rule rollout.
- Trusted wallet lifecycle management with complete inventory and serialized mutations.
- Backup and restoration rehearsal.
- Private receipt and profile storage.
- Credential restrictions and operational privacy controls.
- Native Google authentication verification, trusted password-policy enforcement and secure PIN architecture. Keep PIN deferred until approved.
- Account deletion, retention decisions, monitoring and operational readiness.
- Signed standalone Android verification, capture and recent-app privacy checks, native memory, performance and frame pacing.
- Explicit pilot release approval.

See [local acceptance and containment decisions](phase-2f0-remediation.md). Production remains NO-GO.

This roadmap is prioritized for a small real-user release while preserving the existing Expo/React Native stack. Phase 1 implementation has been approved and completed locally; it does not authorize production deployment, production-record changes, or a storage migration. Expo SDK 54 and unrelated runtime dependencies were not upgraded.

## P0 — Implemented locally; deployment review remains

**Why first:** Current mutation flows can persist a wallet update without the matching transaction and allow client-supplied document identifiers/owner fields to influence operations.

**Work**

- Confirm the monetary unit and precision, expense overdraft policy, date/timezone policy, transaction edit/delete semantics, and wallet deletion behavior.
- Add strict runtime schemas for mutation inputs and Firestore documents.
- Define owner-scoped Firestore Security Rules and required indexes in repository-managed Firebase configuration; add Emulator test support.
- Separate wallet metadata edits from balance mutation APIs.

**Acceptance**

- Rules tests deny unauthenticated and cross-user reads/writes/deletes and allow the intended owner workflows.
- Service tests reject invalid amounts, unsupported transaction types, malformed dates, unknown wallets, and mismatched owners before any writes.
- Queries used by Home, Wallet, Search, and Statistics are covered by checked-in indexes and run in the emulator without missing-index errors.
- Firebase configuration and release documentation contain no secret values; any privileged provider credential is not shipped in the client.

## P1 — Implemented locally

**Why next:** This resolves the most serious correctness issue and the reported dashboard-versus-activity mismatch for new mutations.

**Work**

- Replace separate wallet service calls plus transaction writes with transaction-service `runTransaction` operations for create, edit, and delete.
- Read/validate all required transaction and wallet documents before writing; derive changes from the current snapshots and commit all writes together.
- Fix same-wallet expense edit validation to use post-reversal balance.
- Propagate all validation, ownership, insufficient-balance, and Firestore failures to the modal.
- Create focused Firestore Emulator service tests before integrating UI changes.

**Acceptance**

- Successful create/edit/delete updates transaction and wallet documents as one committed operation; injected failures change neither side.
- Same-wallet expense edit with an 80 expense against a 100 opening balance can be edited to 50; editing to 120 is rejected without writes.
- Concurrent operations produce the same totals as a valid serial execution.
- Dashboard total balance/income/expenses and Wallet screen reflect the mutation, while recent activity and statistics show the same transaction.
- Deleting income cannot produce a negative wallet balance; expense deletion applies the correct inverse.

## P2 — Partial: upload handling implemented; cleanup and deletion remain

**Work**

- Move image upload before the Firestore transaction and define safe failure behavior for orphaned uploads.
- Reject wallet deletion when transaction history exists; keep all client wallet deletion disabled until a trusted cleanup workflow is available.
- Ensure transaction deletion uses stored ownership and wallet relationships rather than modal parameters.
- Show accurate transaction/wallet success and error messages and only close a modal after a committed success.

**Acceptance**

- Failed upload leaves financial documents unchanged.
- Firestore failure after upload leaves financial documents unchanged and reports cleanup work.
- Wallet cleanup processes histories beyond one Firestore batch, is safe to retry, never selects another owner's transactions, and does not report completion early.
- The UI displays the real operation result; failures leave the user able to retry or cancel.

## P3 — Partial: subscriptions improved; date and profile recovery remain

**Work**

- Resubscribe when user/query identity changes, prevent queries with missing UID, clear prior-user data, and surface subscription errors on Home/Search/Wallet.
- Use one date policy for weekly/monthly/yearly ranges and normalize month bucket generation.
- Recover an authenticated user's missing profile document idempotently while preserving existing fields.

**Acceptance**

- Switching/signing out users clears old data and only subscribes to the current UID.
- Weekly/monthly test fixtures around local/UTC midnight, daylight-saving time, month ends, year ends, and leap years map to the documented buckets.
- Missing profile sign-in restores minimal profile fields once; a transient failure is visible/retryable and leaves financial records untouched.

## P4 — Read-only diagnostic implemented; production review remains

**Work**

- Add a read-only report comparing stored wallet projections with transaction-derived changes and flagging missing/mismatched owners or wallets.
- Confirm each wallet's opening balance and any intentional historical adjustments with the user before proposing a correction.
- Prepare an idempotent, separately reviewed migration only for discrepancies explicitly approved by the data owner.

**Acceptance**

- Report mode performs no writes and can be verified against fixtures with known opening balances and known discrepancies.
- Approved repair has a tested backup, dry run, before/after summary, rollback plan, and explicit approval record.
- No historical record is changed automatically as a side effect of viewing a dashboard or signing in.

The local utility is `scripts/reconcile-wallets.mjs`; it consumes a supplied JSON export only, performs no Firebase access or writes, and can assess balance difference only when an opening balance is supplied. It cannot determine whether transaction history is complete.

## P5 — Release-readiness checks and measured scaling remain

**Work**

- Document reproducible typecheck, lint, service test, Firestore rules/index emulator, and Expo validation commands in the repository.
- Add CI gates for those commands and retain sanitized failure diagnostics.
- Measure search and yearly-statistics reads with representative account histories; paginate only when measured payload or latency warrants it.
- Review release configuration, provider key restrictions/quotas, image upload restrictions, and operational recovery procedures.

**Acceptance**

- A clean checkout passes the documented validation suite and release build checks without upgrading Expo SDK or unrelated dependencies.
- A test account can sign up, recover a missing profile, create/edit/delete wallets and transactions, upload a receipt, view all three statistics periods, and receive clear failures during simulated network/permission errors.
- Security Rules prevent cross-user data access; monitoring/diagnostics contain no credentials or unnecessary financial payloads.
- Measured query behavior stays within the agreed small-user release budget; pagination (if introduced) preserves stable ordering and complete results.

## Phase 1 validation results

- `pnpm typecheck` — **passed**.
- `pnpm lint` — **passed with 4 warnings and 0 errors**.
- `pnpm exec expo install --check` — **passed**; dependencies are compatible with the configured Expo SDK.
- `pnpm test` — **passed: 18 tests across 2 files**, executed with Firestore Emulator project `demo-finote`.

The lint warnings are in exchange-rate-modal, update-profile-modal, more, and statistics. The emulator test command did not access the production Firebase project. No production data was read or changed, and rules/indexes were not deployed. Remaining release gates include consistent reporting timezone behavior, missing-profile recovery, automated orphan cleanup, trusted wallet deletion, CI/release checks, production rule/index review, monitoring, and an approved historical reconciliation strategy.

## Phase 1B closure status

The Phase 1B implementation supersedes conflicting Phase 1 status above:

- **Implemented locally:** version 2 integer minor-unit money fields with legacy USD reads and major-unit compatibility projections; decimal input to two places; explicit currency selection for new wallets (including INR); centralized currency and compact chart-axis formatting; UTC date ranges and grouping; create-if-missing profile recovery; Cloudinary client-side validation; deterministic local-only read-only reconciliation; and rules-enforced deletion of a verified empty v2 wallet.
- **Still blocked on approval/operations:** production data export or modification, historical migration/reconciliation writes, rule/index deployment, Cloudinary unsigned-preset configuration, production release, provider quotas/monitoring, and backup/restore rehearsal. These actions have not occurred. Legacy wallets without a trustworthy transaction counter remain non-deletable.
- **Security boundary:** Firestore rules constrain direct client writes but not privileged Admin SDK writes. Assess moving mutations to a trusted backend before expanding beyond a small trusted release. Rules and indexes are checked in and emulator-tested, not deployed.
- **Migration:** Export/back up, run the local reconciler, confirm opening balances and anomalies with the data owner, test an idempotent v1-to-v2 migration on a production-like copy, then use an approved rules/index/client rollout. Preserve old major-unit projections. Roll back with a v2-aware client or corrected build; do not strip v2 fields or enable unprotected legacy writes. The detailed sequence is documented in [financial-integrity.md](./financial-integrity.md).

### Phase 1B final validation results

- `pnpm typecheck` — **passed**.
- `pnpm lint` — **passed, exit code 0** (no lint warnings were reported).
- `pnpm exec expo install --check` — **passed**; dependencies are compatible with Expo SDK 54.
- `pnpm test:emulator` — **passed: 38 tests across 3 files**, using the Firestore Emulator with project `demo-finote`. The emulator command explicitly blocks non-emulated services; no production Firebase access occurred.
- `git diff --check` — **passed after removing the trailing blank line**. Windows line-ending conversion notices for existing files are informational.

The test runner reports a Vite configuration-loader deprecation warning; it did not fail tests. Earlier Phase 1 results above are historical baseline evidence only. No rules/indexes were deployed; no production financial data or Cloudinary assets were read, modified, or deleted. All migration, production deployment, and other operational release gates remain blocked pending explicit approval.

## Phase 1C — Production readiness and operational safety

**Readiness: NO-GO.** This section is a release gate, not permission to deploy or migrate. The independent security review found one medium-severity currency relabeling gap and three verification gaps. The rules fix and regression tests are implemented locally, and the final local validation suite passed. Release blockers remain for legacy currency approval, Cloudinary public/unsigned upload controls, public provider-key handling, migration tooling/backup rehearsal, production rules/index approval, and Android pilot readiness. No production data has been accessed, no rules/indexes have been deployed, and no EAS/Play build has been submitted.

### Security and financial integrity evidence

- Independent review scope: Firestore authorization, financial transaction invariants, same/cross-wallet edits, create/delete replay protection, concurrent writes, retry handling, and adversarial emulator coverage. Record findings with file/line evidence and close every critical/high item before release.
- Finding: an authenticated owner could atomically change both a wallet and its transaction from USD to another code without converting any amount. Rules now enforce immutable currency on wallet and transaction financial updates and enforce the supported currency allow-list. A paired-write adversarial test verifies the batch is denied and neither record changes. The finding is fixed locally, not deployed.
- Prior test gaps now have regression coverage: deletion versus transaction creation is raced concurrently and verifies neither outcome orphans history; a controlled stale-snapshot test verifies one permission-denied retry after financial state changes and no retry for unchanged snapshots; and a completed submission ID is resubmitted through the service without duplicating aggregates.
- Emulator acceptance: deny cross-user reads/writes, forged owners, direct aggregate edits, stale/replayed mutation markers, malformed transaction/wallet fields, unauthorized deletes, currency-only metadata mutation, and missing-wallet operations; allow valid income/expense create/edit/delete. For concurrency, assert the final integer minor-unit balance, totals, and transaction count equal a valid serialized execution, including an expense edit that exactly consumes the post-reversal balance.
- Final re-run: `pnpm test:emulator`, `pnpm typecheck`, `pnpm lint`, `pnpm exec expo install --check`, JSON parsing of Firebase/Expo manifests, and `git diff --check`. Tests used only the `demo-finote` emulator project. Never point test helpers at a production project.
- Client Firestore rules do not constrain Admin SDK writes. Before scaling past the pilot, decide whether to move financial mutations behind authenticated trusted code and add server-side authorization/idempotency controls.

### Legacy money and migration gate (not executed)

The app currently falls back to `USD` for records without a currency code because the earlier UI displayed dollar values. That is a code-level assumption, not evidence of the original record currency. Do not treat this fallback as verified or migrate any record until the data owner approves the currency mapping. Ambiguous records must be reported and held for review; the current fallback is itself a release blocker until that approval or a reviewed unknown-currency handling decision.

The current `reconcile-wallets.mjs` is a deterministic, read-only aggregate diagnostic; it does not generate or apply a v1-to-v2 migration patch. Before any historical migration, prepare a separate offline-only planner with default dry-run behavior and these acceptance criteria:

1. Require an explicit, reviewed currency mapping for each legacy dataset; reject unknown currency, unsafe precision/range, malformed ownership, missing records, and unsupported versions rather than guessing.
2. Obtain a consistent export and a separate backup. Record timestamps, record counts, and SHA-256 hashes for both; verify the backup hash matches the source export and restore it into an isolated non-production project before approval.
3. Run reconciliation and a conversion dry run on the export. Emit deterministic candidate counts, rejected-record reasons, and before/after field summaries without writing to Firebase or overwriting the input. Repeated dry runs on the same input must produce identical output.
4. Require explicit `--apply` only for generating a new local output artifact (never a Firebase connection). V2 records must be verified no-ops; rerunning against converted output must not change it. Preserve old projections and generate a separately stored rollback artifact.
5. Apply to production only through a separately approved, reviewed, idempotent tool with checkpoints, before/after verification, a rehearsed restore, and a change freeze/plan for writes made after the backup. No such migration has been run or authorized.

Backup hashes and record counts are currently an operational requirement, not an automated verified backup tool. No export or backup has been read in this phase. The migration planner and restore rehearsal remain blockers.

### Cloudinary unsigned upload: dashboard requirements and blockers

The mobile app currently uses the unsigned preset name `expense-tracker-image`; the preset's actual dashboard settings have not been inspected. In Cloudinary Console, open **Settings → Upload → Upload presets**, select that preset, and verify/configure:

- Signing mode: **Unsigned** (required by the current direct client upload).
- Allowed formats: **jpg, jpeg, png, webp**.
- **Disallow public ID**: enabled.
- Overwrite: **false** (Cloudinary already enforces no overwrite for unsigned uploads).
- Destination folder: fixed in the preset, not trusted from the app's client-supplied `folder`; use a fixed folder or distinct server-controlled presets if separation is required.
- Apply an incoming transformation only after testing receipt readability and metadata stripping; do not rely on client MIME checks as content validation.

Important limitations: Cloudinary documents that upload presets do **not** support a per-preset file-size limit. The current 10 MB client check can be bypassed, so it is not a server-side cap. Unsigned preset names are public, and Cloudinary documents the Upload API as rate-unlimited; abuse/quota risk requires monitoring and preferably an authenticated, rate-limited upload proxy. The current `secure_url` is a normal public `upload` delivery URL. Receipt images may contain sensitive financial/personal information; do not enable real-user receipt uploads until access is either explicitly accepted as public or changed to authenticated/private delivery with a trusted URL/signature flow. No Cloudinary account setting was changed.

References: [Cloudinary upload presets](https://cloudinary.com/documentation/upload_presets), [client-side uploading security considerations](https://cloudinary.com/documentation/client_side_uploading), and [Upload API reference](https://cloudinary.com/documentation/image_upload_api_reference_upload).

### Environment, authentication, and error handling

- `.env.local` is git-ignored; its contents were not read or disclosed. Firebase client configuration values (`apiKey`, project identifiers) are bundled by design and are not authorization secrets; access must be secured by Auth, Firestore rules, API restrictions, and quota controls.
- `EXPO_PUBLIC_CURRENCY_API_KEY` is consumed by client code and placed in the request URL. Every `EXPO_PUBLIC_*` value is bundled into the application; treat this value as public. Verify with the provider that it is non-sensitive and restrict it by API/quota, or remove it from the client and proxy the request. Do not use a privileged secret here.
- Native Firebase Auth persistence uses AsyncStorage; document device-lock expectations, sign-out on shared/lost devices, account revocation, and privacy/retention handling. Verify sign-out and account switching on real Android devices.
- Auth/password/logout and currency-request paths now avoid logging raw exception objects or request URLs that might contain user identifiers or public API keys; currency HTTP failures and malformed response bodies return sanitized errors to the existing UI handling.
- Firebase project values must be validated in release configuration without printing them. The repository has no `.firebaserc`; all CLI commands must specify the intended project explicitly. `firebase.json` references the checked-in rules and indexes; composite indexes cover the current `uid/date` ascending/descending, `uid/walletId`, and wallet `uid/created desc` query shapes. Never run deploy commands as part of this phase.

### Android build and initial 10-user distribution plan

The app is managed Expo (no checked-in `android/` directory), uses package `com.aayushbharti.finote`, and has EAS `preview` internal distribution plus `production` remote auto-increment. The existing `build:android` script targets `preview`, not `production`. Do not run EAS builds/submissions until the owner authorizes sending the source/build to Expo services and confirms store credentials.

1. Verify app identity/version, public runtime configuration, permissions, privacy policy/support contact, data deletion process, signing ownership, and production Firebase/Cloudinary configuration. Never commit signing keys or service-account JSON.
2. Run an internal `preview` Android APK build for device smoke testing. Verify install/upgrade, auth persistence/sign-out/account switch, offline/retry behavior, transaction CRUD, balance limits, image upload policy, and crash-free cold start on at least two representative Android versions.
3. After approval, create a Google Play app and use a `production` EAS AAB for a **Play internal testing** track, inviting exactly the initial 10 users. Keep release status internal; do not promote to production/public listing. Verify app-signing, tester opt-in, update, rollback-to-prior-build, and support/incident contact.
4. Pilot acceptance: 10/10 invited users can install and complete onboarding; 100% of scripted transaction create/edit/delete and same/cross-wallet scenarios preserve expected balances; 0 unauthorized cross-user reads/writes; 0 lost updates; 0 unresolved critical/high findings; no unexplained wallet/transaction reconciliation differences for pilot-created test activity; and no crash affecting financial operations during a minimum 14-day pilot. Track crash-free sessions and failed transaction attempts daily; investigate every financial failure within one business day.
5. Promote only after a written go/no-go review, approved rules/index deployment, confirmed currency mapping, tested restore/rollback, verified Cloudinary policy, and explicit approval. A pilot is not authorization to migrate historical financial records.

### Phase 1C exit criteria and remaining blockers

Release remains **NO-GO** until all are evidenced:

| Gate | Measurable exit criterion | Current state |
|---|---|---|
| Independent security review | No unresolved critical/high findings; all prior reports proven fixed with adversarial emulator cases | One MEDIUM finding fixed locally; emulator tests pass |
| Currency semantics | Owner approves how each legacy dataset is interpreted; ambiguous records remain quarantined | Approval required; code currently defaults missing currency to USD |
| Migration safety | Offline dry-run planner, deterministic/idempotent output, verified backup/restore and rollback tested on fixtures | Offline planner implemented locally; synthetic tests are authored but not yet executable-verified, and live restore rehearsal remains outstanding |
| Firestore policy | Reviewed exact rules/index artifacts and query coverage; explicit approval to deploy | Not deployed; approval required |
| Cloudinary | Preset settings verified; upload size-abuse control and sensitive receipt access policy resolved | Account not inspected; blocker |
| Public config | Currency provider key verified non-sensitive/restricted or proxied; release config validated without exposing values | Unresolved |
| Android | Preview smoke test and production AAB verified; Play internal testing configured | Not built/submitted |
| Ten-user pilot | 10/10 onboarding, 14-day criteria above, zero unresolved financial/security incidents | Not started |

No production data or Cloudinary assets were accessed or changed; no repository rules/indexes were deployed. Repository rules and tests were changed locally. No EAS build or Play submission was performed.

### Phase 1C verification results

- Independent read-only security review: **1 MEDIUM finding**, concerning paired wallet/transaction currency relabeling. Fixed locally by immutable-currency rule checks and a supported-currency allow-list. The paired-write adversarial test verifies denial and unchanged documents.
- Reviewer test gaps closed: concurrent wallet delete/create race, changed-snapshot permission-denied retry and unchanged-snapshot no-retry, plus same-submission-ID service replay.
- Follow-up independent review found a replay-after-delete integrity issue: a deleted transaction ID could be submitted again and its wallet effect reapplied. Fixed locally with a permanent owner-scoped tombstone written atomically with deletion, rules preventing tombstone modification and transaction ID reuse, and service checks before upload and inside the Firestore transaction. Emulator tests verify the repeated service request fails and leaves the wallet unchanged, the concurrent same-ID replay/delete race stays consistent, and cross-user tombstone reads, tombstone read/update/list/delete constraints, forged tombstones, and direct transaction replay are denied. The independent follow-up review found no remaining vulnerability in the fix.
- `pnpm typecheck` — **passed**.
- `pnpm test:emulator` — **passed: 42 tests across 3 files**; Firestore Emulator project `demo-finote`, including replay-after-delete and same-ID concurrent replay/delete regressions.
- `pnpm lint` — **passed**, exit code 0.
- `pnpm exec expo install --check` — **passed**, compatible with Expo SDK 54.
- JSON parse of `firebase.json`, `firestore.indexes.json`, `app.json`, and `eas.json` — **passed**.
- `git diff --check` — **passed** (Git emitted only existing LF-to-CRLF notices).

The test runner reports a Vite configuration-loader deprecation warning; it did not fail. The Android preview/production builds were not run because EAS builds upload source to an external build service and no build authorization was given. No values from `.env.local` were read or disclosed.

Tombstones retain only the owner UID and transaction ID permanently to prevent replay. Decide on data-retention and account-erasure handling before release. This is a local rules/service/test change only; production records, Firestore deployments, Cloudinary assets, and release services were not accessed or changed.

## Phase 1D — Operational readiness and infrastructure hardening

**Status: local verification recorded in [development status](./development-status.md); release remains NO-GO.** No production data, Cloudinary account, `.env.local` contents, Firebase deployments, paid services, or release builds were accessed or changed.

### Implemented local safeguards

- `scripts/reconcile-wallets.mjs` no longer labels records with absent currency as USD. It reports `currencyCode: null` and lists each unversioned wallet/transaction requiring owner confirmation; it still performs amount arithmetic in integer minor units without assigning a currency.
- `scripts/plan-money-migration.mjs` is an offline-only planner. It requires a source JSON export and byte-identical backup, reports SHA-256 hashes and record counts, requires owner-UID-matched currency approvals for every legacy wallet dataset, validates v1/v2 money, preserves major-unit projections, reports reconciliation before/after, and produces only a new local candidate artifact. It has no Firebase/environment-variable access and refuses to overwrite output files.
- Added synthetic migration, hash/count, restoration-helper, determinism, idempotency, owner-confirmation, and mismatch tests in `tests/money-migration-planner.test.ts`. See [development status](./development-status.md) for verification results.
- Added the offline procedure in [backup-restoration-runbook.md](./backup-restoration-runbook.md) and architecture trade-offs/approval gates in [operational-architecture-adr.md](./operational-architecture-adr.md).

### Operational decisions and unresolved approvals

| Area | Phase 1D recommendation | Blocker / approval |
|---|---|---|
| Historical currency | Confirm each legacy wallet dataset with its owner; never infer USD/INR from old defaults or locale. | The app runtime still has a legacy USD fallback in `utils/money.ts`; do not onboard accounts with unconfirmed legacy currency until the owner approves mapping or a reviewed unknown-currency UX is implemented. |
| Migration | Keep planner offline, dry-run by default; local candidate output is not production apply. | See [development status](./development-status.md) for verification results. A real isolated Firebase restore rehearsal and production migration approval remain outstanding. |
| Receipts | Do not enable real-user receipt uploads with public delivery URLs. Signed upload alone does not make delivery private; prefer signed/private delivery or an authenticated proxy. | Confirm Cloudinary plan features, size/rate controls, owner authorization, delivery privacy, and cleanup design. No account was inspected. |
| Backend | Preserve current atomic client Firestore operations for this phase; compare trusted Functions/Cloud Run before broad release. | A backend is a major architectural/cost decision; get owner approval before implementation or deployment. |
| Currency API | Treat `EXPO_PUBLIC_CURRENCY_API_KEY` as public; never put a privileged credential in the app. | Provider identity/restrictions were not inspected. Choose a deliberately public restricted key, a keyless provider, or approve a server proxy. |
| Data lifecycle | Define account and receipt retention before promising deletion. Keep replay tombstones intact until an approved server-owned erasure design preserves idempotency. | Retention duration, UID/tombstone treatment, and asset deletion policy require owner/legal approval. |
| Monitoring | Start with privacy-scrubbed crash reporting and metadata-only operation outcomes; no new dependency yet. | Select vendor, privacy notice/consent, retention, access control, and any paid plan. |
| Android | Internal preview/device testing, then invite-only 10-user cohort with 14-day measurable gates. | No EAS/Play build or distribution was authorized or performed. |

### Pilot acceptance criteria

Before any ten-user invite-only pilot:

1. Confirm production currency mapping for each participating legacy wallet, or quarantine those wallets; no silent USD/INR fallback.
2. Obtain approval for exact Firestore rule/index artifacts, deploy them through a separately approved release, and verify in the selected production project without migration.
3. Execute the reviewed migration planner tests, validate a separate backup/checksum manifest, and rehearse Firebase restore into isolated staging. Do not apply a historical migration in this step.
4. Resolve receipt privacy and server-side size/rate/ownership controls; confirm provider key restrictions or remove privileged client key use.
5. Run a signed Android preview build on at least two Android OS versions and two physical devices. Verify clean install/update, authentication persistence, account switching/logout, offline/retry, transaction create/edit/delete, balance constraints, and no receipt exposure.
6. Invite exactly ten users only after written go/no-go approval. Require 10/10 onboarding, 100% pass of scripted financial scenarios, zero cross-user access, zero lost updates, zero unexplained pilot-created reconciliation differences, and zero financial-operation crashes over at least 14 days. Review crash/failed-operation counts daily; investigate financial errors within one business day.
7. Keep distribution on Play internal testing; no public promotion until a separate approval and documented rollback.

### Phase 1D validation record

PowerShell initially blocked the pnpm script shim. Verification ran using pnpm.cmd without policy changes. See [development status](./development-status.md) for verification results.
