# ADR: Phase 3A selective trusted operations and pilot authorization

- **Status:** Approved provisional direction. Phase 3A AI-assisted audit accepted locally. Production NO-GO.
- **Date:** 2026-12-18.
- **Scope:** Ten-user Android pilot architecture and mandatory admission requirements. Implementation awaits separate approval.
- **Basis:** [Audit at 3097e7d](phase-3a-independent-assurance.md), [threat model](production-threat-model.md) and [Phase 1D ADR](operational-architecture-adr.md).

## Context

The tested client and Firestore rules already pair transaction effects with wallet updates. They cannot establish invitation authority, historical evidence or safe privileged recovery. The audit established no Critical finding within its limited scope. Acceptance leaves two High, ten Medium and one Low finding open. No production security conclusion follows from the test count.

## Decision 1: retain the existing financial core

Keep Expo SDK 54, React Native, Firebase Authentication, Firestore, financial service interfaces, atomic transactions and rule-enforced financial invariants. Preserve Glide at 245ms, Performance v2 and Liquid Glass. Keep client wallet deletion disabled and historical quarantine intact.

Use selective trusted operations for requirements such as membership administration, inventory verification, recovery and lifecycle barriers. Keep each privileged capability limited to its approved purpose. The [alternatives analysis](production-readiness-matrix.md) explains why a rules-only design leaves administrative gaps and a complete rewrite imposes unnecessary migration and operating risk.

## Decision 2: require invitation membership and suspension

Treat the client, local biometrics, UI state and editable profiles as untrusted for admission. Firebase Authentication establishes identity. Require trusted active membership and existing owner checks at the data boundary. Reject self-enrollment, client membership changes and unauthorized direct SDK operations. Require explicit suspension, revocation and auditable administration. Privileged operators must independently enforce authorization, least privilege, financial invariants and audit logging because administrative access can bypass client rules.

The [3B.1 handoff](phase-3b1-admission-handoff.md) leaves the mechanism open. Define measurable revocation behavior before implementation. Document stale sessions, cached records and already submitted work separately.

## Consequences and reconsideration

Maintain both client compatibility and authoritative checks. Budget for rule lookups, propagation delay, audit retention, operational ownership and recovery. Reconsider individual mutation paths if direct writes cannot meet proven invariants, revocation deadlines, idempotency, audit or serialization needs, if rule limits prevent complete validation, or if contention, cost or independent findings invalidate assumptions. Require evidence, a replacement ADR, migration and rollback tests and explicit approval before expanding authority. Prevent parallel unguarded writes during any future cutover.

## Remaining risks and approval gates

- A01 and A03-A06 drive the [3B sequence](production-roadmap.md). Profile validation overlaps 3C. No finding is resolved by this decision.
- A02, A07-A10 and A13 retain session custody, trusted password enforcement, capture failure handling, private media, rate credential protection and plaintext export risks. Secure PIN remains deferred. No custom password storage. Native Google identity, deletion and retention remain open.
- A11 and A12 require dependency remediation and history scaling review. Comprehensive vulnerability clearance and deployed configuration review are outstanding.
- Require signed standalone Android verification of secure storage, identity, process recovery, capture and native performance. Expo Go results cannot close those gates.
- All [14 production requirements](production-readiness-matrix.md) remain mandatory. Obtain qualified independent human financial and security review and retest. This audit cannot satisfy that gate.
- Require separate permission for 3B.1 implementation, infrastructure selection or provisioning, expenditure, production access, backup configuration, migration, deployment, signing and pilot launch. No service or budget is selected here.
