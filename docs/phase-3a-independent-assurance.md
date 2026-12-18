# Phase 3A independent assurance | Accepted locally

**Production NO-GO.** The highest priority is controlling who can enter the pilot and which records can become invisible to financial views. Keep the tested paired writes for now. Add a narrow trusted boundary around admission, reconciliation, lifecycle and recovery before considering broader mutation services. This is an AI-assisted review. Qualified independent human review and retest are mandatory.

## Acceptance and evidence limits

The user accepted this AI-assisted adversarial architecture audit and the [provisional architecture](phase-3a-architecture-adr.md). All 13 findings remain unresolved. Two are High, ten Medium and one Low. Zero Critical findings were established within scope. The 19 threat scenarios inform review priorities. All 14 production blockers remain open, including independent qualified human financial and security assurance.

A03 and A04 have executable schema evidence. A01 establishes a missing rules requirement, while actual enrollment exposure is unknown. A06 is a pagination model requiring integration verification. A11 establishes an affected dependency version only. Potential consequences, including session exposure and exploit reachability, remain conditional. The finding register preserves the original severity and confidence for each item.

## Scope and evidence

Clean main at 3097e7dcd61eb470fbd4028b765ca1ecca9070f9, "test(app): complete integrated verification and close phase two". Local origin/main was 12 behind main with no unique remote commits. No fetch, deployment, live configuration inspection, historical migration or native build. Reviewed repository rules and direct SDK tests, client sources, lock importer, prior [financial review](phase-2f0-financial-review.md), [containments](phase-2f0-remediation.md), [operational ADR](operational-architecture-adr.md), [runbook](backup-restoration-runbook.md) and Phase 2 evidence. Earlier ADR line 10 predates disabling receipt upload.

- Fresh demo-finote Firestore run with dotenv disabled passed 317/317 across 38 files, zero skips. Includes financial operations, migration planning, reconciliation, Auth/session, navigation, lifecycle and device mocks. Negative direct writes in tests/financial-operations.test.ts:1095-1212,1267-1283,1343-1358 cover owners, partial writes, revisions, provenance, opening and deletion. Balance restoration and concurrency cases at 371-565 and 1053-1094. These samples cannot exhaust all interleavings or prove deployed parity.
- Separate temporary loopback contract check against repository rules with a fresh synthetic identity. Empty USD v2 wallet with zero opening and no created timestamp was accepted. Owner filter returned 1, adding descending created order returned 0. Name update to a number and extra owner profile field were accepted. No bypass of another owner's data was observed. The probe adds no regression tests.
- Rechecked existing local Android Hermes headers and diagnostics. Development 72/72 and production 0/72, including lab, feedback, capture and motion markers. This checks specific artifacts only. Doctor 18/18, synthetic minified Metro 20/20, lab 7/7 and user-reported standard and minified Expo Go 29/29 each (58/58) are [checkpoint evidence](phase-2f5-integrated-verification.md), not new runs.
- See [threat model](production-threat-model.md) and [release matrix and proposed decisions](production-readiness-matrix.md). Findings below are confirmed source, contract or model observations. Exploitability, deployment state, native behavior and populated historical records remain unverified unless specifically established.

## System inventory and data flow

~~~mermaid
flowchart LR
  User --> UI[Expo Router forms and account screens]
  UI --> Session[AuthProvider and UID keyed security gate]
  Session <--> Auth[Firebase Authentication]
  Session --> Local[AsyncStorage and in-memory feeds]
  UI --> Services[Wallet and transaction services]
  Services --> Rules[Firestore rules]
  Auth -->|identity| Rules
  Rules <--> DB[(Wallets, transactions, tombstones, profiles)]
  DB -->|authorized snapshots| Feeds[WalletProvider and UID hooks]
  Feeds --> Views[Home, history, UTC Statistics]
  DB -->|authorized server pages| CSV[CSV serializer and Android folder]
  UI -->|optional wallet icon| Media[Cloudinary]
  UI -->|rate request| Rates[Currency provider]
  Lab[Dev-only synthetic launcher] --> Demo[Loopback emulators and LAN relays]
~~~

~~~mermaid
flowchart TB
  subgraph Device[Untrusted client and device]
    UI[UI, biometrics, masking, cache] --> SDK[Firebase JS SDK]
    UI --> Files[User-controlled export destination]
  end
  subgraph Managed[Managed identity and database]
    Auth[Auth issues identity] --> Gate[Owner and ledger rules]
    Gate --> Store[(Firestore)]
  end
  SDK --> Auth
  SDK --> Gate
  UI --> External[External media and rate providers]
  Admin[Proposed IAM-restricted operator] -. privileged operations bypass rules .-> Store
  Lab[Separate synthetic trust domain] --> Emu[Demo Auth and Firestore only]
~~~

