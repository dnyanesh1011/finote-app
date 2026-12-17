# Phase 2F.0 financial and security-rule review

**Original findings before remediation.** See [Phase 2F.0-R disposition and evidence](phase-2f0-remediation.md) for current behavior. The developer approved H2 and H4 containment and the local checkpoint. Seven findings resolved, two contained and zero open locally. Independent external financial and security review remains mandatory. Production NO-GO. Phase 2F.1 requires separate authorization. Production NO-GO. Scope is the uncommitted Phase 2F.0 tree on d7dbea9. This separate adversarial pass by the implementing assistant is not external sign-off. References use the reviewed worktree line numbers.

## Evidence

The user's [16/16 device result](financial-remediation.md) stands. No phone tests repeated. The prior full baseline is 150/150. This review reran the 46 existing financial-operation tests successfully and used eight temporary characterization checks on demo-finote Firestore at 127.0.0.1 port 18080. The emulator rules matched the repository by SHA-256. All eight reproduced the behaviors below. They assert observed behavior and do not increase the regression baseline. The ignored local harness was disabled after review to keep normal test discovery unchanged. Additional in-memory Node cases exercised the offline planner and reconciler with synthetic inputs. No production records, credentials or remote services were needed.

Reviewed owner checks, exact projection equality, paired wallet changes, transaction count deltas, move markers, deletion, replay tombstones and confirmation evidence. Existing tests for unauthenticated and foreign operations, forged projections, currencies, partial writes and stale destination markers passed. No cross-owner access was demonstrated. Lab confirmation is limited to its seeded inventory and local emulator trust boundary. No live identity assurance or deployed-rule equivalence was tested.

## High severity

### H1. A stale form can reverse a newer user decision

Emulator. Create income 10. Keep its original edit form, save 12 from another view, then submit the original 10 with a note. Both saves succeed. Transaction and balance return to 10. In a separate case, deletion using the old ID reversed the newer 12. Atomicity keeps totals aligned, but the service never compares the version the user reviewed with the latest version.

References: app/(modals)/transaction-modal.tsx lines 129-148 and 173-179, services/financial-operations.ts lines 450-477 and 631-660, firestore.rules lines 375-414.

Require an expected revision for edits and deletions, check it inside every retry and require re-review on conflict. Enforce a monotonic revision on financial updates. For deletion, bind the tombstone to the reviewed revision. Test two readers, changed amount, wallet reassignment and stale deletion.

### H2. Inconsistent zero counters permit orphaned history

Emulator. Simulate a previously damaged import with one income of 1 and a v2 wallet whose count and three totals are zero. The wallet deletion service succeeded and the transaction remained. This required inconsistent starting data supplied by the fixture. The review did not produce this state through normal paired writes.

References: services/wallet-operations.ts lines 30-52, firestore.rules lines 356-363. The history query runs only for an unknown count. The rule trusts stored zeros.

Quarantine unverified wallets. Require verified inventory and count provenance before destructive deletion. Prefer a trusted, serialized deletion check or reversible archival until completeness is established. A client-only query cannot enforce the invariant against direct writes. Add a regression for a falsely empty imported wallet and a concurrent insert.

### H3. Intermediate arithmetic loses a cent inside the accepted range

Offline and emulator. In minor units set N = 5,000,000,000,000,000. Opening N+1, income N and expense N give an exact balance N+1. Every stored field is below the projection ceiling. JavaScript evaluates the intermediate sum beyond the safe integer range. The reconciler marked N consistent and the planner returned ready. Both rejected the correct N+1. With the correct starting balance, reducing the expense by 100 minor units returned a permission error and left the original balance intact. The rules prevented an incorrect commit.

References: scripts/reconcile-wallets.mjs lines 330-338 and 355-369, scripts/plan-money-migration.mjs lines 514-532, services/financial-operations.ts lines 528-541, firestore.rules lines 159-171.

Compute exact intermediate amounts with BigInt or checked net deltas. Range-check before conversion to stored numbers. Share one calculation for validation and reported differences. Keep exact rule equality. Require acceptance of N+1, rejection of N, and an edited balance of N+101.

### H4. Previously defaulted USD can still be treated as verified

