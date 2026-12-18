# Transaction workflow

Phase 2F.4 closed locally. See [final R5 acceptance and outstanding gates](phase-2f4-r5-motion.md) for the current decision. Earlier acceptance and authorization notes below are historical. Production NO-GO.

## Phase 2F.4-R2

The amount field has one focus frame and display-size tabular digits. Wallet, category, date and note share a selection group. The wallet label suppresses duplicate trailing ISO text while keeping explicit currency and exact digits. Receipt limitations stay visible. Same native input, save footer, preselection, acknowledgement, draft gate and controlled two or four actions. Phone scroll counts pending. See [R2 investigation and physical checklist](phase-2f4-r2-material-privacy-refinement.md).

The initiating type and current date remain defaults. Enter the decimal amount with the native decimal keyboard for accessibility, paste and existing exact parsing. Confirm currency and wallet, select an expense category and save. Note expands on request and opens for existing text. Existing receipts are retained. Public uploads remain unavailable. Same UTC conversion, mutation service, stable ID, revision, exit gate, pending protection and acknowledgement. No reporting, arithmetic, rules, indexes or service changes.

utils/transaction-defaults.ts keeps only volatile last-account hints. A sole eligible wallet can be suggested. Otherwise only remember an acknowledged creation for the matching owner, ID and currency. Reject untrusted provenance, malformed amount and unsupported currency. Missing remembered wallet requires selection. Revalidate at submit. The service remains authoritative for balance, currency, overdraft, revision and replay. Sort session category counts without preselecting. Clear category when switching types.

## Controlled comparison

Ran two temporary renderer comparisons against the original transaction route from 6c1c416 and two retained tests in tests/account-ui.test.mjs. Simulated 320 dp, font scale 2, one confirmed owned INR wallet, first expense category Food, amount 0.29, default date, no note. Count one amount field interaction, each picker open and choice, then submission. Original input is a mocked editable host with one assumed focus action. New input runs its focus handler. Excludes opening the route, typing, keyboard dismissal and scrolling.

| Flow | Original actions | Revised actions |
| --- | ---: | ---: |
| Income | 4 | 2 |
| Expense | 6 | 4 |

Two wallet interactions removed when already selected. Multiple eligible wallets without a hint still require explicit choice. Renderers have no physical viewport or keyboard layout. No measured physical scroll count or elapsed-time claim. On OnePlus record actual taps and scroll gestures for both types with the same data, normal text, default keyboard and portrait. Repeat with large text and landscape. Log any clipped field, picker or Save action. Compare with an available prior synthetic build only, without reverting the worktree.
