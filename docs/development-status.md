# Finote handover | 2026-12-18

## Phase 3A audit accepted locally | Production NO-GO

Audit only against main 3097e7d. [Assurance and evidence](phase-3a-independent-assurance.md), [threat model](production-threat-model.md) and [release matrix and proposed ADRs](production-readiness-matrix.md). Fresh isolated suite 317/317 in 38 files. Separate synthetic checks confirmed wallet ordering and metadata gaps. Existing local Hermes artifacts passed the scoped marker recheck. All 14 gates remain open. Qualified independent human review is required. All 13 findings remain unresolved. The [provisional ADR](phase-3a-architecture-adr.md) retains atomic Firestore operations and mandates trusted invitation membership and suspension. See the [Phase 3B sequence](production-roadmap.md) and [3B.1 handoff](phase-3b1-admission-handoff.md). Stop until explicit Phase 3B.1 authorization. The test results above came from the audit. Closure checks cover documentation and Git only. Earlier approval statements below are historical.

## Phase 2 closed locally | Production NO-GO

See the [integrated verification report and OnePlus protocol](phase-2f5-integrated-verification.md). Started on clean main at 16e47daa6c7ce1ec0f4057e60081ad88b925ad59. Fixed stale replay confirmation, disconnected wallet metadata queueing, misleading cached states, picker date display, pending note editing, wallet error disclosure and shielded announcements. Preserve the approved Glide and Performance v2 motion architecture. PIN remains deferred.

Final local results are 317/317 tests in 38 files, seven lab scenarios, clean TypeScript and strict ESLint, compatible Expo dependencies and Doctor 18/18. Hermes development 72/72 diagnostic markers, production 0/72, minified synthetic bundle 20/20. OnePlus 15R functional acceptance passed 58/58 across standard and minified Expo Go, 29/29 each. Local checkpoint authorized. See [Phase 2 completion and gated handoff](phase-2-completion.md). Phase 3 awaits separate approval. Production NO-GO.

## Phase 2F.4 closed locally | Production NO-GO

Read the [final acceptance and release gates](phase-2f4-r5-motion.md). Glide is the default root-tab motion with 245ms opaque directional travel. Keep the persistent capsule, live icons, retained Statistics and Performance v2 modal gestures. Standard Expo Go acceptance passed 7/7, with Excellent smoothness and the previous freezing sensation reported completely eliminated. The cause remains unconfirmed. Minified physical comparison, signed Android verification and native measurements remain open. PIN stays deferred. Wait for explicit Phase 2F.5 authorization.

After Glide promotion the isolated demo-finote suite passed 301/301 across 38 files. This includes financial operations 56, migration planner 13, wallet reconciliation 10, account session 19, device security 3, security remediation 8, navigation 22, tabs 13, motion comparison 7 and benchmark 9. Seven isolated lab scenarios passed. TypeScript, strict ESLint, Expo dependencies and Doctor 18/18 passed. Android Hermes marker checks found 72/72 in development and 0/72 in production. The minified synthetic bundle passed 20/20 marker checks.

Earlier phase notes below describe their original scope and approval state.

## Phase 2F.4-R4 | Accepted before R5

Read [R4 findings and phone checklist](phase-2f4-r4-visual-hierarchy.md). R3 passed 14/14 executable checks with PIN deferred. Keep opaque signed tab travel, one measured selection, semantic Inter roles, grouped Settings, lab-only diagnostics and the persistent feedback host. Preserve Performance v2. No checkpoint or Phase 2F.5. Production NO-GO.

Isolated demo-finote regression 293/293 across 38 files. Seven synthetic lab scenarios passed on separate ports. TypeScript, strict ESLint, Expo compatibility and Doctor 18/18 passed. Android development JS 14,043,207 bytes with 66/66 synthetic markers. Production Hermes 13,219,366 bytes with 0/66. Minified lab benchmark 14/14 markers. Git tracked, index and untracked whitespace validation passed. Nothing staged.

## Phase 2F.4-R3 | Physical acceptance complete

Read [R3 design decisions, measurements and phone checklist](phase-2f4-r3-auth-navigation.md). Developer accepted Phase 2F.4-R2 16/16 with eight Good ratings. R3 implements automatic strong biometric verification, explicit online password fallback, grouped More, measured animated dock and signed root-tab transitions. Statistics now retains the active account report across tab visits. No PIN entry, storage or recovery path is available in Expo Go. The trusted verifier and persistent throttling requirements remain unmet.

The full isolated demo-finote emulator run passed 289/289 in 38 files, zero skipped. Includes financial operations 56, migration planner 13, wallet reconciliation 10, account and security, navigation, charts, feedback, accessibility, performance and isolation tests. Synthetic demo-finote-lab integration passed all seven scenarios on separate loopback ports. The CLI reported another instance of that demo project. No existing lab was stopped. TypeScript and strict ESLint passed. Expo dependency compatibility passed and Doctor passed 18/18. Android dev JS 14,040,208 bytes, production Hermes 13,216,905 bytes. Verified 66/66 synthetic markers in development and 0/66 in production, including the new diagnostics visibility controls. Minified synthetic benchmark passed 14/14 marker checks. Git tracked, index and untracked whitespace checks passed. No files staged. These results exclude physical authentication, live gestures, displayed FPS and signed-build enforcement.

