# Phase 2F.4-R3 | Authentication, tab navigation and reporting

Phase 2F.4 closed locally. See [final R5 acceptance and outstanding gates](phase-2f4-r5-motion.md) for the current decision. Earlier acceptance and authorization notes below are historical. Production NO-GO.

Open on main 6c1c416e6cd46772891ef84bab40d166392b4f28. Inherited 60 tracked changes and 27 untracked files. The initial isolated regression run reproduced 282/282 in 37 files. Developer-reported Phase 2F.4-R2 physical acceptance 16/16, all eight subjective categories Good. Refined materials significantly better than previous materials. This supersedes the prior pending R2 phone checklist, including the synthetic capture retest. No signed-build inference. No checkpoint approval.

## Investigation and measurements

The root tabs use the installed React Navigation BottomTabView. It lazily retains loaded route keys. app/(tabs)/statistics.tsx previously passed an empty UID to useReportFeed on blur. hooks/use-ledger.ts then dropped the constraints and disabled the listener. hooks/use-firestore-data.ts cleaned it up and reset its result. Returning created a new query, clearing results during loading. components/statistics.tsx showed Pending and removed the charts whenever the feed was loading. There was no need to replace charts, cache globally or keep every screen eagerly mounted.

tests/report-retention.test.mjs renders the route with a mocked Firestore listener and presentation probe. After initial weekly data, visit Wallet, Statistics, More, Statistics, Home, Statistics. The before run reproduced the failure against unmodified code. The after run uses the same sequence.

| Probe | Before | After |
| --- | ---: | ---: |
| Presentation mounts | 1 | 1 |
| Presentation renders | 15 | 3 |
| Report subscriptions started | 4 | 1 |
| Returns showing loading | 3 | 0 |

The figures are renderer observations, independent of phone timings or billing. The lazy UID-keyed owner now survives blur with one active report listener. This trades ongoing delivery of real changes to a visited report for immediate revisits. The same wallet provider is shared. Scope changes rebuild the query and reject obsolete callbacks. UTC rollover and resume checks stay active. A new UID remounts the owner. Cached or pending results carry a freshness warning. Metadata-only snapshots retain unchanged data references. A terminal unavailable report can retain prior same-query rows with reconnect guidance. Permission failures clear them. Initial loads keep skeletons.

tests/ledger-render.test.mjs uses 100 synthetic entries. Initial partition and report called once each, no extra calls for metadata-only change, two calls each after a changed list. Existing partition, memoized chart series, annual grouping, wallet filtering and SVG geometry remain in their owning modules. No change to money, reporting semantics, rules, indexes, history restrictions or wallet deletion. UI callback intervals, opt-in benchmark counters and renderer duration cannot establish displayed FPS. Ignore negative dropped-frame estimates.

## Navigation and More

The navigator owns the route index. Its signed per-route progress moves lower-index screens left and higher-index screens right. Native timing spans 260 ms and 20 percent of measured viewport width, with fade. Intermediate routes in jumps use the navigator's nonparticipant behavior. TabScene excludes inactive content from touches and accessibility. Cover and reduced motion select instant transitions. The stationary dock retains one capsule and uses the measured frames from each tab. A shared horizontal spring retargets without queued callbacks. Layout changes update position and dimensions. Stable icon parts compress, rise in sequence, lift or spread on selection. Press feedback uses the established spring. No per-frame React state or continuous blur. Existing modal navigation, exit gate, Back handling and Performance v2 physics remain unchanged.

More groups profile, preferences, financial tools, support and sign-out. Security and privacy opens the existing Settings route scoped to shared account controls. Profile and More share guarded sign-out. About expands inline. Dedicated tab shortcuts removed. LOCAL LAB > Tools > Show feedback examples in More exposes comparison and sampling controls on demand. Keep the host in More so dialogs, sheets and toasts remain visible outside the native Tools modal.

## Local authentication

The full-screen cover blocks underlying interaction, visual access and accessibility. A ready, visible, enrolled lock initiates at most one automatic strong biometric prompt per lock cycle. The root guards native concurrency, invalidates backgrounded or unmounted work and never supplies device credentials as fallback. Cancellation keeps manual retry. Online password entry requires an explicit selection and uses Firebase reauthentication. Dismissal, background or switching back clears the field. Lock success uses preference-aware selection feedback. The OS owns prompt and system bar rendering. Verify on the phone.

### PIN unavailable