Emulator and source review. Simulate an older promotion by seeding v2 USD with 475 balance, 500 income, 25 expenses and no verified count or owner currency evidence. An income of 20,000 succeeded and returned 20,475 USD. This proves the effect of the stored shape. It does not establish the provenance of any actual account. New unversioned writes remain blocked.

References: services/financial-operations.ts lines 152-184, firestore.rules lines 74-86 and 173-199, utils/dashboard.ts lines 12-25, scripts/plan-money-migration.mjs lines 318-332.

Before rollout, distinguish trusted creation and reviewed reconciliation from v2 records of uncertain origin. Use protected provenance or an independently verified inventory. Exclude unresolved records from confirmed totals and block mutations consistently. Never infer that all USD wallets are suspect or assign a replacement currency automatically.

## Medium severity

### M1. Programmatic planner input can differ from the approved snapshot

Node. Verify identical source and backup bytes for a legacy wallet with opening 20, income 5, balance 25 and one income row. Bind matching approvals to that digest. Change the in-memory income and row to 10 and balance to 30. Keeping the old verification object and approvals produced a ready candidate with income 10. The CLI reads and parses the same buffer, limiting exposure to callers of the exported API.

References: scripts/plan-money-migration.mjs lines 225-229, 265-290 and 581-596.

Derive the parsed source and digest from the same verified bytes inside the planner boundary. Reject detached or stale verification objects and test changed content with unchanged IDs and counts.

### M2. Unverified balances can receive an unqualified ready result

Node. A v2 USD wallet with balance 999, one income 5, known count one, no expenses and no opening evidence returned consistent and ready without approvals. The missing opening means the balance is unverifiable. The result does not prove that 999 is wrong. The unknown-opening gate applies only to approved wallets.

References: scripts/reconcile-wallets.mjs lines 330-338, 352-375 and 389-392, scripts/plan-money-migration.mjs lines 272-276 and 527-532.

Report balance verification separately from schema readiness. Require opening evidence or trusted zero-at-creation provenance before any integrity clearance. Preserve idempotent no-op planning without certifying unverified balances.

### M3. Retrying wallet creation can create a second wallet

Emulator. Submit the same image-free INR wallet request twice, simulating an unobserved first acknowledgement. Both returned success with different IDs and two persisted wallets. The same-screen lock covers rapid taps. The service has no stable operation identity across retries. No funds were duplicated.

References: app/(modals)/wallet-modal.tsx lines 49-65, services/wallet-service.ts lines 73-93.

Generate a stable creation ID per user intent and reuse it on retries. Accept an existing matching creation only after verifying owner and immutable request identity. Preserve deliberate same-name wallets under distinct requests.

### M4. Rules accept metadata that prevents service recovery

Emulator. On an owned valid income, updating the description to 501 characters succeeded. The service then refused deletion because its stored-record parser reuses the 500-character input limit. The ledger remained unchanged.

References: firestore.rules lines 251-256 and 375-404, services/financial-operations.ts lines 91-102, 210-223 and 640-644.

Align metadata limits across rules and services. Provide a controlled repair path for existing out-of-contract metadata. Retain ownership, monetary, reversal and tombstone validation. Test boundary lengths and multibyte text.

## Low severity

### L1. Changed receipt input is silently ignored on replay

Emulator. Submit an income with synthetic receipt URL A. Reuse the ID with identical fields except URL B. The service returned success and retained A. No image was fetched or uploaded. The amount applied once.

References: services/financial-operations.ts lines 375-383, 407-415 and 462-468.

Include a stable receipt identity in the submission fingerprint, or return an explicit replay conflict when attachments differ. Test absent, changed and identical attachments without network access.

## Original review decision

Original recommendation, superseded by the approved disposition above. Fix H1-H4 before treating the checkpoint as financially cleared. Review M1-M4 and L1 for correction or explicit disposition. Convert observations into permanent tests of the corrected behavior, rerun financial and rules coverage and repeat only device paths impacted by approved changes. Require developer approval before committing. Production remains blocked by historical evidence, independent sign-off, deployment compatibility, restore rehearsal and release verification. No Phase 2F.1 work.