Continue only with OnePlus 15R developer acceptance on private LAN. Use pnpm.cmd lab, then pnpm.cmd lab:benchmark separately. LOCAL LAB > Tools > Show feedback examples in More enables optional diagnostics. Production NO-GO. Preserve all changes on main 6c1c416 and await separate approval for any checkpoint or Phase 2F.5.

## Historical Phase 2F.4-R2 verification

Read [R2 investigation and physical checklist](phase-2f4-r2-material-privacy-refinement.md). The developer reported 12/13 on Phase 2F.4-R. P5 passed as R1. R9 failed while the app indicated capture was allowed. Protection activation and native behavior remain unverified. Use pnpm.cmd lab for the three separate privacy checks, then pnpm.cmd lab:benchmark for the controlled material comparison. Require the LOCAL LAB banner on private LAN. No personal accounts.

Full isolated demo-finote regression passed 282/282 across 37 files, including 56 financial, 13 migration planner and 10 reconciliation cases plus account, recovery policy, navigation, feedback, presentation, comparison, benchmark and isolation coverage. Synthetic Auth and Firestore lab integration passed all seven scenarios on separate loopback ports. TypeScript and strict ESLint passed with zero errors and warnings. Expo compatibility passed and Doctor passed 18/18. Android development JS and production Hermes exports passed. Verified 64/64 synthetic markers in development and 0/64 in production, including six new diagnostics and material controls. The minified synthetic benchmark bundle contained all 12 checked markers. Git worktree, index and untracked whitespace checks passed. No staged files. No new dependencies in R2.

Uncommitted on main 6c1c416. Preserve the full worktree. Wait for explicit acceptance and separate checkpoint authorization. No Phase 2F.5. Production NO-GO.

## Historical Phase 2F.4-R implementation

Read [remediation and exact phone checklist](phase-2f4-remediation.md), [authentication and privacy](authentication-security-architecture.md), [materials](glass-design-system.md) and [transaction comparison](transaction-experience.md). Original physical checks 9/10. P5 reported an unresponsive Change password button. No confirmed physical cause. Renderer and isolated Auth checks pass. A generated recovery link alone demonstrates neither delivery nor recovery. Keep all credentials and temporary actions out of reports.

Local verification on main 6c1c416, 2026-12-18. The full isolated demo-finote Firestore run passed 277/277 across 37 files, up from 262 across 35. Includes 56 financial operations, 13 migration planner, 10 reconciliation, 19 account session, 15 account UI, 4 account export, 7 security remediation and 1 device gate. Also includes navigation, feedback, motion presentation and comparison, benchmark sampling and isolation. Earlier 275/275 run preceded two final regression additions. No skipped cases in the final run.

Unified Auth and Firestore lab integration passed all seven scenarios on separate loopback ports. Real recovery request, code generation, completion, invalid and consumed actions, password replacement and explicit re-login exercised only on emulator identities. Expiry injected. TypeScript and strict ESLint passed, Expo dependency check passed and Doctor passed 18/18. Existing Firebase compatibility peer warning for AsyncStorage remains for release review. Expo SDK unchanged. Only new modules are expo-local-authentication 17.0.9 and expo-screen-capture 8.0.10.

Android dev JS 14,006,612 bytes and production Hermes 13,188,597 bytes exported locally with dotenv disabled. Verified 37 lab and preview, 5 benchmark, 7 motion and 9 feedback and privacy markers. Development 58/58, production 0/58. Positive live-path controls present. Minified synthetic benchmark passed all six controls. No device or FPS measurement. Git worktree and index whitespace checks and individual untracked checks passed. 53 tracked changes, 23 untracked files including the supplied skill and prior work. Index empty. Financial services for transactions and wallet operations, monetary utilities, rules, indexes, navigation policy and navigation layer unchanged.

Continue with OnePlus 15R synthetic acceptance only. Restart pnpm.cmd lab for redaction and use pnpm.cmd lab:benchmark separately on a private LAN for subjective checks. Record P5 first. No further checkpoint, push, deployment, real records or Phase 2F.5 without authorization. Production NO-GO pending phone and signed-build privacy checks, trusted policy and history, invite enforcement, native OAuth and all pre-existing production gates.

## Historical Phase 2F.4 baseline

[Profile, account security and privacy](phase-2f4-profile-account-security.md) started on main 6c1c416. Confirmed 262/262 tests across 35 files including the 235 baseline, 7/7 synthetic scenarios, clean types and strict lint, compatible Expo dependencies and Doctor 18/18. Development JS, production Hermes and minified synthetic Android bundles passed. 55/55 development markers and zero in production. No changes to financial operations, motion policy, rules, indexes or dependencies.

