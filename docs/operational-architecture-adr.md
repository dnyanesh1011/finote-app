# ADR: Phase 1D operational architecture and security boundaries

- **Status:** Local recommendation; infrastructure decisions require explicit approval.
- **Date:** 2026-12-16.
- **Scope:** Initial invite-only Android pilot, financial mutation boundary, receipts, environments, data lifecycle, and monitoring.
- **Constraints:** No production access, deployment, paid infrastructure, credential changes, migration execution, or rewrite of working financial operations.

## Context

The application currently performs financial mutations in authenticated clients using Firestore transactions and repository-managed Security Rules. The transaction service maintains wallet aggregates atomically, enforces owner checks, and retains permanent per-transaction deletion tombstones. Rules and emulator tests are local artifacts; the rules do not constrain privileged Admin SDK access. Receipt uploads currently use a client-visible unsigned Cloudinary preset and return ordinary public delivery URLs. A currency API key is referenced through `EXPO_PUBLIC_CURRENCY_API_KEY` and placed in a client request URL.

The target cohort is ten invited users, not a public launch. No production configuration, Cloudinary account, or live financial data was inspected for this decision.

## Decision 1: retain the current client transaction boundary for this phase

Do not rewrite the working Firestore financial operations or introduce Functions/Cloud Run as part of this phase. The existing model has focused emulator coverage and bounded operational scope, but it is **not a production approval**: the tested rules have not been deployed and do not protect against privileged server credentials or compromised trusted code.

| Option | Security benefit | Complexity and operational burden | Cost profile |
|---|---|---|---|
| Client Firestore transactions + Security Rules (current) | Rules constrain direct client writes; atomic transactions protect wallet/transaction invariants and concurrent updates. | Lowest migration effort. Rules must mirror service invariants; Admin SDK access bypasses rules; client releases can be outdated. | No dedicated backend runtime. Firestore/Auth usage and support costs still apply. |
| Firebase callable/HTTP Cloud Functions | Centralizes authorization, validation, idempotency, rate limits, and provider credentials. Rules can be tightened to deny client financial writes. | Requires trusted-server implementation and tests, IAM/secrets, deployment/versioning, retries, logs, alerting, and a client API migration. Admin SDK writes bypass rules, so the function must enforce every invariant itself. | Usage-based compute, invocation, network, logging, and possibly billing-plan requirements; estimate against the selected region and expected receipt traffic before approval. |
| Cloud Run API | Same trusted boundary with more control over runtime, streaming uploads, and deployment. | Highest operational setup of these options: service identity, container lifecycle, API gateway/auth, scaling, security updates, and observability. | Usage-based compute/network and potentially minimum-instance costs; model separately before approval. |

Reconsider a trusted mutation service before public distribution, when server-only API credentials are required, or if operational evidence shows the client/rules boundary is too difficult to maintain. A future backend must preserve current transaction semantics, transaction-ID replay protection, currency immutability, wallet aggregate invariants, and owner authorization. Do not mix client and backend financial writers during rollout without a reviewed migration plan.

## Decision 2: do not permit real-user receipt uploads under the current public-URL design

An upload signature authenticates and constrains **upload authorization**; it does not automatically make the resulting asset private. Current Cloudinary `secure_url` values are public delivery URLs, and the client-side 10 MB check is bypassable. The preset's dashboard configuration is unknown.

| Option | Security and privacy | Complexity and cost |
|---|---|---|
| Keep unsigned upload and public delivery | Low protection against preset abuse; receipt contents may be accessible to anyone with the URL. Not acceptable for financial receipts without an explicit privacy decision. | Lowest engineering cost; abuse, quota, and privacy risk remain. |
| Server-generated signed upload + public delivery | Server can authenticate the user, enforce owner-scoped paths, accepted format/size, and rate limits. Public delivery remains public. | Moderate implementation and operational cost; does not by itself solve receipt confidentiality. |
| Signed upload + private/authenticated delivery | Authenticated upload and short-lived authorized delivery; can bind the asset to an owner and financial record. | Higher complexity: server authorization, key custody, expiry/cache behavior, upload-intent state, and private-delivery support/plan verification. |
| Authenticated upload/download proxy | Server validates auth, byte limits, content type, ownership, quotas, and cleanup, then proxies to Cloudinary or another private store. | Highest bandwidth/compute and operational cost; enables strongest control but requires abuse protection, monitoring, and secure streaming. |

**Recommendation:** before enabling receipt uploads for real users, select signed/private delivery or a proxy after confirming Cloudinary plan capabilities and cost. Dashboard requirements for any interim unsigned use are documented in the production roadmap; satisfying them does not make public receipt URLs private. No upload infrastructure or account settings were changed.

Required controls for a future trusted upload path:

1. Authenticate the Firebase UID and apply App Check or an equivalent abuse control.
2. Derive a server-controlled owner folder and unpredictable asset ID; never trust a client-selected public ID or folder.
3. Enforce request byte limit and rate/quotas server-side before accepting the upload; inspect actual content, not only extension/MIME metadata.
4. Bind an upload intent to an owner and intended record; only that owner may attach the returned asset reference.
5. Store a stable asset identifier, not only a public URL. Authorize delivery against the owner and record.
6. On failed Firestore commit, enqueue/report an orphan candidate. A cleanup job must first report candidates, use a minimum age/grace period, and require a separately approved delete action. Never sweep production assets automatically during rollout.

