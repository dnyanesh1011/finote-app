# Phase 3B.1 handoff | Trusted pilot admission and suspension

**Planning only. Implementation awaits explicit authorization.** The [approved requirement](phase-3a-architecture-adr.md) is trusted invitation membership and suspension. The authority model remains undecided. A01 stays open.

## Existing boundary

At 3097e7d, firestore.rules:4-6 tests authentication. Lines 310-462 protect wallets, transactions, tombstones and profiles through owner and financial checks. No invitation requirement exists. context/auth-context.tsx:64-119 handles sign-in and registration, and services/user-profile.ts:11-39 can create an owner profile during initialization. Neither a Firebase account nor a profile proves pilot admission. Preserve generation guards and separate provider enrollment policy from application access.

## Provisional lifecycle and administration

1. Default absent membership to denied. An authorized operator creates a scoped, expiring invitation. Bind redemption to a verified intended identity through trusted processing. Prevent duplicate use and wrong-account redemption. Never accept an email string from an editable profile as evidence.
2. Activate one verified UID by an auditable trusted decision. Only active membership plus the existing owner and operation checks permits access. Reject missing, unknown, malformed, expired, suspended or revoked state.
3. Suspend to interrupt authorization while preserving ledger history. Require an explicit reviewed reinstatement. Revocation ends the grant and invalidates outstanding invitations. Require a new authorization decision for re-entry.
4. Restrict invite, cancel, activate, suspend, reinstate and revoke to least-privilege operators. Record actor, subject UID, prior and new state, reason, decision time, version and idempotency reference in protected logs. Exclude tokens and financial payloads. Define emergency suspension, error correction, concurrent decision handling and administrative review.

## Alternatives to evaluate before selection

| Authority | Revocation and stale tokens | Cost and operational tradeoff |
| --- | --- | --- |
| Trusted membership document | Evaluate current server state on protected requests. Test listener changes, reconnect and offline cache separately | Extra rule access calls and possible billable reads. Measure access limits on moves and multi-write batches. Deny client administration |
| Custom claims | Previously issued tokens may carry outdated grants. Refresh and revocation behavior must satisfy the agreed cutoff without client cooperation | Fewer document lookups. Requires trusted issuance, version management and a measured upper bound on stale grants |
| Hybrid | Claims can guide UI or coarse eligibility. Require authoritative state for the final decision and deny conflicts | Additional coordination and reads. Define one source of truth and test delayed synchronization |

Approve a maximum suspension delay, semantics for existing listeners, service cost ceiling and failure policy before selecting a design. Do not rely solely on local logout, a refreshed UI or token renewal initiated by the member.

## Enforcement and emulator acceptance

- Require active membership and existing UID constraints on all applicable get, list, create, update and delete paths, including missing-document reads, queries and tombstones. Preserve unconditional denials. Never grant general access to membership or audit records. Decide whether narrowly scoped self-status reads are necessary.
- Check privileged endpoints independently. Serialize administrative transitions against conflicting decisions. Define the cutoff for transactions already in flight. Reconcile writes committed before the cutoff and require new authorization for retries. Never assume a local cancellation reverses a server commit.
- Exercise anonymous, authenticated nonmember, invited, active owner, active foreign UID, suspended, reinstated, revoked and malformed states. Cover direct SDK reads, query constraints, listener changes, profile bootstrap, claims lag, self-promotion attempts and denied partial batches. Compare ledger and tombstones before and after denial.
- Race suspension against create, edit, wallet move, reversal, replay and export. Test stale tokens, disconnected cached views, cold restart, account replacement and delayed callbacks. Stop feeds and conceal retained data when authorization is lost. Previously exported files and delivered bytes cannot be recalled. Record which timing and provider behaviors require later isolated integration or signed-device tests.
- Measure rule reads and evaluation limits against the current financial test suite. Require positive active-owner cases alongside every denial group. Preserve existing negative tests and report any fixture adaptation separately.

## Compatibility and approval

Inventory existing synthetic accounts first. Never grandfather every Auth UID. Plan independently reviewed enrollment for eligible existing identities, including linked providers and missing profiles. Avoid profile-creation loops for denied users. Define safe denied-state messaging, sign-out access and owner-switch cleanup. Keep the lab isolated and seed membership only through trusted fixtures.

Validate old and new clients, membership data availability, rules access budgets and an emergency stop in isolation. Missing grants can lock out valid members. Stale clients may retain data or attempt writes. Plan staged compatibility and rollback to a safe denying policy without restoring unrestricted access.

Obtain explicit 3B.1 authorization first. Present the alternatives, revocation semantics, administrative owner, cost estimates, rollout and rollback plan for decision. Require separate approval for infrastructure, spending, real account inventory, provider changes and production deployment. Deliver emulator results, residual risks and an independent review plan before requesting milestone acceptance.