Next run the linked OnePlus checklist using pnpm.cmd lab:benchmark with diagnostics off. Keep changes uncommitted until physical acceptance and explicit checkpoint approval. Do not start Phase 2F.5. Production NO-GO.

## Phase 2F.3 and 2F.3-R | CLOSED at verified local checkpoint

[Phase 2F.3-R](phase-2f3-motion-performance-remediation.md) and Phase 2F.3 are closed locally upon verification of the authorized checkpoint. OnePlus 15R functional 13/13 and remediation 8/8 passed. Performance v2 earned 8/8 Excellent in minified Expo Go. Expanded gesture checks G1-G8 passed 8/8 with overall quality Good. These records overlap. Preserve the v2 default and accepted geometry. Require explicit authorization for demonstrated motion regression fixes. Production NO-GO. Verification passed 235/235 across 33 files including the 224 baseline. Lab 7/7, types, strict lint, dependencies, Doctor 18/18, minified synthetic bundle, both Android exports, 0/55 development markers in production and Git checks passed. See the linked final gesture section for the latest checks and continuation. Use pnpm.cmd lab:benchmark with diagnostics off. Do not repeat accepted checks or recalibrate motion. The developer authorized this local checkpoint only. The checkpoint is the direct child of ee2f473 on main with subject `feat(ui): refine premium motion, visual hierarchy and financial presentation`. The account phase follows under separate authorization.

## Phase 2F.3 | Initial implementation

[Phase 2F.3](phase-2f3-visual-motion-refinement.md) is implemented locally on ee2f473. Device results recorded above. Production remains NO-GO. At this earlier milestone all 208 tests across 31 files passed including all 194 previous cases. Unified lab integration, types, strict lint, Expo compatibility, Doctor 18/18 and Android development and production Hermes exports passed. All 50 development markers absent from production. See the linked checklist for the OnePlus comparison. Do not infer native performance or resolution of clipping from renderer tests.

## Phase 2F.2 | Functional acceptance complete

Developer-reported OnePlus 15R acceptance in Expo Go over LAN using the unified synthetic lab passed 18/18. Overall animation smoothness **Average**, bottom-sheet gestures **Good**, dialog and toast animations **Average**. Earlier Phase 2F.1 navigation smoothness was **Good**. Functional correctness, financial safety and feedback architecture are accepted locally. Premium motion quality remains unfinished. The subjective target is **Excellent**.

[Physical evidence and local checkpoint](phase-2f2-feedback-system.md) on main following 94e583f. No repeat physical run. The next investigation is recorded above. Production remains NO-GO.

Final checks passed. Vitest 194/194 across 29 files including the original 176, 10 new policy tests, seven host tests and one wallet acknowledgement harness. The baseline includes 56 financial-operation emulator, 13 migration planning, 10 reconciliation and 10 navigation tests. Unified lab 7/7, TypeScript clean, strict ESLint clean, Expo dependencies compatible and Doctor 18/18. Android development JS and production Hermes exports passed. Development contained 37/37 original and 6/6 feedback markers. Production contained 0/37 and 0/6 respectively. Recovery and feedback positive controls present. Git whitespace checks passed.

## Phase 2F.1 | Physical acceptance complete

Based on 44a2b9a. [OnePlus acceptance and verification](phase-2f1-gesture-navigation.md). Developer-reported 16/16 passed, zero failed or unobserved, no additional defects. Good subjective smoothness and Natural activation. Follow the [motion design system](motion-design-system.md). Preserve the accepted implementation. Phase 2F.2 was subsequently authorized. Production NO-GO. All [release gates](production-roadmap.md) remain mandatory.

Final local checks passed. Vitest 176/176 in 26 files (166 baseline plus 10 navigation tests), including 56 financial operations, 13 migration planner and 10 reconciliation tests. All seven unified lab scenarios passed. TypeScript and strict ESLint clean. Dependencies compatible. Doctor 18/18. Android development and production Hermes exports passed with 37/37 and 0/37 lab markers respectively and all five positive controls in both. Git whitespace checks passed. No changes to services, rules or dependencies.

## Previous milestones

**Phase 2E functional implementation and acceptance complete. Android pilot NO-GO.** The Phase 2E checkpoint is d7dbea9.

## Phase 2F.0 and 2F.0-R | Local acceptance complete

The developer approved H2 and H4 containment and the local checkpoint. Seven findings resolved, two contained and zero open locally. Independent external financial and security review remains mandatory. Production NO-GO. Phase 2F.1 was subsequently authorized.

Closure verification passed on isolated loopback emulators with identical rules. Vitest passed 166/166 across 24 files, including 56 financial operations, 13 migration planner and 10 reconciliation tests. All seven unified lab scenarios passed. TypeScript and strict ESLint passed without diagnostics. Expo dependencies compatible and Doctor 18/18. Android development and production Hermes exports passed. Lab markers appeared in development (37/37) and were absent in production (0/37). Recovery labels present in both. Git whitespace checks passed.