## Decision 3: environment boundaries

Use distinct Firebase projects and provider resources for **development**, **staging**, and **production**. Do not share production Auth users, Firestore data, Cloudinary presets, or currency-provider credentials with development/emulator runs.

- `EXPO_PUBLIC_*` values are bundled into the application. Limit them to non-secret endpoints, public project identifiers, and public provider configuration.
- Firebase web API keys and app IDs are public identifiers, not authorization secrets. Apply provider API restrictions and quotas where supported; enforce ownership with Auth, App Check where supported, and Security Rules.
- Never place a privileged currency credential in a mobile bundle or request URL. The current currency key is client-visible. Before the next release, either confirm that it is a deliberately public, narrowly restricted key with quotas, replace the provider with a suitable keyless service, or approve a server proxy. Since the provider and restrictions were not inspected, this risk remains unresolved.
- Keep Cloudinary API secrets, signing secrets, service-account credentials, and signing keys in a trusted server/managed secret store only. Do not put them in Expo public variables, source files, generated plans, or logs.
- Validate the selected environment at build time without printing values. Include a safe project/environment label in diagnostics, not credentials.
- This phase did not read `.env.local`, alter secrets, or configure staging/production resources.

## Decision 4: account deletion, retention, and replay tombstones

There is no verified legal or owner-approved financial-record retention policy. The following decisions are required before promising account deletion:

- **Interim policy:** do not promise self-service deletion or onboard real-user financial/receipt data until the owner approves a deletion and retention workflow. For an exceptional request, suspend access and escalate for a separately approved owner-verified process; do not manually delete records or tombstones ad hoc.
- Require recent authentication for deletion requests and invalidate sessions promptly.
- Use a trusted, resumable deletion workflow for profile, wallets, transactions, and owned receipt assets; never use an unbounded client batch.
- Define whether transaction history is deleted immediately, retained for a specified legal/accounting period, or exported to the user first. The product owner must approve the jurisdiction-specific policy.
- Current `financialOperationTombstones/{transactionId}` documents retain only owner UID and transaction ID indefinitely. They cannot be removed by a client because they prevent same-ID transaction replay. The UID remains linkable data; indefinite retention is not automatically compatible with an account-erasure promise.
- Do not remove tombstones while an account can still authenticate as the same UID. A future deletion design must preserve replay protection, for example through a server-owned idempotency ledger with a documented retention window and permanent account-revocation marker. Any transformation of existing tombstones requires a separately reviewed rules/service migration; do not weaken the current rules ad hoc.
- Receipt deletion must be owner-verified and auditable. Orphan cleanup is report-only until a separately approved deletion run.

**Approval needed:** retention duration, deletion scope, receipt retention, and how replay protection interacts with account erasure. No account or asset deletion was performed.

## Decision 5: privacy-preserving operational monitoring

For the pilot, prefer a minimal crash reporter and aggregate operation outcomes over a new analytics platform. Firebase Crashlytics is a candidate because the app already uses Firebase; Expo/native integration and account/cost requirements must be verified before installation. No monitoring dependency or paid service was added.

Telemetry may include app version, platform/OS, coarse operation (`create`, `edit`, `delete`, `upload`), outcome category, error code, and a random correlation ID. It must not include amount, balance, currency value, transaction/wallet/receipt ID, receipt URL/image/content, UID, email, auth token, provider key, full request URL, or raw exception/request payload. Scrub Crashlytics breadcrumbs and user identifiers, set retention/access controls, and provide appropriate privacy disclosure.

Integrity monitoring should compare aggregates/counts using an approved read-only export or trusted scheduled job; alert only on mismatch counts and opaque internal references. Keep per-account monetary differences in an access-controlled operational report, not general telemetry. A production scheduled job would require explicit backend/cost approval.

## Decisions requiring owner approval

1. Whether receipt uploads and private delivery should use signed Cloudinary requests, a proxy, or another private storage path.
2. Whether the currency service can use a restricted public key, a keyless provider, or an approved proxy; the current client key must not be treated as secret.
3. Whether and when to move financial mutations to a trusted backend.
4. Account deletion scope, tombstone retention, and financial/receipt retention period.
5. Crash-reporting provider, privacy disclosure, data retention, and any paid plan.
6. Deployment of Firestore rules/indexes, any Functions/Cloud Run service, and external Android build/distribution.

## Phase 2F.4 security boundary

Auth is authoritative for email, verification and provider metadata. Owner-editable profile fields convey no privilege. A future production security review should separately restrict profile document fields and validate the profile schema in rules with compatibility tests. Keep recovery testing on demo-finote-lab only. A reset request does not prove delivery. Emulator action links are sensitive. Do not copy logs or action codes into reports.

No trusted deletion or full account backup exists. Identity deletion alone would leave records and replay evidence. Before implementing deletion require reauthentication, ownership checks, complete inventory, approved retention, trusted idempotent execution, recovery or cancellation policy, verified completion and restricted audit evidence. No deletion operation is introduced. See [account verification](phase-2f4-profile-account-security.md).