No production application server, privileged restore worker or migration writer was established in this repository. Firebase client configuration is assembled in config/firebase-client.ts:17-34. config/runtime.js:3-14 gates dev imports. scripts/start-lab.mjs:8-24 isolates environment, scripts/serve-lab.mjs:43-61 starts fixtures and Metro. Keep local relays on trusted networks with disposable data. Synthetic credentials and session material confer no production authority.

## Security enforcement matrix

| Object and source | Server boundary | Client cooperation or missing assurance |
| --- | --- | --- |
| wallets, firestore.rules:310-381 | UID-scoped list and existing get, owner-only empty create, immutable provenance, zero opening, creation metadata, fixed currency, paired financial updates, delete denied | name, image and created schema incomplete. Client generates IDs, checks request format and online rename. Unknown counts stay unknown |
| transactions, rules:215-273,383-440 | UID reads, owner and wallet linkage, allowlisted create and changed fields, positive v2 amount, timestamp, expense categories, description length, image null or URL pattern, revision and paired delta or metadata path | No proof of real-world intent, receipt ownership or user-reviewed content. Income category only typed. Identifier constraints in services/financial-operations.ts:418-424 differ from document rules |
| financialOperationTombstones, rules:159-170,441-450 | Owner get, no list, create with same-commit deletion and matching UID/revision, immutable | Permanent retention, cleanup and backup consistency require operations policy |
| users, rules:452-461 | Auth UID equals path and supplied UID if present, delete denied | Profile fields are self-asserted. Never use as claims or verified email. Other collection paths have no grant |
| Query and session | Signed-in check at rules:4-6. Wallet, transaction and tombstone point reads allow missing records. Existing foreign records denied | Potential existence distinction for known IDs, no evidence of content disclosure. Query constraints include UID. firestore.indexes.json:1-37 declares UID/date both ways, UID/wallet and UID/created. Deployed indexes unknown |
| Device and external services | Firebase credential checks are remote. Local lock and capture do not authorize Firestore | Masking, enrollment prompts, foreground cover, draft exit, request IDs, CSV destination, private notices, rate and upload limits depend on the cooperating client |

## Financial invariant matrix

| Invariant | Strongest established enforcement | Evidence and limit |
| --- | --- | --- |
| Two-decimal currency, integer minors, nonnegative final balances, projections | Firestore rules | rules:69-97,215-227 cap each projected amount at 7,036,874,417,766,399 minors. utils/money.ts:31-61 rejects unsupported precision. Never use display floats as authority |
| Intermediate arithmetic | Partial | services/financial-operations.ts:208-209 uses BigInt. Five bounded terms at rules:177-183 fit signed 64-bit arithmetic. utils/dashboard.ts:20-39 and utils/transaction-statistics.ts:97-115 guard safe reporting sums. No server bound on an entire report |
| Atomic creation, edit, move, reversal, counts | Firestore rules | rules:46-67,100-213,275-308,392-439 bind before/after deltas to one marker per wallet. Balance changes by inverse old effect plus new effect. Unknown count cannot certify emptiness. Failed tested commits left no partial effect |
| Ownership, fixed currency and revision | Firestore rules | Confirmed prior row, owner, wallet linkage, same currency, revision increment or matching deletion revision. Absent historical revision defaults to zero. UI review intent remains application-only |
| Idempotency and acknowledgement | Partial | Existing ID, server replay reads and immutable tombstone prevent tested same-ID replay after deletion. services/financial-operations.ts:403-444 compares payload. A fresh ID is a distinct instruction. No guarantee beyond the read instant |
| Provenance, opening and historical balance derivation | Partial | New wallets start at zero. Rules recognize created-v1 and reviewed-v1 and prevent client promotion. Delta validation preserves the initial offset. It cannot prove imported opening, inventory completeness or administrative provenance |
| Historical migration and restoration | Unverified trusted operations | Offline planner and reconciler provide evidence only. No production restore or migration proof |
| Client wallet deletion | Firestore rules | rules:380 denies all client deletes even when counts are zero. Trusted archival is absent |
| Mixed-currency reporting, UTC windows and export | Application only beyond server ownership | utils/analytics.ts:31-49 checks wallet membership, owner and currency. Home and CSV use record provenance. utils/utilities.ts:61-83 quotes cells, checks scope, duplicate IDs and dates. CSV includes unconfirmed rows labelled separately |
| Trusted identity and commit execution | Managed infrastructure | Firebase Auth supplies identity and Firestore commits atomically under deployed policy. Admin access and deployment parity require separate review. No independent server reconciliation was verified |

## Finding register

Severity reflects potential impact under the stated conditions. Confidence refers to the observation. No Critical finding was demonstrated. No confirmed cross-account data read, forged financial delta or account takeover was established. Each correction below is proposed only.