[Final evidence and deferred UI observations](phase-2f0-remediation.md). Developer-reported OnePlus 15R results were 16/16 original and 12/12 targeted. Extended H4 passed 7/7 with overlap. Phone pay returned to INR 475.00 with zero discrepancy. Client wallet deletion stays disabled. Keep unverified history accessible but outside confirmed totals and unsafe writes. See [production gates](production-roadmap.md).

## Phase 2F.0 | Prior physical acceptance and original findings

Based on d7dbea9. Local decimal writes and explicit historical confirmation for the synthetic lab are implemented. Passed 150/150 tests in 24 files, Auth and Firestore lab checks, typecheck, strict ESLint, Expo compatibility, Doctor 18/18 and both Android exports. Production marker scan 0/35. OnePlus 15R user acceptance in Expo Go over the unified LAN lab passed 16/16 (decimal lifecycle 7/7, historical confirmation 7/7, isolation 2/2). A2 was an accidental 0.96 entry. The 0.29 expense reduced INR 20,001.25 to INR 20,000.96 and deletion restored INR 20,001.25. Precision and overdraft denials preserved that balance. The [adversarial review](phase-2f0-financial-review.md) found four high, four medium and one low severity issue. The 46 existing financial tests passed. Eight additional synthetic emulator observations and offline checks are separate from the baseline. See the subsequent 2F.0-R disposition above. External sign-off, production compatibility validation and historical evidence remain mandatory. Phase 2F.1 was subsequently authorized. See [financial remediation](financial-remediation.md) for implementation and verification. No deployment or real reconciliation.

## Phase 2E acceptance consolidation

OnePlus 15R, Expo Go over LAN, user-reported **22/22 functional PASS**. Original 15/15 includes first-wallet guidance, both final rows with 1,000 transactions and all More and Settings options. Graphical Statistics passed 6/6, with weekly arithmetic manually checked. Corrected yearly reporting passed 1/1. See the [acceptance record](phase-2e-acceptance.md). Smoothness was subjective. No FPS measurement. Native dark-mode dialog mismatch is deferred as a visual defect.

Monthly already shared one rolling twelve-month UTC window. Yearly previously mixed one year's plots with all-years totals and history. Report year now defaults to the latest confirmed year available for the wallet and currency. It scopes dates, summary, both plots, categories, savings and history together. The new cross-year regression is automated evidence. Standard also passed on device for charts, totals and history. No financial calculation, query or lab changes.

Consolidation verification passed 137/137 in 22 files on the demo Firestore emulator (18080 with identical rules because 8080 was occupied), TypeScript, ESLint with zero warnings, Expo dependency validation, Doctor 18/18 and Git whitespace checks including untracked files. Both Android exports contain Report year and all four chart labels. Development contained all 29 lab/preview markers and production contained zero.

At Phase 2E close, two mandatory production blockers remained. Reconcile historical currency without treating the USD fallback as confirmation. Resolve the separate decimal projection incompatibility that denies valid financial updates involving 0.29.

## Graphical Statistics | 2026-12-17

components/statistics.tsx retains report selection, filters and one virtualized history. components/statistics-charts.tsx and components/flow-plot.tsx use existing SVG, Reanimated and tap targets for synchronized grouped bars and interval net flow, exact currency readouts, selectable spending donut and savings. utils/chart-series.ts prepares display values from confirmed filtered data. No new dependency, listener, financial write or reporting boundary change.

Weekly shows seven UTC days. Monthly groups the rolling twelve months by month. Yearly shows monthly buckets within the selected report year.

- Passed 136/136 in 22 files (129 baseline plus seven), typecheck, strict lint, Expo dependency check, Doctor 18/18 and both Android exports. All four chart labels were present in both bundles. Lab/preview markers were 29 in development and zero in production.
- Port 8080 was occupied. Used ignored verification copies with alternate loopback ports and identical rules. Firebase warned of concurrent demo lab instances. Both relays and all seven scenarios passed including 1,000 transactions, reset, profile, password, ownership and sign-out. Automated rendering checks bound chart elements by bucket count.
- Before this redesign the user confirmed LOCAL LAB, Standard authentication, a 20,000 income, Home 23,000 income / 300 expenses / 22,700 balance, Statistics 22,700 net and 98.7% savings, opening Large and scrolling to history. The subsequent six passes are recorded above. Run pnpm.cmd lab and follow [Statistics retest](phase-2e-acceptance.md). Historical currency and financial projection defects remain separate release blockers. NO-GO.

## Unified local environment | 2026-12-17

Run **pnpm.cmd lab** in X:\finote-app. Follow the [single Metro session guide](phase-2e-acceptance.md). This supersedes all previous manual preview instructions. The final acceptance record supersedes earlier interim results and continuation instructions below.

### Runtime and safety

