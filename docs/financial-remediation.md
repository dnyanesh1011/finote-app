# Phase 2F.0 | Local financial remediation

The following is the Phase 2F.0 acceptance record. [Phase 2F.0-R](phase-2f0-remediation.md) supersedes its deletion policy, provenance, revision and offline input contracts. Prior physical evidence remains valid for the tested version.

## Decimal compatibility

The modal previously coerced each keystroke to Number and stripped negative signs and extra separators. Preserve a draft until submission and validate decimal syntax and round-trip cents. The service validates the supported currency list and explicit digit registry shared with the offline planner. Node Intl defaults to zero display decimals for PKR here. This is unsuitable for storage validation. PKR retains two digits in the existing v2 contract (see [currency reference](https://docs.adyen.com/development-resources/currency-codes/)). All 20 enabled currencies use two places. Unsupported precision and other currencies are rejected.

Wallet and transaction moneyVersion 2 keep safe integer minor units as authority. The SDK serializes whole numbers as integers and fractional major projections as doubles. validTransaction and walletFinancialUpdateMatches used reverse multiplication (0.29 * 100 yields 28.999999999999996), including unchanged expense totals on unrelated income. Rules now require exact forward equality to minor / 100.0, matching minorUnitsToMajor. No tolerance or schema rewrite. Below 2^46 major units binary64 spacing stays below one cent. The write ceiling is 7,036,874,417,766,399 minor units. Larger existing values require review. Integer balance, income, expenses and count deltas remain atomic.

Require confirmed v2 before financial edits and reversals. Check both wallets for movement, owner and currency, and retain replay tombstones. Deletion requires zero known count, balance and totals. Never infer an opening amount from a mismatch. Freeze inconsistent data and use the offline reconciliation report with independent opening evidence.

## Historical confirmation

Ordinary clients cannot convert historical financial data. The only executor is the synthetic Historical scenario. The control server checks its exact demo project and loopback endpoints, LAN session, Auth emulator lookup against the current seeded UID and email, and a fresh review ID. Each of the three selections must agree and be supported. Cancellation sends no write. Review requires the exact seed versions, known zero opening, complete two-row inventory and matching totals. A single conditional commit adds v2 projections and count in place plus a create-only, client-inaccessible audit document with actor, timestamp, original evidence, selection and source versions. The wallet ID is the idempotency key. Same-choice replay returns the receipt. A different currency is rejected.

The emulator import credential and unsigned local identities are for a trusted synthetic LAN only. Never expose this adapter to production. No live reconciliation path is enabled. Arbitrary histories need independent evidence for every record, full inventory, verified opening, owner consent, restore rehearsal and a separately reviewed trusted executor. Previously defaulted USD records cannot be identified reliably by currency alone. Quarantine suspected records for review.

Initial emulator checks passed 38 financial tests and all seven lab scenarios including historical owner, conflicts, replay and inaccessible audit writes.

## Lifecycle and offline evidence

The planner now requires manifest v2 with the verified export hash and a per-wallet transactionCurrencies map. Reject missing, conflicting, unsupported, stale and unexpected evidence, including an unknown opening. Only plan in memory with synthetic data. See the [runbook](backup-restoration-runbook.md). Earlier wallet-only manifests must be reviewed again. No financial schema upgrade or live data change.

New wallets start at zero. Edits reverse the stored effect before applying the new effect. Cross-wallet moves must change both wallets and keep currency fixed. A retry may reuse an existing submission only with matching financial and descriptive fields. Check history after an interrupted response before initiating another submission. A denied change must never be retried with a different currency to force acceptance.

## Local verification

150/150 passed across 24 files, including the original 137 cases with corrected expectations and explicit v2 fixtures where financial operations should succeed. New coverage includes a thousand deterministic conversions, 20 supported codes, invalid precision, large amounts and overflow, competing expenses, replay after a lost acknowledgement, movement with stale markers, tampered paired writes, anonymous and foreign access, per-row evidence, review cancellation and account changes. The seven-scenario Auth/Firestore integration check additionally verified original record identity, read-only review, repeated confirmation, reset, stale snapshot refusal and audit protection. Expected denials appear in the emulator log.

Default ports 8080 and 9099 were occupied. Existing listeners were left untouched. Ignored copies under .expo/integrity used Firestore 18080, Auth 19099, websocket 19150, hub 14400, logging 14500, control 19188 and relays 19199/18180. Rules matched the repository byte for byte. Commands executed from the repository with EXPO_NO_DOTENV=1, CI=1 and Expo telemetry off included the following.

~~~powershell
pnpm.cmd exec firebase emulators:exec --config .expo/integrity/firebase.json --only firestore --project demo-finote "pnpm exec vitest run"
pnpm.cmd exec firebase emulators:exec --config .expo/integrity/firebase.json --only auth,firestore --project demo-finote-lab "node X:/finote-app/.expo/integrity/scripts/serve-lab.mjs --check"
pnpm.cmd typecheck
pnpm.cmd exec eslint . --max-warnings 0
pnpm.cmd exec expo install --check
npx.cmd --yes expo-doctor --verbose
pnpm.cmd exec expo export --platform android --dev --no-bytecode --output-dir .expo/integrity-dev --max-workers 2
pnpm.cmd exec expo export --platform android --output-dir .expo/integrity-prod --max-workers 2
git diff --check
git diff --cached --check
git ls-files --others --exclude-standard
~~~

Git whitespace checks passed for tracked, staged and all six new files. TypeScript and strict lint passed. Expo dependencies compatible, Doctor 18/18. Both exports passed with dummy lab host and session flags supplied. Byte scan found all 35 development markers including review and confirmation controls, zero in production Hermes, and recovery labels in both. These exports do not verify a signed native build. The temporary verification copies are ignored. For a clean checkout with free ports use pnpm.cmd test:emulator followed by pnpm.cmd lab:check.

## Expo Go acceptance | 16/16 PASS

The user verified all functional checks on the OnePlus 15R in Expo Go over the unified LAN lab. Decimal financial lifecycle passed 7/7, historical currency reconciliation 7/7 and account and currency isolation 2/2.

The A2 discrepancy came from entering 0.96 instead of 0.29. It was an input error. The additional check started at INR 20,001.25. An exact INR 0.29 expense produced INR 20,000.96. Deletion restored INR 20,001.25. Unsupported precision and overdraft attempts were rejected without changing the final balance. These confirmations are included in the reported 16/16 total.

### Reference scenarios

Use only a trusted private LAN. Stop the previous lab in its terminal with Ctrl+C before starting the updated scripts and rules. Run **pnpm.cmd lab** once, scan the QR and confirm LOCAL LAB. Use synthetic scenarios only.

1. Empty. Create an INR wallet. Add income 1.25, then expense 0.29. Expect 0.96. Add 20000 income and expect 20000.96. Edit the expense to 0.57 for 20000.68. Delete it for 20001.25. Check Home, Wallet and Statistics for the same period. Try 0.001 and an overdraft. Neither should save.
2. Historical. Open Wallet, Phone pay. Check its currency is unconfirmed and an ordinary income cannot be saved. With balances visible, tap Review historical currency. Inspect opening 0, income 500, expense 25 and balance 475. Choose different codes for the two records to verify the block. Cancel and reopen.
3. For this synthetic example only, select INR independently for the wallet and each record. Review changes, confirm and verify the two original entries and 475 INR balance. Add 0.01 and 0.04 income for 475.05. Reopen the wallet and check for duplicates. If history changed after seeding, reset Historical in Tools and start again.
4. Mixed currencies. Verify totals remain separate. Switch accounts while reviewing and confirm no prior account details or pending confirmation carry over.

## Release gate

The [financial and rules review](phase-2f0-financial-review.md) records the nine original findings. See the [remediation status](phase-2f0-remediation.md). Physical acceptance remains complete. The developer approved H2 and H4 containment and the local checkpoint. Seven findings resolved, two contained and zero open locally. Independent external financial and security review remains mandatory. Production NO-GO. Phase 2F.1 requires separate authorization.

Production NO-GO. The source correction does not change deployed rules. Require review sign-off, release-build verification, a coordinated rules/client compatibility plan, historical investigation and reviewed backup/restore and reconciliation controls. No live deployment, repair, migration, checkpoint or Phase 2F.1 work is authorized here.
