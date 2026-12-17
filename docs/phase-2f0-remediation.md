# Phase 2F.0-R remediation

The developer approved H2 and H4 containment and the local checkpoint. Seven findings resolved, two contained and zero open locally. Independent external financial and security review remains mandatory. Production NO-GO. Phase 2F.1 requires separate authorization.

Closure verification passed on isolated loopback emulators with identical rules. Vitest passed 166/166 across 24 files, including 56 financial operations, 13 migration planner and 10 reconciliation tests. All seven unified lab scenarios passed. TypeScript and strict ESLint passed without diagnostics. Expo dependencies compatible and Doctor 18/18. Android development and production Hermes exports passed. Lab markers appeared in development (37/37) and were absent in production (0/37). Recovery labels present in both. Git whitespace checks passed.

## Exact arithmetic and evidence

H3 uses BigInt for reversal and cancellation before range-checking final integers. Firestore receives only numbers. Rule delta expressions contain only integers bounded well below signed 64-bit capacity. Reports add nonnegative income and expense separately with safe integer checks and subtract bounded totals. Offline balances and differences use the same exact intermediate. M1 requires raw sourceText and backupText, copied before hashing and parsing. Detached caller verification is rejected. M2 requires explicit opening evidence even for v2 no-op planning. 21 focused offline tests passed. No real exports used.

## Revisions, provenance and safe failure

54 financial emulator tests passed. H1 uses the reviewed revision for every edit and deletion, including retries. Supported rows without a revision start at zero. Rules require exactly one increment and bind deletion to the reviewed revision in the immutable tombstone. H2 blocks client wallet deletion even when stored counters are zero. Client queries cannot prove absence under concurrent changes. Protected archival would hide suspect history. Keep records accessible until a trusted backend can serialize inventory and lifecycle changes.

H4 reserves reviewed-v1 for trusted import. Ordinary clients may set created-v1 only at new zero-opening wallet creation or new paired row creation. Origin is immutable. Existing unmarked v2 rows are quarantined regardless of currency. Before rollout verify that no pre-contract record already carries a conflicting marker. The marker assumes protected writes and audited imports. Arbitrary exported JSON is insufficient evidence.

M3 uses an owner-scoped random request ID and immutable original wallet payload. M4 validates new metadata but allows strict financial reversal independent of old nonfinancial fields. L1 compares receipt identity on replay. No live receipt upload. The first strict lint run found duplicate imports to consolidate.

## Interim validation

164/164 in 24 files passed including 56 financial emulator tests and 21 offline tests. Strict lint and typecheck passed after imports were consolidated. Lab integration passed for all seven scenarios including marker restrictions. Wallet recovery persists an opaque pending request key in owner-scoped device storage. No wallet contents are persisted. A distinct request requires an explicit choice after an interruption. The single-phone scenario is included in the final lab check.

## Disposition and evidence

| Finding | Local disposition | Evidence and impact |
| --- | --- | --- |
| H1 | RESOLVED | The edit route captures revision and financial-operations checks it after every read. Two sessions for the same owner cannot both reassign one revision. Direct stale, skipped, fractional, reset and revision-only writes fail. Reopen the latest record on conflict. |
| H2 | CONTAINED / DEVELOPER APPROVED | False-zero and concurrent-create cases retain the wallet and ledger. Wallet removal is unavailable until trusted inventory and serialized deletion are possible. |
| H3 | RESOLVED | N = 5000000000000000. Replacing expense N with N-100 at balance N+1 produced N+101 exactly. Final stored amounts above 7036874417766399 are rejected. |
| H4 | CONTAINED / DEVELOPER APPROVED | Unmarked v2 wallet and row fixtures fail writes and are excluded from confirmed reports. Auth/Firestore checks verified reviewed-v1 on both synthetic rows and wallet. Unresolved live evidence remains outside this local work. |
| M1 | RESOLVED | Tests substitute bytes, parsed records, backup, export IDs and stale approvals. CLI and library share the byte-bound planning function. |
| M2 | RESOLVED | The 999 balance with 5 income and no verified opening returns opening_required. Schema, monetary representation, currency, opening evidence, ledger agreement and planning status are separate. No inferred opening. |
| M3 | RESOLVED | Concurrent and repeated creation reuse one owner-scoped document. A changed name, currency, icon or opening payload fails. Same name with a distinct request succeeds. After interruption the form offers a retry or a new intent. Public wallet icons can be added on edit after creation to keep upload side effects outside request replay. |
| M4 | RESOLVED | Rules and services bound descriptions to 500 characters. An oversized legacy description and malformed image can be replaced or reversed after strict financial validation. Invalid display metadata is sanitized. |
| L1 | RESOLVED | URL A replayed as B or null conflicts, while an identical retry succeeds. Local files cannot be submitted as public receipts. |

## Compatibility and rollout

The financial schema stays v2. Additive fields include currencyOrigin, revision, openingBalanceMinorUnits and immutable wallet creation name and image. Wallet document IDs for new requests use the authenticated UID and a generated 20-character token. Creation retries compare the original intent even after rename. Tombstones retain UID and deleted revision. Previously deleted IDs stay reserved. Rule checks allow a missing revision as zero only on otherwise trusted records.

Old clients cannot supply the new write contract. Require a coordinated cutover with incompatible writers stopped, independent rules review, pre-cutover marker audit, owner-approved provenance for every affected record, opening evidence and verified restore rehearsal. The dry-run candidate is a proposal only. Keep unverified balances excluded. No account is assigned a currency based on its country, existing USD label or schema version. Do not enable client deletion until a trusted process verifies the entire inventory under a write barrier and can preserve replay protections.