- scripts/start-lab.mjs clears inherited Expo public variables and Firebase configuration, disables dotenv and telemetry, allocates 4096 MB Node heap and starts Auth and Firestore with the repository's firebase.json and existing rules. The project ID is demo-finote-lab. The regression suite still uses demo-finote. Both require the local Firestore port. Run sequentially.
- scripts/serve-lab.mjs binds private IPv4 relays on the selected adapter. scripts/lab-network.mjs checks same-subnet peers. Ports 9199 and 8180 forward to loopback 9099 and 8080. Port 9188 accepts session-tagged POSTs for a fixed scenario list. The tag is distributed with Metro and is not a security boundary. Use a trusted LAN only. Emulator services are for disposable synthetic data. No public tunnels, router forwarding or persistent system changes.
- scripts/lab-data.mjs verifies exact loopback emulator endpoints and project ID. It creates synthetic Auth users and imports only generated fixture documents with create-only preconditions using emulator fixture privileges. No arbitrary paths, caller financial payloads or admin credentials in the app. Reset uses a fresh UID, leaving old ephemeral data isolated until shutdown. Standard is initialized on startup. Others load on demand.
- config/runtime.js selects dev/local-firebase.ts only in the explicit development session. The named demo app connects Auth and Firestore synchronously before consumers run. Authentication uses memory only. Invalid host or session aborts. No connection failure handler selects config/firebase-client.ts. The ordinary release client is unchanged. Lab uploads and live exchange requests are disabled. dev/lab-tools.tsx adds a persistent indicator, settings namespace, sign-in and reset controls, More entry and temporary Home state simulations. Real routes, financial services and rule checks remain active.
- The launcher starts Expo Go over LAN with the selected hostname, cleared cache and two workers. Ctrl+C shuts down the server, relays and emulators. No phone performance results yet.

### Financial investigation

The latest physical report concerned 20000 income on Phone pay. It is distinct from the earlier 0.29 case. New local cases exercised the checked-in rules and actual financial service.

| Synthetic case | Observed result |
| --- | --- |
| Newly created confirmed INR wallet | 20000 accepted. Rename, protection against nonempty deletion, reversal and empty deletion passed. |
| Owned Phone pay, unversioned, no currency, whole amounts, starting balance 475 | 20000 accepted. Final 20475 uses the existing USD compatibility fallback. This must never be interpreted as owner confirmation. |
| Fractional legacy totals | Rejected by whole-major-unit validation before commit. |
| Unsupported JPY | Rejected by currency validation. |
| Foreign historical wallet | Permission denied. No new transaction. |
| Confirmed v2 with pre-existing expense 0.29 | Integer income denied by incompatible wallet projection. A separate case from unversioned historical money. |

Historical alone did not reproduce the phone denial. A sanitized equivalent schema, authentication/ownership state, relevant aggregate representations and matching deployed rule revision would be needed to attribute it. Do not access real data to reproduce. A confirmed zero INR wallet plus excluded history is a legitimate partial total. Home now says so and links to Wallet. A confirmed zero is not evidence that unconfirmed money is zero. The legacy fallback and decimal compatibility defects remain release blockers.

### Unified verification

129/129 tests across 21 files. Local Auth and Firestore integration check passed all seven counts, password reauthentication/change, profile edit, replacement reset, invalid control session rejection, cross-owner denial and signed-out denial. The real launcher reached Expo Go QR mode on the laptop. Local Wi-Fi address probes returned Metro running, both emulator relays reachable and unauthenticated control denied. Ctrl+C stopped all services. A physical OnePlus lab session remains unverified.

Android development JS 13,828,030 bytes and production Hermes 13,112,306 bytes exported with lab variables supplied. All 29 checked preview and lab markers were present in development and absent from production. Normal application labels remained. Doctor 18/18 and SDK dependencies compatible. TypeScript and ESLint with --max-warnings 0 passed. Tracked, staged and 26 new-file whitespace checks passed. No changes staged. See below for prior evidence.


## Earlier Phase 2E acceptance follow-up | 2026-12-17

Developer confirmed startup, four tabs, navigation preview and authenticated More/Profile access over LAN. No recurrence of the hook crash. See [device evidence and retest](phase-2e-acceptance.md) and [approved future roadmap](phase-2f-roadmap.md). Wait for acceptance and checkpoint approval. No Phase 2F implementation started.

Home previously mapped an empty confirmed group list to no cards. Errors and empty wallets also replaced the balance. components/dashboard.tsx now preserves an unavailable card with an explanation and Review wallets. app/(tabs)/index.tsx routes to Wallet. dev dashboard, ledger and tabs support legacy and empty checks. No balance inference or conversion. components/custom-tabs.tsx now participates in navigator layout. Home and components/ledger.tsx no longer guess bar height from a fixed 128 dp minimum. Tests cover in-flow positioning, a 44 dp bottom inset, unavailable states and wallet routing. Final-row visibility subsequently passed. No separate text scaling result was reported.

### Confirmed emulator denial | release blocker

