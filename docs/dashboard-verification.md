# Phase 2B · Home verification

## Checkpoints

The worktree started at fbc26a5 with an empty normal index. Reviewed the preserved Phase 1D index, changed paths, configuration changes and the remaining Phase 2A diff. Verified both committed tree hashes against their proposed trees. The worktree was clean after the second commit.

- 511d197 contains 55 changed files for the accepted financial and operational baseline, including ignore protections. The backup runbook is documentation. No backup, environment, credential, export or inventory file was included.
- cd1476a contains 21 changed files for the UI foundation, gallery, dependencies, lint cleanup, tests and handover. No financial rule or migration change.
- Phase 2B was subsequently committed as daedcd7 with Phase 2C authorization. Nothing was pushed.

## Rendering and correctness

The root owns AuthProvider. Tabs consume it and render only for a signed-in user. Home has one UID-filtered wallets query ordered by creation and one UID-filtered transactions query ordered by descending date with limit 30. The old HomeCard and TransactionList are outside the Home render tree. Other routes retain their own data access. No extra history or per-item fetches were added.

One FlashList renders the header, grouped activity and empty/error/loading states. Each heading belongs to the first document for its UTC date. Document IDs key the list. The memoized row receives primitive values including a normalized ISO date. Recycled rows have no entrance delay. Header and summary transitions respect system motion settings. Theme and balance visibility are local to this Home session. Hiding summary amounts leaves transaction values visible.

Wallet totals use canonical safe integer minor units per supported currency. Unconfirmed historical wallets are explicitly excluded. Unsupported or unconfirmed transaction currencies have no invented value. Existing edit parameters and UTC dates pass through to the modal. Only the initial new transaction type changes for the two shortcuts. No mutation, rule, index or migration logic changed.

## Repeatable local checks

Run the commands in AGENTS.md and the following additional commands in a fresh PowerShell session.

```powershell
$env:EXPO_NO_DOTENV='1'
pnpm.cmd exec vitest run tests/dashboard --reporter=verbose --disableConsoleIntercept
$env:EXPO_PUBLIC_UI_PREVIEW='dashboard'
$env:EXPO_PUBLIC_DASHBOARD_ROWS='1000'
pnpm.cmd exec expo export --platform android --dev --no-bytecode --output-dir .expo/home-dev --max-workers 2
Remove-Item Env:EXPO_PUBLIC_UI_PREVIEW, Env:EXPO_PUBLIC_DASHBOARD_ROWS
pnpm.cmd exec expo export --platform android --output-dir .expo/home-prod --max-workers 2
```

One Windows Node run measured activityRows only, excluding fixture generation, React rendering, layout and native frames. Small timings vary with process warmup. A single shared UTC formatter avoids creating a formatter per heading.

| Transactions | UTC groups | Preparation time |
| ---: | ---: | ---: |
| 0 | 0 | 0.05 ms |
| 10 | 2 | 0.75 ms |
| 100 | 20 | 0.31 ms |
| 1,000 | 200 | 4.61 ms |

The lifecycle test mounts the actual auth provider, tab layout, Home and dashboard with simulated Firebase events and native hosts. It checks a single auth listener, two queries, an isolated retry, account replacement, stale callbacks and teardown. One changed expense rerendered one expense icon. The mocked list renders all rows, so it cannot measure native recycling. The React 19.1 test-only renderer emits a deprecation warning. The simulated unavailable subscription is intentional.

## Physical Android procedure · pending

Use a private test phone with USB debugging, Android platform tools and an SDK 54-compatible Expo Go installation. These commands assume a single attached device. Do not open the live app or use actual account data.

1. Run the following in a dedicated PowerShell session. Repeat for 0, 10, 100 and 1000, restarting Metro each time. The development-only entry mounts the dashboard with synthetic records outside Router and Auth.

```powershell
adb devices
adb reverse tcp:8081 tcp:8081
$env:EXPO_NO_DOTENV='1'
$env:EXPO_PUBLIC_UI_PREVIEW='dashboard'
$env:EXPO_PUBLIC_DASHBOARD_ROWS='1000'
pnpm.cmd exec expo start --go --localhost --port 8081 --clear
```

2. In another PowerShell window, open the fixture. Confirm FINOTE / SAMPLE appears. Record the Metro fixture first-draw message for five reloads per size. It measures FlashList load time, excluding app launch. Use React Native DevTools Profiler to check that mounted rows stay bounded and tapping a row changes only that description. Check for clipped totals, empty gaps, recycled content, repeated entrance animations and scroll jumps.

```powershell
adb shell am start -a android.intent.action.VIEW -d exp://127.0.0.1:8081 host.exp.exponent
adb shell dumpsys meminfo host.exp.exponent
adb shell dumpsys gfxinfo host.exp.exponent reset
```

3. Scroll to the end and back repeatedly over 30 seconds. Include fast flings, theme changes and hide/show presses. Repeat three times per size. Record jank counts and frame percentiles, then compare total PSS before, immediately after and after 30 seconds idle. Separate the profiler session from timing runs.

```powershell
adb shell dumpsys gfxinfo host.exp.exponent framestats
adb shell dumpsys meminfo host.exp.exponent
Start-Sleep -Seconds 30
adb shell dumpsys meminfo host.exp.exponent
```

4. Check Android Studio System Trace Frame Timeline on a 60 Hz phone and a high-refresh phone. Compare against 16.7 ms at 60 Hz, 11.1 ms at 90 Hz and 8.3 ms at 120 Hz. Expo Go numbers include development overhead. Require a separate approved release-like, fixture-only build before making performance claims.
5. Enable TalkBack. Traverse greeting, theme, search, balance visibility, totals, actions, date headings and rows. Check that hidden totals are absent and signs are announced with direction. Repeat at 200% font scale in both themes, landscape, gesture and three-button navigation. Check 48 dp targets in Accessibility Scanner. Enable Remove animations, restart and confirm press opacity remains without bouncing or sliding. Restore device settings afterward.
6. Stop Metro, close the preview shell and run `adb reverse --remove tcp:8081` if this test established the mapping. Fixture shortcuts show alerts. Actual device creation and editing still need a separate emulator-connected app session.