| ID, severity, confidence, phase | Component and exact evidence | Root cause, prerequisite and impact | Existing mitigation | Proposed control and required regression |
| --- | --- | --- | --- | --- |
| A01 High, high, 3B | Admission, firestore.rules:4-6,311-316,383-390,452-456 and context/auth-context.tsx:98-110 | Synthetic signed-in UID without membership claims could create records. Rules check identity only. If enrollment is available outside invitations, nonmembers can consume resources and store their own data | Owner isolation. Actual production provider settings unknown | Trusted membership and suspension check on every collection and privileged endpoint. Test absent, expired, revoked and accepted identities across gets, queries and batches |
| A02 High, high, 3C/3E | Session custody, config/firebase-client.ts:28-34, app/_layout.tsx:12-24, components/device-security.tsx:65-94, utils/device-lock.ts:2-5 | Persistent native Auth uses unencrypted AsyncStorage. Missing delay means off. Access to app storage or an incomplete restore with a surviving session weakens local confidentiality. No token extraction or OS bypass demonstrated | OS sandbox, read errors lock, UID-keyed gate and strong biometric prompt | Validate encrypted session persistence or require fresh sign-in, bind lock integrity to account, exclude backups. Test restored state, missing settings, key invalidation and remote revocation |
| A03 Medium, high, 3B | Wallet discoverability, firestore.rules:316-348 and context/wallet-feed.tsx:10-14 | Owner-created wallet without created passed the separate probe but disappeared from ordered feed. Totals can omit that wallet. No balance corruption observed | Official service supplies created at services/wallet-service.ts:103 | Require timestamp on create. Inventory missing fields before rollout without inventing dates. Assert ordered and unordered coverage on mixed legacy and new data |
| A04 Medium, high, 3B/3C | Metadata, firestore.rules:350-361,452-461 and services/user-profile.ts:19-39 | Probe accepted numeric wallet name and extra profile field. Owner or old client can persist data outside expected types and pollute later consumers | UID immutable, financial fields separated | Allowlist profile fields, bound types and lengths, isolate authoritative roles, validate wallet image references. Test invalid, missing, oversized and legacy fields |
| A05 Medium, high, 3B | Retry scope, app/(modals)/transaction-modal.tsx:68,178 and services/financial-operations.ts:418-444 | Submission ID lives in component state. Process loss after commit before confirmation plus fresh re-entry can create a second valid operation. Source evidence only for restart | Same-ID replay and deletion protection. Wallet creation persists a separate request at app/(modals)/wallet-modal.tsx:46-87 | Persist owner-bound opaque pending reference before dispatch, reconcile before new entry, never deduplicate solely by amount. Test kill before and after commit, re-login and intentional repeats |
| A06 Medium, high, 3B | Export consistency, services/local-export.ts:8-37, services/device-csv.ts:15-24 | Independent pages lack a common snapshot. Local model with descending keys 251 through 1 read 250, cursor 2. Moving unread key 1 to 252 left zero on page two and 250 exported versus 251 live. Model only | Owner rechecks, date and duplicate validation, 10,000 cap | Pin read version or detect changes and abort. Test concurrent edits, inserts and deletes around page boundaries. Label non-snapshot exports unsuitable for restoration |
| A07 Medium, high, 3C | Password enforcement, utils/password-policy.ts:1-24, context/auth-context.tsx:98-119,140-151 | Local length, case, digit, repeat, whitespace, exact-email and small common-list checks cannot bind other clients or hosted resets. Current-password comparison is local. Provider policy unknown | Firebase credentials and reauthentication, generic recovery feedback | Enforce supported minimum and complexity centrally, decide provider for remaining controls. Test registration, change and reset parity through supported clients |
| A08 Medium, high, 3C/3E | Capture failure, components/device-security.tsx:23-60,151-170 | Error sets settled and publishes a nonempty message. Capture error alone therefore does not keep the cover active. Sensitive content may appear if platform protection fails | Status reporting, separate background and lock cover | Approve fail-closed handling for sensitive screens. Test unavailable module, rejected request, delayed response and modal windows on signed Android |
| A09 Medium, high, 3C | Wallet media, services/wallet-service.ts:53-68,123-129 and services/images-service.ts:3-8,23-41,61-81 | Existing wallet edit can use client preset before Firestore acknowledgement if configured. No signed owner authorization in this path. Potential quota use, orphan files and unintended visibility | Wallet-only folder, file checks, lab disabled. Actual provider preset and public reachability unverified | Disable network icons pending private design or use authorized intents. Test owner mismatch, expiry, invalid content and orphan cleanup |
| A10 Medium, high, 3C/3D | Rates, config/currency-exchange-api.ts:2-4, services/currency-service.ts:38-45 | Configured public key enters client request URL. Distribution or URL logging can expose quota-bearing credentials | HTTPS check and synthetic lab path. No value or actual use inspected | Restrict or proxy, redact URLs and cap spend. Test build with sentinel and telemetry redaction |
| A11 Medium, high version confidence, 3D | Dependencies, pnpm-lock.yaml:2439,9500 and services/images-service.ts:61-70 | Axios 1.13.2 falls in [GHSA-43fc-jf86-j433](https://github.com/advisories/GHSA-43fc-jf86-j433). Availability risk depends on unsafe configuration input | Observed upload uses app-built options. No controllable merge path established | Approve compatible patched lock after reachability and advisory review. Retest upload restrictions, dependency graph and signed app |
| A12 Medium, high, 3D | Read cost, hooks/use-ledger.ts:8-11,31-38 | Wallet history and yearly feed have no page bound. Long history or repeated reconnection increases reads and memory | Owner filters, retained feed, period bounds where present | Measure read and listener budgets, page history and bound reporting with verified totals. Test 1k and larger histories and reconnect costs |
| A13 Low, high, 3C | CSV custody, services/device-csv.ts:9-24 | User-selected CSV is plaintext and outlives sign-out. A write already handed to Android cannot be recalled | Explicit local provider choice and repeated session checks | Explain persistence, define cleanup and encrypted option. Test cancellation, interrupted write and account replacement |

## Identity, device and provider decisions

Auth state observer and generation checks in context/auth-context.tsx:63-88 guard late callbacks. Login, signup, recovery and sign-out at 90-159 use serialized operations and neutral failure paths. Sign-out changes the local session. No repository-wide compromise response or proof of provider enumeration protection. Verify uniform signup and recovery responses, timing, quotas, invalid, expired and consumed actions and actual authorized delivery separately. scripts/verify-lab.mjs:63-72 checks synthetic reset and login only. [Firebase password policy](https://firebase.google.com/docs/auth/web/password-auth) supports minimum length and character classes. Common-password screening, email-derived similarity and password history need a trusted provider covering all entry points. A UI or optional proxy cannot enforce this while alternate paths remain open. Never retain prior passwords or build a verifier archive. Require provider-managed policy or explicitly review a requirement change. [Firebase session controls](https://firebase.google.com/docs/auth/admin/manage-sessions) include revocation. Verify existing-token denial and privileged endpoint checks independently.

DeviceSecurity at components/device-security.tsx:97-170 checks hardware, enrollment, strong Android biometric and explicit online fallback. Background increments generation and covers content. Recheck foreground transitions, enrollment change, task snapshots, stale prompts, locked feedback and owner replacement on device. [React Native storage guidance](https://reactnative.dev/docs/security) applies to A02. Device theme and motion are shared, masking is UID-keyed at context/preferences.tsx:15,75-86. Sign-out is no secure wipe of preferences, wallet request IDs, process cache, OS images or exports. No explicit durable Firestore cache configuration observed. Reviewed orphan warnings at services/financial-operations.ts:619-638 and services/wallet-service.ts:123-129 are generic. Verify release logs and crash payloads separately.

Receipt uploader returns unavailable at services/financial-operations.ts:739-742. Profile update writes name at services/user-service.ts:12-17. Existing URL acceptance cannot prove private ownership. Compare [Cloudinary authenticated delivery](https://cloudinary.com/documentation/control_access_to_media) with a private object store behind UID rules and mediated access. See proposed decisions. No provider secret inspected. [Expo public variables](https://docs.expo.dev/guides/environment-variables/) are build-visible. Treat Firebase client identifiers separately from privileged secrets.

## Supply chain and limits

During the audit, protected-file integrity and Git diff validation passed. All 53 direct and development specifiers matched lock importer text. Lock SHA-256 0E7A439F448AD295117E0C8FC3C7EDF563498DD6786BDCA91617CDD75887ABA7. Expo 54.0.38, RN 0.81.5, Firebase 12.6.0, Auth 1.11.1 and Firestore 4.9.2 (lock lines 966,1008,3668). Review native storage, biometrics, capture, image picker, WebView and file modules against signed manifests. Distinguish CLI-only Firebase tools 15.40.0 from shipped graph. Triage form-data, protobufjs and undici variants at lock lines 3704,5396-5400,6313-6321 by importer and platform. Advisory sampling is incomplete. No clean-install attestation, full CVE clearance, build provenance or provider configuration evidence. Doctor exclusions in package.json do not certify compatibility or security. Require frozen install, SBOM, artifact signing and continued advisory triage.

[Firestore ordered query semantics](https://firebase.google.com/docs/firestore/query-data/order-limit-data) explain A03. [Rules and administrative access](https://firebase.google.com/docs/firestore/security/rules-conditions) require separate IAM assurance. [Firestore pricing](https://firebase.google.com/docs/firestore/pricing) informs read budgeting. Unknown deployment differences, administration, backup completeness, malicious-input combinations, cross-device races and release configuration require independent verification.