services/transaction-service.ts checks current authentication. services/financial-operations.ts validates owner, schema, currency and safe integers, writes major-unit compatibility projections and maps Firestore permission-denied to a generic financial change error. The checked-in firestore.rules walletFinancialUpdateMatches and validTransaction compare integer minor units with a floating-point major amount multiplied by 100. For 0.29 that product is 28.999999999999996. Synthetic same-owner INR v2 tests exercised the service with the local rules.

| Opening balance and income | Income added | Expected new balance | Observed |
| --- | --- | --- | --- |
| 0.21 | 0.29 | 0.50 | Denied, transaction projection fails |
| 0.25 | 0.04 | 0.29 | Denied, wallet projections fail |
| 0.00 | 0.04 | 0.04 | Accepted |
| 0.00 | 1.25 | 1.25 | Accepted |

The two denials left balance, income and transaction count unchanged with no new transaction. Tests in tests/financial-operations.test.ts characterize this defect. A green suite does not resolve it. No authorization changes made. Require a separate financial contract review with exact canonical projections and adversarial mismatch tests. Do not round submitted amounts to evade checks.

The developer's device error cannot be attributed to a specific cause without isolated reproduction and a matching rules revision. Unauthenticated service calls return a sign-in message. Foreign-owner denials are intentional. Existing tests also allow some synthetic whole-value legacy wallets through the USD compatibility path. Missing currency alone does not prove a rules denial. Unverified legacy data must remain quarantined from release until confirmed. Do not use fallback USD or assume INR for migration.

### Stabilization verification

118/118 demo-finote tests across 20 files including four projection cases. TypeScript and strict ESLint passed. SDK dependencies compatible and Doctor 18/18. Android development JS (13,817,596 bytes) and production Hermes (13,110,958 bytes) exported with the tabs flag. Both contain the new balance labels. Development included all 16 preview markers, production contained zero. Git whitespace checks passed for tracked, staged and 12 new files. This was an interim verification.

## Original Phase 2E handover

Historical baseline only. Use the [unified lab](phase-2e-acceptance.md) for all current phone checks. Never open .env.local.

### Evidence and implementation

- The 11-file pause point had 17 focused passes. Both tab files matched 7cbf7f4 before resuming. Installed BottomTabView.tsx calls tabBar directly inside SafeAreaInsetsContext.Consumer. A hook-using component passed as this callback violated React's rendering contract. app/(tabs)/_layout.tsx now returns a JSX element. components/custom-tabs.tsx accepts BottomTabBarProps, preserves events, safe area and selection, and gives labels room to grow. No other matching app navigation callbacks found. Real CustomTabs under a mocked consumer passed, followed by 19/19 focused passes. No Metro configuration change.
- Reanimated ReducedMotionConfig logs its initial mode unconditionally in development. preference-root initialized the system value to true pending the asynchronous read, thus reporting Always at startup. Removed global overrides. The live listener wins over delayed reads. components/ui/motion.ts uses the live system value or native startup fallback and app reduction. System restrictions also suppress haptics. App-only reduction keeps the separate haptic choice. Unknown state starts conservatively. Native system restrictions remain on builders.
- components/ui/tokens, controls, finance and surfaces, legacy button, welcome and root stack share motion policy. Immediate press color, 0.97 spring scale, 170 ms tab fades, 210 ms entry, 200 ms showcase reflow and 280 ms stack duration are targets. Android controls native transition duration. Sheets use native fade or none, including backdrop. No new drag recognizer competes with scroll, keyboard or Back. Theme colors update immediately. Android tabs keep solid surfaces. No per-frame React state.
- dashboard, wallets and statistics remove nested animated header layouts. One amount format per visible transaction replaces two, sharing visual and accessible text. Selection state is local to Buckets. Before, the entire report rerendered and each bucket formatted both values on selection. The mounted 100-record test observed zero Number.toLocaleString calls on a changed bucket. Wallet images reset on recycled identities. Existing FlashList, stable listeners, UID boundaries and query limits retained. No native memory leak or frame-rate claim.
- ledger restores picker accessibility focus on the next frame with cancellation. discovery, tools, account, back-button and modal forms improve keyboard interaction, result feedback, sign-out and save guards. Removed delayed Back. An overbroad rapid press guard failed the Home reversal test. The corrected shared button guard allows changed labels immediately. hooks/use-submission protects wallet and transaction screens through a successful dismissal and gates late results by mount, owner and navigation focus. In-flight writes are not cancelled.
- index.js and dev preview roots add real bottom tabs, isolated preference keys, paged search, synthetic account switching, recovery and selectable row counts. services/device-csv.ts shares the local-only writer with services/local-export.ts without importing Firebase client setup. The five entry/import checks permit the existing reporting helper's SDK Timestamp value check only. No Auth or Firestore request paths in those preview graphs. These static checks do not measure phone traffic.
- tests cover the tab callback, mounted motion policy and listener, picker Back and focus, repeat guards, submission lifecycle, bucket rendering and preview isolation. Initial full run 111/111. Final demo-finote run 114/114 across 20 files including the original 102. TypeScript passed, ESLint zero warnings and errors. Expo SDK 54.0.38 compatible. Doctor 1.21.9 passed 18/18. Nonblocking notices include Vite config loading, deprecated test renderer, browser mapping freshness and terminal color settings.
- Android development JS 13,816,110 bytes, production Hermes 13,110,082 bytes. Both exported locally with tabs flag set, dotenv disabled, two workers and 4096 MB Node heap. Development contained all 16 preview markers and selected tabs. Production retained calculator and export labels and excluded all 16 markers. These different formats are not performance comparisons.

