# Wallet and Statistics · Phase 2C

The Phase 2C chart descriptions below are historical. See [current Statistics](development-status.md) and use the [single-command Expo Go lab](phase-2e-acceptance.md) for current testing.

## Checkpoint and focused review

daedcd7 records 21 reviewed Phase 2B files on cd1476a. The committed tree matched the staged tree, with a clean worktree afterward. Credentials, environment files, exports, inventories, backups and generated bundles were excluded. No remote push. Phase 2C was subsequently committed as 7f78d19.

| Before | Phase 2C decision |
| --- | --- |
| Home, Wallet and the transaction form subscribed to the same wallet list. | One WalletProvider inside AuthProvider shares the UID and creation-date query. Its result changes with query identity and is cleared on logout. |
| Fixed balance height, legacy USD fallback and index-delayed wallet rows | Wallets uses the Home summary helper, explicit v2 currencies, flexible cards, a hide control and spring presses. A single FlashList owns each overview and detail. |
| Wallet taps opened the form directly. | Details use the indexed UID + walletId query only while focused. Sort the selected history descending locally. Editing uses the live wallet ID and existing wallet services. New wallets require explicit currency. Existing currencies are read-only. Verified-empty deletion remains service enforced. |
| Statistics used one-shot fetches, rejected mixed datasets and nested FlashList in ScrollView. | A focused date-range listener uses the existing UID/date index. Partition confirmed records before calling the existing UTC grouper. Currency and wallet filtering are local. One FlashList contains a report header and memoized Home activity rows. |
| Gifted Charts used fixed label widths and positive minimum bar heights. | Paired native horizontal bars share a zero-to-maximum scale. Zero stays zero. Wrapping date labels, selected amounts and TalkBack labels avoid fixed axis gutters and color-only meaning. No new dependency. |
| Repeated Intl validation, per-row animations and possible stale callbacks | Validate each distinct currency once per grouping. Animate panel entrance, selection and layout with system motion settings. Ignore callbacks after cleanup. No animated values enter totals. |

Only canonical matching owner, wallet and transaction currency records contribute to Statistics. Exclusions are counted. Missing, unconfirmed or unsupported currency never falls back to USD in these views. History still exposes unconfirmed rows for review. Separate currency groups have separate totals. Net is income less expenses in safe minor units. Savings is net divided by income, shown only for positive income and nonnegative net. Near-zero and near-100% rounding is labeled explicitly. Category bars use total expenses as denominator.

No extra period reads for comparisons. The preceding seven days or twelve months would extend the active query. Yearly history can contain earlier years, but comparing a partial current year with a full prior year would need an agreed cutoff. Deferred. Yearly and wallet history can still read a full matching history. Measure costs before expanding the pilot. No production limits or indexes changed.

## Reporting time

Home, Wallet history and Statistics use UTC dates. Weekly covers today and six earlier UTC days. Monthly spans the current UTC calendar month plus eleven earlier months. Yearly spans January of the earliest matching year through December of the current year. Ends are exclusive at the following midnight, month or year. This includes future-dated records inside the current calendar month or year, as before. Statistics refreshes its clock at UTC midnight and on app resume.

| Local wall clock | UTC instant | Displayed day |
| --- | --- | --- |
| Kolkata, Jan 1 2027 at 00:00 | Dec 31 2026 at 18:30 | Dec 31 2026 |
| Kolkata, Jan 1 2027 at 05:30 | Jan 1 2027 at 00:00 | Jan 1 2027 |
| Los Angeles, Dec 31 2026 at 16:00 PST | Jan 1 2027 at 00:00 | Jan 1 2027 |

Date-picker entries intentionally store the chosen calendar day at UTC midnight. The table describes actual instants. No timezone change was made. A future optional local-time detail could show the device-local instant beneath the UTC day for timestamped events while retaining UTC grouping. Require approval and a way to distinguish date-only entries before introducing it.

## Local measurements

Run `pnpm.cmd exec vitest run tests/analytics tests/ledger --reporter=verbose --disableConsoleIntercept` in PowerShell. A single Windows Node run measured the following milliseconds. Timing varies with warmup and concurrent work.

| Synthetic rows | Wallet summary, one history and grouped weekly reports | Mock React render of both screens |
| ---: | ---: | ---: |
| 0 | 2.00 | 44.38 |
| 10 | 9.25 | 38.13 |
| 100 | 3.93 | 54.57 |
| 1,000 | 6.70 | 45.36 |

The render uses React static markup with mocked native hosts, 320 dp width, 2× font scale, both headers and up to ten rows per list. It includes its own data preparation. These measurements do not establish native rendering time, clipping, memory, GPU performance or FPS. Lifecycle tests simulate period, wallet, account and focus changes. Presentation tests check chart semantics, empty/loading/error states and unconfirmed wallets. Shared tests cover contrast and reduced motion. Device inspection is pending.

## Android verification

Use a dedicated PowerShell session, a test phone with USB debugging and SDK 54-compatible Expo Go. The preview bypasses Auth, Firestore, real image selection and writes. Form and edit actions are stubs.

```powershell
adb devices
adb reverse tcp:8081 tcp:8081
$env:EXPO_NO_DOTENV='1'
$env:EXPO_PUBLIC_UI_PREVIEW='ledger'
$env:EXPO_PUBLIC_DASHBOARD_ROWS='1000'
$env:EXPO_PUBLIC_LEDGER_CASE='mixed'
pnpm.cmd exec expo start --go --localhost --port 8081 --clear
```

In another shell run `adb shell am start -a android.intent.action.VIEW -d exp://127.0.0.1:8081 host.exp.exponent`. Restart Metro for row counts 0, 10, 100 and 1000. Cases are mixed, empty (zero wallets), zero-income and negative. The synthetic reference date is Dec 16 2026 UTC.

1. Inspect both themes on compact and large displays. Toggle visibility, inspect Reserve's long amount, open Archive and confirm amounts are unconfirmed. Check wallet history headings, back navigation and rapid scroll recycling.
2. Change periods, currencies, wallet filters and selected bars. Check that dates and exact amounts wrap at 200% text, zero bars disappear, negative net remains signed and undefined rates are omitted.
3. Use TalkBack to check reading order, selected radio states, chart dates and exact income/expense pairs, button labels and hidden balances. Check 48 dp controls with Accessibility Scanner. Enable Remove animations and reload. Verify feedback without motion.
4. Run the [Home device procedure](dashboard-verification.md#physical-android-procedure--pending) for gfxinfo, PSS and frame traces on both screens. Use the ledger preview flag throughout. Verify actual form save, delete restrictions and account changes only in an isolated emulator-connected app session. Close Metro and remove the test port mapping afterward.

Local Android export checks use the ledger flag for development only. In a fresh shell with EXPO_NO_DOTENV=1 run `pnpm.cmd exec expo export --platform android --output-dir .expo/ledger-prod` for Hermes. Inspect the bundle for production labels and absence of preview launchers and fixture markers. Do not submit these local exports.
