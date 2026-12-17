# Offline financial export, migration, and restoration runbook

The approved H2 and H4 containments apply during recovery. Verify complete inventory, opening evidence and per-record currency provenance before restoring financial operations. Never assign a default currency or enable client hard deletion. Synthetic acceptance does not authorize live migration.

See [local acceptance and containment decisions](phase-2f0-remediation.md). Production remains NO-GO.

## Safety boundary

`scripts/plan-money-migration.mjs` is an offline JSON planner. It does not import Firebase, read environment variables, connect to a project, write to Firestore, or deploy anything. It accepts a source export, a byte-identical backup copy, and an optional owner-currency approval manifest. Dry-run is the default. `--output` writes a **new local candidate JSON file only** after all checks pass; it is not a production migration.

Never put financial exports, backups, approval manifests, or candidate artifacts in the repository. Keep them in an access-controlled encrypted location. Do not run this procedure on a production export until access and export are explicitly authorized.

## Current planner boundary

The CLI reads source and backup files as bytes. Programmatic callers pass { sourceText, backupText, approvals } to createMoneyMigrationPlan. Detached parsed objects and verification receipts are rejected. Verify export authenticity separately. A matching checksum proves byte identity only. Version 2 approvals still require a source digest and transaction-level evidence. Review each schema, monetary representation, currency, opening and ledger result. An opening_required result blocks clearance. Unmarked v2 records require provenance review outside the automatic planner. Never hand-edit an origin to force readiness. Candidates remain offline and cannot authorize live changes.

## Input and currency confirmation

The source must be JSON with `wallets` and `transactions` arrays. The backup must be an exact byte-for-byte copy of the source file; the planner verifies SHA-256 and wallet/transaction counts. It currently does not consume Firebase native backup archives or normalize separate collection exports.

Every historical record without canonical `moneyVersion: 2` requires explicit owner confirmation for its wallet dataset, even if a legacy record contains a `currencyCode` that may have been automatically defaulted. The planner identifies each legacy wallet and transaction requiring confirmation. It never substitutes USD or INR.

Approval manifest example (placeholder values only):

```json
{
  "version": 2,
  "sourceSha256": "<verified-source-file-sha256>",
  "wallets": {
    "<wallet-document-id>": {
      "ownerUid": "<confirmed-owner-uid>",
      "currencyCode": "<owner-confirmed-supported-code>",
      "transactionCurrencies": {
        "<legacy-transaction-id>": "<independently-confirmed-code>"
      },
      "approvedAt": "<ISO-8601-confirmation-time>",
      "approvalReference": "<auditable-owner-approval-reference>"
    }
  }
}
```

Version 1 wallet-only approvals no longer authorize a plan. Bind evidence to the verified source checksum. Include every legacy transaction ID once under its wallet. An empty map is appropriate only with no legacy transactions. Require an independently verified opening balance and matching currency evidence per record. Never copy a wallet code across unverified rows.

`ownerUid` must match the wallet owner in the export. If the owner explicitly confirms that a legacy stored currency code is wrong, set `"overrideStoredCurrency": true` in that wallet approval entry. Conflicting stored currencies between transactions and their wallet, ownership mismatches, malformed records, duplicate IDs, unsupported versions/currencies, fractional legacy major-unit values, or reconciliation differences remain blockers for manual review; the planner will not repair aggregates.

The planner validates that approval metadata matches the exported wallet owner; it cannot authenticate that the owner actually gave consent. Keep the approval evidence referenced by `approvalReference` in an approved, access-controlled system. Do not treat a syntactically valid manifest as proof by itself.

## Dry-run procedure

1. Obtain the source and separate backup through an approved procedure. Record the source origin, export time, independent backup location, access owner, and approval reference outside the application logs.
2. Ensure the source and backup are exact copies and keep both read-only.
3. Run a dry plan without approvals first to enumerate records requiring currency confirmation:

   ```powershell
   node .\scripts\plan-money-migration.mjs `
     --source "D:\secure\finote\source-export.json" `
     --backup "D:\secure\finote\source-backup.json" `
     --report "D:\secure\finote\currency-review-report.json"
   ```

   A blocked exit is expected when approvals are absent or the data is inconsistent. The report contains SHA-256 checksums, raw record counts, confirmation targets, blocking reasons, and before/after reconciliation summaries. It does not include full source documents.
4. Obtain owner approval for each legacy wallet mapping using a separately secured approval manifest. Do not infer a currency from display symbols, locale, exchange rates, neighboring records, or application defaults.
5. Rerun with approvals and a new output path:

   ```powershell
   node .\scripts\plan-money-migration.mjs `
     --source "D:\secure\finote\source-export.json" `
     --backup "D:\secure\finote\source-backup.json" `
     --approvals "D:\secure\finote\approved-wallet-currencies.json" `
     --report "D:\secure\finote\migration-plan-report.json" `
     --output "D:\secure\finote\candidate-v2.json"
   ```

   The command refuses to overwrite an existing report or candidate path. It writes no candidate unless backup, schema, owner/currency, version, and reconciliation checks pass.
6. Independently inspect counts, hashes, currency approvals, rejected-record reasons, and source/planned reconciliation. Verify compatibility major-unit fields are unchanged and v2 minor-unit fields match exactly. Repeat the same plan and compare reports/artifact hashes for determinism. Rerun the planner using the candidate as both source and backup to confirm v2 is an idempotent no-op.
7. Preserve the source and backup. A candidate is not an instruction to apply changes. Production migration requires a separate approved runbook, reviewed implementation, change window, before/after evidence, and rollback approval.

The tool's `migration:plan` package script is a convenience wrapper; direct `node` invocation above avoids any need to source app environment files.

The current implementation parses the complete JSON source and backup in memory. Use it only for exports that fit comfortably in the approved operator workstation's memory; larger exports require a separately reviewed streaming design.

## Backup verification and restoration

- The planner reports the SHA-256 checksum of the exact source and backup bytes, verifies equality, and compares wallet and transaction array counts. Equal hashes establish byte equality for those local files; they do **not** prove that the original export was complete, that the backup storage is durable, or that a Firebase restore will succeed.
- Keep a separate checksum manifest and verify it through an independent trusted channel. Do not store backups or checksums in Git.
- Before any production migration is considered, rehearse a restore into an isolated non-production Firebase project using the organization-approved Firebase export/restore process. Confirm identity, record counts, representative ownership, indexes/rules, and authentication boundaries. This repository planner deliberately does not implement a Firebase restore command.
- Synthetic tests exercise `restoreVerifiedBackup` against a fixture and verify exact hash/count checks and restored object equality. This is a unit-level restoration simulation, not a Firebase backup/restore rehearsal.
- If hashes or counts do not match, stop. Do not repair the backup in place. Obtain a fresh source/backup pair and investigate provenance.

## Migration and rollback constraints

The candidate adds `moneyVersion: 2`, integer minor-unit fields, and owner-approved currency codes while preserving existing major-unit fields. It does not alter wallet balances, totals, transaction history, or opening balances. No automatic repair is performed. Existing reconciliation differences must be investigated separately with the owner.

No live export, backup, migration, restore, or reconciliation write has been performed for Phase 1D. Before an eventual production change, require explicit approval, backup restoration rehearsal, migration code review, a no-write dry run, exact affected counts, a cutover plan, an immutable rollback artifact, and verification of writes made since the backup.