### Reference commands for future verification

Phase 2E is closed. Wait for separate authorization before starting the next milestone.

~~~powershell
Set-Location X:\finote-app
git status --short
git diff --stat
git diff --cached --stat
$env:EXPO_NO_DOTENV='1'
$env:CI='1'
$env:EXPO_NO_TELEMETRY='1'
$env:NODE_OPTIONS='--max-old-space-size=4096'
$env:XDG_CONFIG_HOME=Join-Path $env:TEMP 'finote-demo-config'
pnpm.cmd exec vitest run tests/tabs.test.mjs tests/dashboard-motion.test.mjs tests/motion-root.test.mjs tests/submission.test.mjs tests/preview-isolation.test.mjs tests/chart-selection.test.mjs tests/account-ui.test.mjs
pnpm.cmd test:emulator
pnpm.cmd typecheck
pnpm.cmd exec eslint . --max-warnings 0
pnpm.cmd exec expo install --check
npx.cmd --yes expo-doctor --verbose
$env:EXPO_PUBLIC_UI_PREVIEW='tabs'
pnpm.cmd exec expo export --platform android --dev --no-bytecode --output-dir .expo/recheck-dev --max-workers 2
pnpm.cmd exec expo export --platform android --output-dir .expo/recheck-prod --max-workers 2
git diff --check
git diff --cached --check
git ls-files --others --exclude-standard
~~~

## Phase 2D evidence

The final demo-finote emulator run passed 102/102 tests across 15 files, including 85 prior tests and 17 new cases. Coverage includes hydration, account isolation, masking, search and rate lifecycles, mocked local storage exports, CSV safety and financial utility arithmetic.

The verified Phase 2C checkpoint is 7f78d19. Phase 2D was committed locally as 7cbf7f4. [Profile, preferences, utilities and device verification](profile-settings-utilities.md) documents the architecture, CSV boundaries, calculator assumptions and test commands. The new account preview is isolated from Firebase and uses separate local preference keys. English remains the only supported language. No notification, account deletion, biometric, sync or private delivery infrastructure was added.

TypeScript and strict ESLint passed. Expo SDK 54.0.38 remains compatible and Doctor passed 18/18. Local Android development JS and production Hermes exports passed. The production bundle excluded preview launchers and sample markers. Existing Expo file-system 19.0.24 is now a direct dependency. Physical verification is pending. WSL ADB listed no device. No native performance claims.

### Original Phase 2E · approved with Expo Go only

1. Capture physical Android baselines with all synthetic preview roots, including TalkBack, large text, cold start, low-motion and haptic behavior.
2. Refine press timing, focus restoration, keyboard dismissal, modal transitions and interrupted interactions based on those findings. Keep recycled rows free of entrance animations.
3. Verify local CSV saving and account transitions in an isolated Android test build. Compare frame timing and memory before and after, then repeat the full regression suite and production preview-exclusion checks.

## Phase 2C evidence

Checkpoint daedcd7 records only Phase 2B. Wallet and Statistics were subsequently committed as 7f78d19. [Verification and Android instructions](wallet-statistics.md) cover the shared wallet listener, focused history and reporting queries, local filters, v2 currency isolation, UTC boundaries and synthetic previews.

- 85/85 tests across 11 files, including the previous 69 tests and 16 additional cases. TypeScript passed. ESLint passed with zero errors and zero warnings.
- SDK 54 dependencies compatible. Expo Doctor 18/18. Android development JS and production Hermes exported locally. Production contained report labels and excluded the fixture launcher and sample markers.
- Synthetic tests cover preparation, mocked React rendering and listener cleanup. Android hardware, native performance, TalkBack and interactive save/delete verification are still pending. No new packages, Firebase configuration, financial writes or deployments.

### Original Phase 2D plan

1. Finish isolated Android checks for Home, Wallet and Statistics, including form behavior and accessibility.
2. Adopt the design system for Profile and Settings. Preserve authentication, session handling and existing profile-service contracts.
3. Update utility navigation, search and exchange-rate presentation. Keep informational rates separate from financial totals. Preserve privacy and receipt restrictions.
4. Add synthetic interaction, accessibility and account-switch tests. Repeat strict lint, TypeScript, emulator, Expo and Android export checks.

## Phase 2B evidence

