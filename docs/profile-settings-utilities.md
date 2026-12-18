# Profile, Settings and Utilities · Phase 2D

Phase 2F.4 closed locally. See [final R5 acceptance and outstanding gates](phase-2f4-r5-motion.md) for the current decision. Earlier acceptance and authorization notes below are historical. Production NO-GO.

## Phase 2F.4-R3

More retains direct profile access and uses shared Settings security and privacy sections. Sign out uses the same confirmation and provider acknowledgement as Profile. Tools controls the optional feedback examples. PIN is unavailable. See [R3 findings](phase-2f4-r3-auth-navigation.md).

## Phase 2F.4-R | Historical remediation record

Settings now groups Appearance, Security, Privacy, Preferences and Support. Theme is edited only here. Strong biometric lock is per account and device. Get Help searches bundled articles offline. See [credential and device boundaries](authentication-security-architecture.md). Follow [remediation and physical checklist](phase-2f4-remediation.md).

## Phase 2F.4 | Current behavior

The [account implementation and verification record](phase-2f4-profile-account-security.md) supersedes earlier profile behavior below. Profile and More use local initials only. Registered email, current verification status and password linkage derive from Auth. Retry failed name loading on Profile. Save a validated name in the owner profile transaction. Changes to email and private photos remain unavailable. Sign-out requires confirmation. Password updates require reauthentication. Use signed-out Forgot password for recovery.

Settings distinguishes the account-specific financial mask from shared device settings. Export transactions identifies the signed-in account, describes the unencrypted local CSV and requires a private Android folder. No account backup or deletion. No changes to financial calculations or currency trust.

## Checkpoint and review

The 31 reviewed Phase 2C paths were committed locally as 7f78d19 on daedcd7. The staged tree matched the committed tree, and the worktree was clean afterward. No credentials, environment files, financial exports, backups, inventories or generated bundles were included. No push. Phase 2D is uncommitted.

| Finding | Implementation |
| --- | --- |
| Independent theme and balance state on three tabs, local-only settings toggle, fixed version string | Device appearance and account visibility contexts, Expo manifest version, system theme support and existing Inter components. |
| Notification and language entries lacked working destinations | English is the only existing language. Display it as information. No fake notification, privacy, help, biometric, account deletion or sync controls. |
| Profile editor used an unsigned Cloudinary preset and public delivery | Display existing approved-host HTTPS images with no image cache and fallback initials. Editing writes only the name. New profile upload and receipt selection are disabled. Existing public URLs still require a private delivery and retention decision. Wallet icons remain public-only. |
| Profile changes could trigger navigation and repeated profile fetches | Auth redirects follow UID and initialization. Update the matching local user after an owner-checked name write. No new auth or Firestore listeners. |
| Search subscribed to all history and nested a virtualized list | Fetch 50 newest owner-scoped dated documents on entry, then 50 per explicit request. Filter loaded notes, category, type, code and wallet name after 220 ms locally. Results state the loaded count. Require connectivity. Ignore late requests on account changes and unmount. |
| Exchange screen discarded provider time and accepted stale responses | Show source, target, provider time when unambiguous, retrieval time and stale warning after 24 hours. Unknown or implausible future timestamps are flagged. Abort obsolete requests, expire after 15 seconds and sanitize failures. The existing public client key still requires provider-side restrictions before release. |
| Loan, split and export were placeholders | Local calculators and an Android local CSV writer. No financial writes, conversions of stored data or settlement operations. |

## Preferences

Storage uses AsyncStorage. The device key finote.preferences.v1 contains only theme, haptics, reduceMotion and locale. The finote.hidden.v1 key is suffixed with the encoded account UID and stores one boolean. Logout removes the account from the active presentation. Sign-in restores its previous visibility. No credentials, tokens, financial data or profile contents are written by this provider.

The previous settings were session-only with no persisted schema to migrate. Unknown fields are dropped. Defaults follow system appearance, enable haptics, respect system motion restrictions and use currency-based English grouping. Alternative groupings are en-IN and en-US. Appearance hydrates before the route tree mounts. Amounts stay masked while identity-specific storage loads and on corrupt visibility data. A new account with no stored setting starts visible. Failed writes are surfaced in Settings. Device settings remain across accounts.

Home, Wallet, Statistics, More, Settings and utilities share appearance. The sun/moon shortcuts set an explicit device theme. Return to System in Settings. Hiding amounts masks list and summary money, accessibility amounts, calculator results and financial charts. It does not lock the app, redact free-text notes, hide editable inputs or sanitize exports. Dates and accounting remain UTC. Standard authentication and password forms retain their prior visual design.

## Calculations and export

The fixed-rate calculator computes monthly payments using the annual percentage divided by 1200. A zero rate divides principal by month count. Interest is total repayment less principal. Total uses the unrounded payment, so display rounding can differ from the final instalment. Inputs require positive two-decimal principal, nonnegative interest and 1–1,200 whole months. Calculations are estimates, exclude fees and reject totals above 10^14 minor units. Split supports 2–1,000 participants. The first remainder participants receive one extra minor unit. A final integer sum check verifies the original bill.