No PIN collection, storage, keypad, verification, cooldown or recovery path ships in this build. The SDK 54 manifest lists expo-secure-store and expo-crypto but neither is installed. [SecureStore](https://docs.expo.dev/versions/v54.0.0/sdk/securestore/) encrypts values on Android and exposes reads to the application. [Crypto](https://docs.expo.dev/versions/v54.0.0/sdk/crypto/) provides randomness and digest primitives. These do not supply a reviewed, device-bound six-digit credential verifier with atomic durable throttling. A six-digit secret has only one million choices. A digest or a JS counter is inadequate. Expo Go cannot host a new custom native verifier in this workflow. [Android Keystore](https://developer.android.com/privacy-and-security/keystore) supports non-exportable keys but does not alone implement a PIN policy. [LocalAuthentication](https://docs.expo.dev/versions/v54.0.0/sdk/local-authentication/) verifies enrolled biometrics. No device PIN fallback is enabled.

For future approval require a separately reviewed verifier with device-bound non-exportable key operations, UID and installation binding, secure PIN derivation, constant-time verification and atomic failure records. Persist escalating cooldowns across restart, handle clock rollback, and fail closed if verifier or attempt state is missing or corrupt for an enrolled account. Require fresh online identity verification for enrollment, reset, replacement or removal. Delete device credentials at sign-out and invalidate late callbacks. Test six masked digits, confirmation, backspace, accessible keyboard, retry persistence after kill and restart, recovery, cross-account denial and independent biometrics before exposing controls. A local unlock cannot replace Firebase identity or authorize sensitive mutations. PIN tests here check the unavailable boundary only.

## Automated verification

The full isolated demo-finote emulator run passed 289/289 in 38 files, zero skipped. Includes financial operations 56, migration planner 13, wallet reconciliation 10, account and security, navigation, charts, feedback, accessibility, performance and isolation tests. Synthetic demo-finote-lab integration passed all seven scenarios on separate loopback ports. The CLI reported another instance of that demo project. No existing lab was stopped. TypeScript and strict ESLint passed. Expo dependency compatibility passed and Doctor passed 18/18. Android dev JS 14,040,208 bytes, production Hermes 13,216,905 bytes. Verified 66/66 synthetic markers in development and 0/66 in production, including the new diagnostics visibility controls. Minified synthetic benchmark passed 14/14 marker checks. Git tracked, index and untracked whitespace checks passed. No files staged. These results exclude physical authentication, live gestures, displayed FPS and signed-build enforcement.

## OnePlus 15R acceptance

Use Expo Go over trusted private Wi-Fi with Standard synthetic data only. Require LOCAL LAB. Run pnpm.cmd lab first. Stop that launcher before pnpm.cmd lab:benchmark. Use Performance v2, identical theme and font scale, and disable sampling during subjective comparisons. Do not use personal accounts.

1. Enable strong biometrics in Settings > Security > App lock. Check enrollment, immediate lock, delayed return and cold restart. Verify a centered lock, correct bars, one automatic prompt, safe cancellation, manual retry and successful unlock. Background during a pending prompt. Verify no loops, financial flashes or stale unlock. Check the account password stays hidden until requested and verify offline failure and online recovery.
2. Confirm the local PIN unavailable message and absence of credential input, enrollment, change and disable. Mark PIN unlock, wrong attempts, cooldown persistence and recovery unavailable. Carry the native verifier checklist above forward.
3. Check More with a long synthetic email, each tool, Help, About, the shared security view, sign-out cancel and confirm. Verify redundant shortcuts absent. Toggle feedback examples through Tools and check benchmark, toast, sheet and dialog actions.
4. Visit Home, Statistics, Wallet, More, then reverse. Jump Home to More, Statistics and Wallet. Repeat the active tab and alternate rapidly. Check a stationary dock, continuous capsule and live icons. Rotate and change text size. Check no blank frame, stuck screen, incorrect direction, unexpected intermediate visit, duplicate route or hidden focus. Final destination must match the last valid action.
5. Interrupt transitions with backgrounding, lock and account replacement. Check Android Back, half-screen swipe, native input ownership, dirty draft protection and final-item clearance.
6. Load Statistics once. Switch rapidly, revisit without skeletons, then change period, year and wallet. Verify charts, totals and history with exact amounts. Edit a synthetic transaction and observe invalidation. Disconnect and reconnect Wi-Fi, verify freshness messaging and no cross-account data. Check unconfirmed history and disabled wallet deletion.
7. Repeat separate screenshot, recording and recent-app checks in Tools > Security diagnostics. Check the requested generation and acknowledgement, then inspect actual output including an overlay. Restore local review if needed. Native acknowledgement alone is insufficient.
8. Check both themes, TalkBack, reduced motion, haptic preferences and keyboard. Compare perceived smoothness and overall quality in the minified runtime. Record functional results, ratings and any blocked native cases separately.

## Gate

Developer subsequently confirmed 14/14 executable checks with PIN deferred. See [R4](phase-2f4-r4-visual-hierarchy.md) for ratings and the current gate. Production NO-GO. Require renewed physical acceptance and separate local checkpoint approval. No Phase 2F.5. Preserve signed-build privacy, trusted password policy, invitation and OAuth controls, independent review, historical reconciliation, private storage and operational release gates. No new dependencies or production actions.
