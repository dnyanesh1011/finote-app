> Historical verification notes. Superseded by [the single-command lab](phase-2e-acceptance.md). Do not use the old normal-startup procedure for acceptance.

# Phase 2E | OnePlus 15R acceptance

**Partial physical acceptance, 2026-12-17.** The developer reports successful OnePlus 15R startup over Wi-Fi, working four-tab navigation and synthetic navigation, no recurrence of the CustomTabs hook error, and authenticated startup with Profile accessible from More. These observations predate the stabilization edits. No isolated mobile Firebase environment was established here. Use only synthetic previews for the retest.

## Stabilization retest

The original unavailable displays protected unconfirmed records. The missing Home card was a separate presentation defect. The original floating bar could cover content because its actual height was independent of hard-coded list padding. Home now explains missing totals and links to Wallet. The rounded bar now occupies normal navigator space. Its safe area and scaled text determine the reserved height. Recheck on the phone before accepting.

1. Run the tabs command below. Check the last Home transaction, last Wallet card and history item, last Statistics transaction and last Settings item. Scroll to the end, activate the final control when interactive, then return. Confirm no content behind the bar. Repeat with largest text, TalkBack and both Android navigation modes where available.
2. Stop Metro. In the same PowerShell session run the following pair for historical fixtures. Verify Total balance, Balance unavailable, an explanation and Review wallets. No fabricated zero or currency should appear on the balance. Review wallets should open Wallet with an unconfirmed Archive. Transactions should show unconfirmed currency. No migration or write should occur.

~~~powershell
$env:EXPO_PUBLIC_LEDGER_CASE='legacy'
pnpm.cmd exec expo start --go --lan --clear --max-workers 2
~~~

3. Repeat with 'empty' for wallet creation guidance. Restore 'mixed' and confirm verified totals, then repeat with 1000 rows. The standalone dashboard explains how to use tabs for Wallet navigation.
4. Complete outstanding motion, accessibility, overlay, keyboard, CSV, account switching and chart checks below. The white native alert and duplicated More shortcuts are deferred presentation work. Review password and form behavior only under the isolated procedure. See [2F plan](phase-2f-roadmap.md).
5. Do not retry the reported financial denial on real records. Capture only a sanitized synthetic reproducer with operation, input and prior/resulting totals, schema version, currency presence, owner match, authentication state, emulator rules revision and error code. Keep real identifiers, balances and secrets out of reports.

## Device environment