Export is a transaction statement, not a migration backup. It includes every matching dated transaction in the selected UTC date range, subject to successful server reads. The inclusive through date becomes the next midnight exclusive. The query excludes missing or non-timestamp dates. Wallet balances, profile fields, receipt URLs and owner UID are omitted. The existing stored code, version, UTC date, transaction and wallet IDs, textual notes, category, integer minor units and full decimal string are included. Unversioned or unsupported codes are flagged. No default currency is invented. Treat unconfirmed codes as unverified.

The owner is checked on every 250-row page and again before file creation and writing. Above 10,000 rows the operation stops without writing. Choose smaller periods. A multi-page read is not an atomic snapshot. Avoid concurrent edits. Duplicate IDs, unsupported versions and invalid amounts fail the export. CSV strings are quoted, internal quotes doubled and formula-like prefixes escaped with an apostrophe. Import identifiers and monetary columns as text to avoid spreadsheet coercion. An interrupted file write can leave an incomplete local file.

The project had no installed sharing integration. The existing Expo SDK 54 file-system module was declared directly at its installed version. Android Storage Access Framework accepts only local external-storage document folders. Cancel or choose a cloud provider and no query or write occurs. The file is unencrypted. Save to a private folder outside the repository. No upload or external sharing API is invoked.

## Physical Android gate

Windows checks found no adb executable on PATH or standard SDK paths and no Android device in the Windows device query. Ubuntu WSL had ADB at ~/tdrive-tools/android-sdk/platform-tools/adb. Its device list was empty. No native FPS, frame pacing, GPU, memory, TalkBack, system font, back-navigation or actual file-save result was measured.

Use Windows platform tools and a USB-debugging-enabled physical test phone with Expo Go compatible with SDK 54. Use a dedicated PowerShell window. If adb is already on PATH, omit the first line. Accept the device authorization prompt on the phone and verify its state is device.

```powershell
$env:Path = "$env:LOCALAPPDATA\Android\Sdk\platform-tools;$env:Path"
adb devices -l
adb reverse tcp:8081 tcp:8081
$env:EXPO_NO_DOTENV='1'
$env:EXPO_PUBLIC_UI_PREVIEW='account'
pnpm.cmd exec expo start --go --localhost --port 8081 --clear
```

In a second PowerShell window with the same platform tools on PATH run the following.

```powershell
adb shell am start -a android.intent.action.VIEW -d exp://127.0.0.1:8081 host.exp.exponent
adb shell dumpsys meminfo host.exp.exponent
adb shell dumpsys gfxinfo host.exp.exponent reset
```

1. Confirm Sam's sample identity. This root uses preview-prefixed preferences, synthetic transactions and no Auth or production provider requests. Password, sign-out and unrelated destinations are simulated. Export generates a fixed December 2026 statement in memory. No external storage write occurs.
2. Change theme, visibility, grouping, motion and haptics. Reload Metro and confirm persistence. Search and request older records. Try a name edit, zero-interest loan, 10.00 divided by three and invalid inputs. USD simulates a recent quote, INR a stale quote and EUR an error. Check retry and Android back.
3. Stop Metro with Ctrl+C. Repeat the launch with EXPO_PUBLIC_UI_PREVIEW set to dashboard and then ledger. Set EXPO_PUBLIC_DASHBOARD_ROWS to 0, 10, 100 and 1000 in successive runs. For ledger use EXPO_PUBLIC_LEDGER_CASE values mixed, empty, zero-income and negative. Keep dotenv disabled. Follow [Home device checks](dashboard-verification.md) and [Wallet and Statistics checks](wallet-statistics.md).
4. On each screen test both themes, landscape, 200% font, TalkBack focus order, control names, visibility, 48 dp touch targets, Android Remove animations and back. Record frame traces during repeated 30-second scroll and interaction passes, separately from profiling. Repeat after idle to check memory retention.

```powershell
adb shell dumpsys gfxinfo host.exp.exponent framestats
adb shell dumpsys meminfo host.exp.exponent
Start-Sleep -Seconds 30
adb shell dumpsys meminfo host.exp.exponent
adb reverse --remove tcp:8081
```

Remove the port mapping only after the final session. Restore accessibility settings. Expo Go timing includes development overhead. Real profile writes, logout, local file save, cold-start theme behavior and release performance need a separate approved emulator-connected Android build with synthetic data.

## Verification commands

Use AGENTS.md for the full suite. In a fresh PowerShell window run the following additional checks.

```powershell
$env:EXPO_NO_DOTENV='1'
pnpm.cmd exec vitest run tests/preferences tests/account-ui tests/utilities tests/local-export
$env:EXPO_PUBLIC_UI_PREVIEW='account'
pnpm.cmd exec expo export --platform android --dev --no-bytecode --output-dir .expo/account-dev --max-workers 2
Remove-Item Env:EXPO_PUBLIC_UI_PREVIEW
pnpm.cmd exec expo export --platform android --output-dir .expo/account-prod --max-workers 2
```

The production Hermes inspection checks for calculator and export labels and absence of the preview environment flag, synthetic user address, simulated rate failure and gallery markers. Local exports are not signed builds or distribution artifacts.