Local checkpoints 511d197 and cd1476a preserve Phase 1D and Phase 2A respectively. The alternate index is historical. Do not reuse it. Phase 2B was subsequently committed as daedcd7.

Home now uses a single FlashList, separate per-currency summaries, UTC groups, accessible actions, loading and retry states, and dark/light presentation. Removed the second auth provider after adding lifecycle coverage. See [dashboard verification](dashboard-verification.md) for checkpoint scope, synthetic timings, test limitations and device commands.

Local checks cover 60 baseline cases plus nine dashboard tests, strict TypeScript, zero-warning lint, SDK compatibility, Expo Doctor 18/18 and both Android exports. No physical Android FPS, memory, TalkBack or visual validation has been performed.

### Original Phase 2C plan

1. Verify Home on physical Android hardware and capture a Wallet and Statistics reference using synthetic data.
2. Adopt the shared typography, per-currency display and accessible list states on Wallet. Preserve verified deletion, ownership and edit constraints.
3. Adopt responsive charts and screen-reader summaries on Statistics. Preserve UTC boundaries and isolate currencies. Reuse existing chart calculations.
4. Repeat lifecycle, financial, emulator, accessibility, bundle and device checks. Keep production release decisions separate.

## Phase 2A evidence

See the [frontend audit, preview instructions and Phase 2B proposal](frontend-architecture.md). Added opt-in semantic themes, Inter typography, accessible controls, financial displays, responsive surfaces and reduced-motion transitions. A separate development root renders synthetic examples without mounting Auth. Existing screen designs remain unchanged.

| Check | Result |
| --- | --- |
| Firestore demo-finote suite | 60/60 across five files, including all 52 baseline cases and eight presentation tests |
| TypeScript and ESLint | Both passed, zero warnings with ESLint --max-warnings 0 |
| Expo dependencies and Doctor | SDK 54 compatible, 18/18 after removing unused community blur |
| Local Android exports | Development JS and production Hermes succeeded. Production contained no preview flag or gallery strings. No EAS build or distribution. |
| Git | Tracked, staged and new-file whitespace checks. Credentials, exports, backups and inventory files excluded by ignore rules. |

Component tests render React with mocked native hosts. Device appearance, TalkBack, authentication transitions, frame pacing and haptics remain unverified. No Android device tooling was available locally. The existing Firebase Auth compat peer warning and Vite config warning remain.

The proposed Phase 1D checkpoint was committed under the subsequent Phase 2B authorization.

## Implemented locally

- 1A established atomic financial operations and owner checks.
- 1B added v2 minor units, UTC reporting, deletion safeguards and recovery.
- 1C reviewed Firestore security and replay protection. The historical suite reported 42 passes.
- 1D documented operational decisions, added offline migration planning and backup checks, and made unknown historical currencies explicit. See [agent guide](../AGENTS.md) for architecture, invariants, commands and safety limits.

## Phase 1D evidence

PowerShell resolved pnpm.ps1 under Restricted policy. The installed pnpm.cmd worked without changing policy. Used Node 26.12.1, pnpm 10.28.1 and Java 25.0.5.1. Firebase CLI used isolated settings. Expo checks used public metadata with dotenv disabled.

| Check | Final result |
| --- | --- |
| Offline Vitest | 9 planner and 8 reconciliation passes |
| Full demo-finote run | 52/52 across four files, including the 17 offline tests, 28 financial operations and 7 money/reporting tests. Baseline was 49/49. |
| Synthetic CLI smoke | Missing approval blocked output, approved candidate reconciled, overwrite refused |
| TypeScript and ESLint | Typecheck passed. ESLint exited 0 with 18 existing warnings in auth hooks, services, types and financial tests. |
| Expo SDK 54 compatibility | Dependencies up to date |
| Expo Doctor 1.21.9 | 17/18, exit 1. React Native Directory flags @react-native-community/blur as unmaintained. Tabs use expo-blur. Review removal separately. |
| Git | Tracked, staged and untracked whitespace checks passed with Windows CRLF handling. Review existing backups and inventory text files before staging. |

Reconciliation accepted unsupported codes through Intl defaults and could overlook contradictory or invalid opening amounts. Shared the planner allowlist and validated both opening representations. Three new cases cover these defects. Imported Buffer explicitly for ESLint, isolated Vitest from dotenv, excluded generated Expo and Modernize runtime files from lint, and ignored emulator debug logs. Vite warns about future native loading of the TypeScript config.

## Release gates

Confirm or quarantine legacy currency history. The runtime USD fallback cannot establish owner intent. Verify independent backups and rehearse an isolated Firebase restore. Synthetic restoration only checks local JSON. Obtain separate rules/index approval and deployment verification. Resolve public receipt delivery, upload controls and cleanup, currency provider restrictions, retention and monitoring. Require signed Android testing on two devices and OS versions and written approval before ten invitations. See [pilot criteria](production-roadmap.md#pilot-acceptance-criteria).