## Final automated verification and fresh adversarial pass

166/166 passed across 24 files, including the 150 baseline cases updated for the new contract. This includes 56 financial-operation emulator tests and 23 offline planner/reconciliation tests. Changed expectations preserve explicit revision evidence and now require blocked wallet deletion and unresolved opening evidence. Earlier defect-reproduction checks are excluded.

Fresh direct client checks denied skipped, unchanged, reset and revision-only updates, forged deletion evidence, unsupported provenance, new rows against a quarantined wallet, attempts to relabel origins and stale paired movement. Valid zero-opening creation, note changes, exact cent edits, deletion and reassignment succeeded. Concurrent moves yielded one winner. The separate Auth and Firestore integration check passed all seven synthetic scenarios, including the Standard note update, stale write denial, reviewed markers, replay, stale confirmation and account reset. Expected permission denials appeared in emulator logs.

A separate in-memory Node check used 100 openings N through N+99, equal income and expense N and synthetic reviewed origins. All 100 exact balances yielded ready. Increasing each balance by one minor unit produced difference 1 and blocked all 100 candidates. This is additional evidence outside the 166 count.

TypeScript and strict lint passed with no errors or warnings. Expo dependencies compatible, Doctor 18/18. Both Android exports succeeded. With dummy LAN and session flags, byte scans saw all 37 lab and preview markers in development and zero in production Hermes. Both included the new recovery and provenance labels. Git checks passed for tracked, staged and untracked files.

### Commands

Port 8080 was occupied. Ignored .expo/integrity copies used the same alternate loopback ports as the [earlier procedure](financial-remediation.md), including 18080 and 19099. Firestore rules matched by SHA-256. The original lab configuration and existing listeners were left alone. Commands used EXPO_NO_DOTENV=1, CI=1 and telemetry off. The exports were exercised with synthetic lab flags. Normal verification on a clean checkout with free ports remains pnpm.cmd test:emulator and pnpm.cmd lab:check.

~~~powershell
pnpm.cmd exec vitest run tests/money-migration-planner.test.ts tests/reconcile-wallets.test.ts
pnpm.cmd exec firebase emulators:exec --config .expo/integrity/firebase.json --only firestore --project demo-finote "pnpm exec vitest run tests/financial-operations.test.ts"
pnpm.cmd exec firebase emulators:exec --config .expo/integrity/firebase.json --only firestore --project demo-finote "pnpm exec vitest run"
pnpm.cmd exec firebase emulators:exec --config .expo/integrity/firebase.json --only auth,firestore --project demo-finote-lab "node X:/finote-app/.expo/integrity/scripts/serve-lab.mjs --check"
pnpm.cmd typecheck
pnpm.cmd exec eslint . --max-warnings 0
pnpm.cmd exec expo install --check
npx.cmd --yes expo-doctor --verbose
pnpm.cmd exec expo export --platform android --dev --no-bytecode --output-dir .expo/closure-dev --max-workers 2
pnpm.cmd exec expo export --platform android --output-dir .expo/closure-prod --max-workers 2
git diff --check
git diff --cached --check
git ls-files --others --exclude-standard
~~~

## Developer-reported physical acceptance | OnePlus 15R

Expo Go over LAN with the unified synthetic lab. Original 16/16 passed (decimal lifecycle 7/7, historical reconciliation 7/7, account and currency isolation 2/2). Targeted 12/12 passed (stale transaction protection 4/4, wallet creation and deletion protection 3/3, currency provenance 5/5).

Extended H4 passed 7/7. These checks overlap targeted scenarios and are recorded separately without summing coverage.

1. Unverified historical wallets were identified and excluded from confirmed totals.
2. Both income and expense were rejected before confirmation.
3. Cancellation preserved historical records.
4. Contradictory currencies blocked reconciliation.
5. INR reconciliation preserved the balance and transaction history.
6. Financial operations resumed after reconciliation.
7. Currency confirmation and balances survived account switching.

| Historical Phone pay action | Observed INR |
| --- | ---: |
| Reconcile | 475.00 |
| Add income 20,000.00 | 20,475.00 |
| Spend 0.29 | 20,474.71 |
| Delete new expense | 20,475.00 |
| Delete new income | 475.00 |
| Switch to Standard and back to Historical | 475.00 |

Final discrepancy INR 0.00. No new financial defects reported. No repeat device run during closure.

## Deferred UI observations

White native alerts in dark mode, excessive historical wallet spacing, insufficient button hierarchy, technical reconciliation messages and apparent clipping of the Home balance card remain deferred.

## Device procedure | archived

Use a trusted LAN and a fresh **pnpm.cmd lab** session. Scan the QR in Expo Go and verify LOCAL LAB. Use synthetic data only.

1. Standard. Open Lab entry 18. With the form still open, use the top Tools banner and tap **Simulate another edit to Lab entry 18**. Attempt save, then deletion from the stale form. Both should request refresh. Reopen and verify the updated note. Edit it once and verify the current revision saves normally.
2. Empty. Create an INR wallet with a fast double tap. Expect one wallet. Confirm editing shows the deletion restriction, including at zero. If a save is interrupted, reopen New wallet and retry the original details. Confirm the same wallet remains. A distinct new request may reuse the same name.
3. Historical. Check Phone pay is excluded before review. With balances visible, confirm the wallet and both records individually in the intended synthetic currency. Verify the original 475 balance and two entries, then edit one confirmed note. Verify account switching clears the previous review.

The lab helper changes only the selected Standard fixture's note and revision through authenticated client rules. No second phone, USB or ADB required. No unaffected device scenarios requested.