This procedure replaces earlier USB instructions. Use Expo Go over a trusted private Wi-Fi LAN. Expo SDK stays at 54.0.38. [Expo's SDK 54 Android page](https://expo.dev/go?device=true&platform=android&sdkVersion=54) lists Expo Go 54.0.8 for manual installation. Check the phone's installed version and SDK support first. If incompatible, log the error and defer. Do not change the project SDK or system configuration.

## Synthetic visual testing

Use a dedicated PowerShell window. These settings apply only to that session. The 4096 MB Node heap and two Metro workers are the developer's successful workaround for Zone Allocation failure. The browser mapping data notice is nonfatal.

~~~powershell
Set-Location X:\finote-app
$env:EXPO_NO_DOTENV='1'
$env:EXPO_NO_TELEMETRY='1'
$env:NODE_OPTIONS='--max-old-space-size=4096'
$env:EXPO_PUBLIC_DASHBOARD_ROWS='100'
$env:EXPO_PUBLIC_LEDGER_CASE='mixed'
$env:EXPO_PUBLIC_UI_PREVIEW='tabs'
pnpm.cmd exec expo start --go --lan --clear --max-workers 2
~~~

Scan Metro's QR in Expo Go on the same LAN. If QR scanning fails, enter the exact exp LAN URL printed by Metro. Check for a guest network or client isolation if unreachable. Do not expose Metro publicly. Expect FINOTE / SAMPLE and four tabs. If you see sign-in or a real identity, stop immediately and check the flag and QR. Never use an unflagged launch as a preview fallback. Stop Metro with Ctrl+C before **each** new pair of commands and rescan. Close the window when finished.

~~~powershell
$env:EXPO_PUBLIC_UI_PREVIEW='1'
pnpm.cmd exec expo start --go --lan --clear --max-workers 2

$env:EXPO_PUBLIC_UI_PREVIEW='dashboard'
pnpm.cmd exec expo start --go --lan --clear --max-workers 2

$env:EXPO_PUBLIC_UI_PREVIEW='ledger'
pnpm.cmd exec expo start --go --lan --clear --max-workers 2

$env:EXPO_PUBLIC_UI_PREVIEW='account'
pnpm.cmd exec expo start --go --lan --clear --max-workers 2
~~~

Before any restart choose EXPO_PUBLIC_DASHBOARD_ROWS as '0', '10', '100' or '1000'. Invalid counts default to 10. The showcase has fixed examples. For Home set $env:EXPO_PUBLIC_LEDGER_CASE='recover' to show loading, then failure after 1.2 seconds. Retry must show content. Ledger cases are 'mixed', 'empty', 'negative' and 'zero-income'. Return to 'mixed' for the regular checks. Activity is synthetic, dated December 2026. Settings use preview-only local keys shared across previews.

## Device checklist

Record pass, fail or blocked for each row. Repeat with app motion on and off. Run rapid sequences ten times, with at least one finger drag off the target and release. Do not use real financial data or secrets.

| Surface | Action and expected result |
| --- | --- |
| Startup and tabs | Cold open tabs twice. No invalid hook call, blank screen or global motion override warning. Cycle Home, Statistics, Wallet and More rapidly. One selected icon and accessible tab at a time, safe bottom inset, no stuck scale or lost taps. More in this harness opens Settings directly. Back returns to Home from other tabs. |
| Home | Toggle privacy twice immediately. Amounts vanish visually and from accessibility labels, then return. Try both quick actions (alerts only), scroll 1000 rows end to end, tap an item and verify only its sample description changes. Check 0 rows and recover mode. Watch for recycled labels, repeated entrances or scroll jumps. |
| Wallet | Select Everyday and Studio, return with All wallets. Check independent currencies, Reserve's long balance, Archive's exclusion, empty and hidden states. Edit and create are stubs. Native wallet-detail Back requires the isolated route check below. |
| Statistics | Switch weekly, monthly and yearly, filter by currency and wallet, select consecutive bars. Expect matching UTC dates, labels, selected amounts and no residual series. Hide amounts to remove chart data. Check zero income and negative net separately. |
| Showcase | Open both activity sheets and the note modal. Dismiss using Close, backdrop and Android Back. Run Loading, Empty and Error then Try again. Type a long note and check validation. No overlay remains after rapid reopening. |
| Account | Start as Sam. Edit a sample name, change theme, grouping, motion, haptics and privacy. Reload to check preference persistence. Names are session only. Cancel sign-out, then confirm to switch to Alex with empty search. Check separate masking and switch back. Password, wallet and report links here are stubs. |
| Utilities | Search Example, dismiss keyboard by dragging and Back, load older 50-row pages. Try invalid then valid loan and split inputs. New input clears old output. Rates use synthetic USD, stale INR and failed EUR. Retry, then switch back to USD. No stale response should replace another selection. |
| CSV | In account as Sam choose 100 records and Export transactions. Enter 2026-12-01 through 2026-12-31. Cancel once. Then confirm and select a new private local subfolder in Android Files. Never select cloud storage. Expect 100 sample rows plus header in a Finote file. Inspect locally as text. Check empty dates, invalid dates and cancellation. Hidden amounts remain in CSV. Remove only your own test file afterward. |
| Accessibility | Use TalkBack and the largest practical font and display size. Verify reading order, tab state, radio choices, 48 dp targets, wrapping, alerts and masked amounts. Dismiss a Numbers or Currency picker and confirm focus returns to the opener. Check the keyboard never conceals an unreachable action. Restore original device preferences. |
| Motion | With normal system settings, check pressed opacity, short spring return, subtle tab and result transitions. App Reduce motion removes movement while retaining color and selected state. App haptics remain independent. Disable haptics and verify silence. System motion restriction must win even with app reduction off. Test changes during a press, with a reload and after returning from background. |

## Isolated functional verification

Use a separate PowerShell window for the local demo project. This exercises financial operations, ownership, replay and rule tests without involving the phone.

~~~powershell
Set-Location X:\finote-app
$env:EXPO_NO_DOTENV='1'
$env:CI='1'
$env:XDG_CONFIG_HOME=Join-Path $env:TEMP 'finote-demo-config'
pnpm.cmd test:emulator
~~~

## Normal startup and financial routes (conditional)

The synthetic navigator verifies the callback contract but bypasses Router and authentication. The CLI suite does not redirect the mobile Firebase client. EXPO_NO_DOTENV alone cannot guarantee isolation. **Defer this section until the mobile client is independently configured and verified for isolated Auth and local Firestore emulators with synthetic accounts, no production endpoint or external uploads.** Do not load local environment files. No new backend configuration was made.

Only in that verified environment, use a clean PowerShell session with the isolated settings already supplied and no preview flag.

~~~powershell
Set-Location X:\finote-app
$env:EXPO_NO_DOTENV='1'
$env:NODE_OPTIONS='--max-old-space-size=4096'
if ($env:EXPO_PUBLIC_UI_PREVIEW) { throw 'Use a dedicated isolated app shell' }
pnpm.cmd exec expo start --go --lan --clear --max-workers 2
~~~

1. Open Expo Go, sign in with a synthetic account and confirm Router mounts all tabs without the hook error. Test Android Back from wallet detail, nested settings, search and modal routes. Check keyboard, cancellation and TalkBack focus.
2. Create an empty test wallet without an image, edit its name, confirm fixed currency. Add income 10.00 and expense 2.00. Double tap submit. Expect one of each and 8.00 balance. Edit expense to 3.00, expect 7.00. Reject an overdraw and nonempty wallet deletion. Cancel then confirm transaction deletion, verify reversal. Delete the wallet only after verified empty history.
3. Dismiss during a delayed save and switch users. No delayed alert or navigation may affect the new screen. Confirm actual persisted outcome in the emulator before retrying. Verify logout removes prior data and listener activity.

## Evidence to return

Record device, OS, Expo Go and SDK versions, preview, row count, case, theme, accessibility settings, steps, expected and observed behavior, reproducibility and a sanitized stack or synthetic recording. Omit credentials, financial content and private URLs. Separate subjective stalls, blank frames and touch delays from Metro's fixture first-draw log. Expo Go includes development overhead. Neither mocks nor these observations establish release FPS, CPU/GPU use, native memory or startup performance.
