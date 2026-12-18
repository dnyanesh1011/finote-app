# Phase 2F.5 | Integrated verification

**Phase 2F.5 and Phase 2 closed locally. Production NO-GO.** Started on clean main at 16e47daa6c7ce1ec0f4057e60081ad88b925ad59, eleven commits ahead of the local origin/main reference. The checkpoint recorded 301 tests, Doctor 18/18, development and production marker counts of 72 and zero, and 20 benchmark markers. Its standard Expo Go R5 acceptance was 7/7, Excellent smoothness and user-reported elimination of freezing. The following results cover the integrated change set separately.

## Final automated gates

| Gate | Result |
| --- | --- |
| Isolated demo-finote Firestore suite | 317/317 in 38 files, zero skipped, 16 additional cases |
| Included financial suites | 61 financial operations, 13 migration planner, 10 reconciliation |
| Included account suites | 20 session, 21 account UI, 8 security remediation, 4 device security, 4 account export |
| Included navigation and motion | 23 navigation and layer, 14 tabs, 7 comparison, 9 benchmark, 2 report retention |
| Synthetic demo-finote-lab | 7/7 scenarios, relays, profile, password recovery, owner and sign-out checks |
| TypeScript and ESLint | tsc --noEmit passed, strict lint zero errors and warnings |
| Expo | Compatible dependencies, Doctor 18/18 |
| Development Hermes | Expo development JS compiled by installed Hermes compiler. Header verified, 16,693,518 bytes at closure (earlier run 22,778,983 bytes), 72/72 synthetic markers |
| Production Hermes | Expo bytecode header verified, 13,227,135 bytes, 0/72 synthetic markers |
| Minified runtime packaging | Loopback synthetic Metro 20/20 markers |
| Git | Tracked, staged and new-file whitespace checked. Local checkpoint approved. |

The closure scan reconstructed the lab probes from source and used the maintained feedback export lists. Raw lab. also occurs twice in production within culori.oklab color conversion names. Rechecking with a leading letter boundary excluded those two unrelated matches. No lab prefix remained. The 72 markers comprise 37 lab, 11 benchmark, 7 motion and 17 feedback and privacy checks. The production graph excludes the lab entry points for synthetic Firebase configuration, credentials, fixtures, comparison controls, sampling, feedback examples and capture review. Marker checks and import boundaries provide scoped evidence, not an exhaustive secret audit or native enforcement proof. Production defaults to requesting protection. All checks used synthetic inputs with dotenv disabled. No rules or indexes were deployed.

During verification the new workflow initially reused a previous test's mocked Firebase owner in the full run. Resetting the dynamically imported wallet service at the test boundary fixed isolation. Duplicate Firestore test imports were consolidated for strict lint. The final full run includes both disconnected-client tests.

## Ownership and coverage matrix

| Boundary | Owner, dependency and failure boundary | Automated evidence | Device work |
| --- | --- | --- | --- |
| Launch and account | app/_layout.tsx mounts one AuthProvider. Firebase identity, generation, profile revision and the current user object govern asynchronous work. The keyed security gate and stack reset on UID change. | account-session and account-ui exercise initial state, delayed profile, sign-out, login outage, replacement during verification and recovery, credential validation and neutral errors. Emulator recovery uses synthetic actions. | B, C |
| Wallets and reports | WalletProvider shares owner-filtered wallet data. Home limits recent entries to 30. Wallet history depends on UID and wallet. Statistics retains one report per owner and UTC range. useFirestoreData hides replaced queries and ignores disposed callbacks. | dashboard-lifecycle, ledger-lifecycle, ledger-render and report-retention check stale snapshots, retry, metadata, owner replacement and local recomputation. | A, C, D |
| Financial mutation | The form locks a submission and the shared exit gate. Services check UID, explicit currency, safe minor units, expected revision, replay ID and tombstones. Firestore transactions and emulator rules protect paired effects. | financial-operations checks creation, races, zero, decimal values, large amounts, invalid precision, ownership, conflicts, quarantine and blocked wallet deletion. | A, C |
| Routing and feedback | Navigator owns selection. The exit gate owns draft and pending decisions. FeedbackRoot owns one UID-scoped store. Covered prevents protected toast announcement. | tabs, navigation-layer, submission, feedback-host, feedback-wallet and device-security cover interruption, cancellation, stale calls, late confirmation, lock and repeated transitions. | B, D |
| Privacy and preferences | Device preferences store theme and motion. AccountVisibility masks before account-specific load. DeviceSecurity covers the tree and accessibility during background and lock. Strong biometric verification or explicit online password fallback must succeed. | device-security checks capture policy acknowledgement, failure, stale verification and one-shot prompt. Account tests check masking and reduced-motion paths. | B, F. Native protection and OS previews require direct observation. |
| Search and export | Server pages are scoped to UID. Export checks session identity and explicit Android local folder choice before reading and writing. CSV rejects duplicate and foreign rows. | account-export, local-export and utilities check folder cancellation, scope, replacement and errors. Financial tests exercise actual CSV serialization from emulator snapshots. | A, B. An OS write already dispatched cannot be recalled. |
| Lab and performance | Metro compile-time gates and synthetic transformer isolate demo services. Benchmark uses opt-in bounded windows, session-specific counters and discards backgrounded windows. | Lab initialization, boundary tests, bundle marker gates, mock frame windows and renderer probes. | E. Both runtimes require device evidence. |

## Defects and remediations

The classification covers reproduced behavior. No P0 or P3 issue was established in this pass. Absence of a finding is not release assurance.

| ID | Reproduction and actual result | Expected result, correction and source | Regression and residual limitation |
| --- | --- | --- | --- |
| P1-1 | Seed and cache a 0.29 transaction. Disconnect client A after the tombstone read. Client B deletes it. A retried the original ID and reported success from cached data even though the server had reversed it. | Only acknowledge verified replays. services/financial-operations.ts now requires server reads for both preflight documents. Financial arithmetic, atomic writes and rules are unchanged. | financial-operations, obsolete cached replay. A hook controls disconnect timing around real emulator reads. Reconnect still rejects the tombstone. Server state can change after any successful read. |
| P1-2 | Cache a wallet, disable the Firestore client network and rename it. The listener reported a pending local mutation and the save waited for reconnection. | Reject disconnected preflight and avoid queued edits. services/wallet-service.ts requires a server snapshot and commits metadata through an online transaction with a session identity check. | financial-operations, disconnected cached document. Reconnect leaves the name unchanged until an explicit online retry. Already dispatched commits still need reconciliation. |
| P2-1 | Choose Jan 15 local midnight at UTC+05:30. The form displayed Jan 14 while the submitted UTC date was Jan 15. | app/(modals)/transaction-modal.tsx now projects picker calendar fields to UTC midnight for display just as it does on save. | account-ui models the offset independently of host time zone. Check the system picker physically. No historical dates changed. |
| P2-2 | Send empty cache snapshots before server synchronization. Home and Wallets instructed an existing user to start over. Recent activity and history had no cache status. | app/(tabs)/index.tsx and hooks/use-ledger.ts enable metadata updates. components/dashboard.tsx, wallets.tsx and statistics.tsx distinguish unconfirmed emptiness from a server result and show recovery actions for interrupted retained history. | dashboard-lifecycle and ledger-render. Cached content can be incomplete. Cross-query snapshots may arrive at different times. |
| P2-3 | Resolve a notice while Covered is true. AccessibilityInfo announced it despite visual shielding. | components/ui/feedback.tsx pauses the toast announcement and timer under cover. Resume for the same owner and discard on replacement. | feedback-host checks a five-second cover, same-owner recovery and owner change. OS speech already dispatched cannot be recalled. |
| P2-4 | Submit with a focused note and a delayed response. The note retained its editable contract while the rest of the draft was frozen. | Disable note editing during save in app/(modals)/transaction-modal.tsx. Preserve amount, note and ID after failed confirmation. | account-ui checks two immediate submissions, blocked exit, exact retry and one dismissal. Verify keyboard behavior on Android. |
| P2-5 | Inject a wallet subscription failure in the transaction form. Its raw service message was bound directly to the notice and no local retry was provided. | app/(modals)/transaction-modal.tsx uses a generic wallet retry action and warns on cached wallet data. | account-ui checks raw message suppression and invocation of the supplied retry. This does not guarantee transport recovery. |

## Financial and recovery evidence

The integrated emulator workflow creates an INR wallet with the real service, alongside USD 11.00 and a quarantined legacy wallet. It checks dashboard and wallet projections, activity rows, reporting buckets, formatting and CSV after each operation. Expected INR balance progresses through 0.00, 1.25 after a duplicate burst, 0.96 after 0.29 expense and fresh-client replay, unchanged after rejected 0.97 overdraft, 0.00 after editing the expense to 1.25, 1.25 after deleting the reviewed revision and 0.00 after reversing income. The stale revision fails. A separate three-way race permits one winner and checks the stored row and wallet before final reversal. Renderer suites cover presentation separately. This is not a continuous live phone trace.

Local cancellation can drop an unsubmitted action or a stale callback. It cannot revoke a server write already submitted. A lost acknowledgement is modeled by discarding a successful result and replaying the same ID from another client. A fresh client is not an Android process restart. The open transaction form retains its ID in memory. Only the wallet creation request token persists across a restart. After termination, reconnect and inspect history and balances before re-entering any transaction. Never assume a fresh form can deduplicate an older request. No offline financial queue or persistent draft store was introduced. No universal latency bound is established for a pending SDK request. Repeat prolonged loss and restart on signed Android.

## Rendering and interaction evidence

- Warm report harness with 120 forced parent updates recorded 120 Profiler subtree commits, one presentation mount, three presentation renders including initialization, one listener start, zero stops during the warm phase and no loading resets. With retry and owner replacement there were three starts and three stops by teardown, peak one active. The harness drives parent updates, not a native navigator.
- Sixty alternating tab selections with theme changes and twelve covered updates kept one selector and one selected route. Twenty-five interrupted and completed modal visits dispatched 25 exits and cleaned up 50 keyboard subscriptions. Twelve lock cycles during one deferred submission kept one dispatch. Native prompts, SDK callbacks and navigation are mocked in these probes.
- Metadata-only changes reused partition and aggregation. Changed input recomputed both. The chart selection test retained the line geometry. The list harness uses 0, 10, 100 and 1,000 records and a bounded mock viewport. This does not measure native virtualization, offscreen work or memory. The v2 five-notice sequence retains one shell.
- Shared typography, 48dp controls, accessibility names, masked amounts, stacked layout, keyboard and focus paths were inspected across authentication, lock, Home, wallet/detail, reports, transaction entry, More, Settings, profile, Help, dialogs, sheets and toasts. Renderer and token tests cover selected paths, including 4.5:1 text contrast on tested backgrounds. See group F for Expo Go acceptance. Recheck platform behavior on signed Android.
- Preserve opaque 245ms Glide, Performance v2, half-screen swipe-back, capsule, live icons and the Liquid Glass skill. No native frame-callback sample was available. Median, p95, p99, maximum, long intervals, JS gaps, actual displayed FPS, input latency, native memory and compositor behavior remain unmeasured here.

## OnePlus 15R physical acceptance

The user reported both complete Expo Go passes over private LAN with isolated synthetic accounts and Firebase emulators. Standard and minified each passed A 6/6, B 5/5, C 5/5, D 5/5, E 4/4 and F 4/4. Each passed 29/29 with zero failed and zero pending. Combined 58/58 PASS, zero failed, zero pending. No additional observations. Local checkpoint closure explicitly authorized.

The original protocol groups actions by A-F. The following case labels map those groups to the reported counts. Results reflect the user's all-pass report. No separate device traces, elapsed times or telemetry were supplied. Both extended interaction passes are functional evidence only. Signed standalone Android acceptance remains open.

| Case | Group | Protocol scope | Standard | Minified |
| --- | --- | --- | --- | --- |
| A1 | Financial lifecycle | Synced empty guidance and INR wallet creation | PASS | PASS |
| A2 | Financial lifecycle | Decimal income, expense and duplicate tap | PASS | PASS |
| A3 | Financial lifecycle | Edit, delete and reconcile totals, date, history and CSV | PASS | PASS |
| A4 | Financial lifecycle | Reject unsupported precision and overdraft | PASS | PASS |
| A5 | Financial lifecycle | Separate currencies and quarantine unverified history | PASS | PASS |
| A6 | Financial lifecycle | Keep client wallet deletion unavailable | PASS | PASS |
| B1 | Authentication and privacy | Strong biometrics, cancellation, retry and online fallback | PASS | PASS |
| B2 | Authentication and privacy | Immediate background lock with draft or sheet and covered announcements | PASS | PASS |
| B3 | Authentication and privacy | Screenshot, recording and recent-app protection request | PASS | PASS |
| B4 | Authentication and privacy | Masked account replacement and late feedback isolation | PASS | PASS |
| B5 | Authentication and privacy | Synthetic password change and recovery | PASS | PASS |
| C1 | Network interruption and recovery | Interrupt a financial save without premature success | PASS | PASS |
| C2 | Network interruption and recovery | Disconnected rename avoids queued changes | PASS | PASS |
| C3 | Network interruption and recovery | Reconnect and check history and draft before retry | PASS | PASS |
| C4 | Network interruption and recovery | Restart after uncertain acknowledgement and reconcile | PASS | PASS |
| C5 | Network interruption and recovery | Loading, error and retry scenarios | PASS | PASS |
| D1 | Application lifecycle and navigation | Traverse tabs both ways and jump rapidly | PASS | PASS |
| D2 | Application lifecycle and navigation | Switch theme, lock and resume with correct focus | PASS | PASS |
| D3 | Application lifecycle and navigation | Repeated modal opening and closing with swipe cancellation | PASS | PASS |
| D4 | Application lifecycle and navigation | Dirty discard and pending Back handling | PASS | PASS |
| D5 | Application lifecycle and navigation | Interrupted sheets and toast replacement | PASS | PASS |
| E1 | Extended interaction and performance | Cold and warm visits with retained Statistics | PASS | PASS |
| E2 | Extended interaction and performance | Repeated transaction and modal interactions | PASS | PASS |
| E3 | Extended interaction and performance | Report, theme, navigation and recovery cycles | PASS | PASS |
| E4 | Extended interaction and performance | Large histories, local export and return to warm use | PASS | PASS |
| F1 | Accessibility and visual consistency | Light, Dark and System with large text and masking | PASS | PASS |
| F2 | Accessibility and visual consistency | TalkBack, focus and error announcements | PASS | PASS |
| F3 | Accessibility and visual consistency | Reduced motion and reachable targets | PASS | PASS |
| F4 | Accessibility and visual consistency | Keyboard access and final row visibility | PASS | PASS |

## Original OnePlus 15R protocol

The durations and sampling instructions below describe the planned procedure only.

Use only trusted Wi-Fi, Expo Go and the LOCAL LAB banner. Run pnpm.cmd lab first. Stop that launcher before pnpm.cmd lab:benchmark. Use Standard unless specified. Compare the same theme, font scale, fixture, Glide and Performance v2. Use synthetic data exclusively. Never record passwords, recovery links or codes. Record runtime, case, expected and observed result, pass/fail/blocked and recovery separately.

| Group | Sequence and expected outcome |
| --- | --- |
| A. Money | Empty shows first-wallet guidance after sync. Create INR wallet. Repeat the decimal sequence above with a double tap, edit and delete. Check Home, Wallet, Statistics, history, note date and private local CSV after each acknowledgement. Try 0.001 and overdraft. No balance change. Mixed currencies stay separate. Historical records stay reviewable and excluded. Wallet deletion remains unavailable. |
| B. Auth and privacy | Standard, enable strong biometrics and immediate lock. Cancel, fail, retry, then verify explicit online fallback. Background with an open draft and a sheet. In Tools > Security diagnostics request protection. Inspect screenshot, recording and recents separately. Nothing sensitive visible or spoken under cover. Switch accounts while masked and after submitting. No previous data or late notices. Test password change and recovery using a disposable synthetic identity. No actual delivery inference. |
| C. Network | After loading, interrupt connectivity briefly without stopping the emulators. Try save and wallet rename. Expect no premature success or duplicate. Reconnect, verify history before retry and check draft recovery. Repeat with a restart after an uncertain response. Check Loading and Error and retry fixtures. Do not count a Metro disconnect as a Firestore result. Record stalled duration, retry and recovery. |
| D. Navigation | Traverse all tabs both ways, jump and alternate rapidly, switch theme, lock and resume. Try repeated open/close, swipe cancellation, dirty discard, pending Back, interrupted sheets and toast replacement. Expect correct final focus, opaque scenes, no repeated Statistics loading and no obsolete dismissal. |
| E. Performance | In each runtime run the session below. Compare cold and warm visits separately, sampling off for subjective ratings. In Tools > Tab motion laboratory use separate Measure 8 seconds windows for idle, rapid tabs, large scrolling, Statistics, modal, swipe and theme. For submission use a prepared form and label the result manually. Capture the last three results before they roll off. Background cancels a sample, so compare idle before and after resume. |
| F. Accessibility | Light, Dark and System, large text, TalkBack, reduced motion and keyboard. Inspect auth, lock, all tabs, entry, Help and overlays. Confirm legible full amounts or correct masking, reachable last rows, announced errors, focus restoration, usable targets and no decorative travel under reduced motion. |

**40-minute repeatable session in each runtime.** Minutes 0-5 establish idle, launch and warm tabs. 5-13 perform three exact create/edit/reverse cycles on a dedicated synthetic wallet. 13-19 change report scope, navigate rapidly and switch themes. 19-25 lock, cancel, resume and change accounts. 25-30 interrupt Wi-Fi, reconnect and check history before retry. 30-36 open 1,000 transactions and scroll both histories to the end and back. 36-40 return to Standard, export locally, repeat the warm sequence and compare responsiveness. Stop on unexpected private data, unexplained mutation or duplicate.

Record median/p95/p99/max callback interval in ms, counts above 1.5x and 2.5x observed median, maximum 50ms timer gap, React commits where available, scene mounts, feed starts/stops and interrupted capsule springs. Each sample caps at 2,048 intervals. Compare like windows against idle. Account for initial Tools dismissal. No per-frame logs. Callback gaps are not displayed frame drops. Document persistent growth, stale views and any regression. Do not infer absence of a memory leak.

## File inventory

- Data and services: services/financial-operations.ts, services/wallet-service.ts, hooks/use-ledger.ts.
- Screens and feedback: app/(tabs)/index.tsx, app/(modals)/transaction-modal.tsx, components/dashboard.tsx, components/wallets.tsx, components/statistics.tsx, components/ui/feedback.tsx.
- Tests: tests/financial-operations.test.ts plus .test.mjs files for account-session, account-ui, dashboard-lifecycle, device-security, feedback-host, ledger-render, navigation-layer, report-retention and tabs.
- Documents: this report, docs/development-status.md and docs/production-roadmap.md. Closure adds AGENTS.md, docs/phase-2-completion.md, docs/phase-2f-roadmap.md, docs/financial-integrity.md, docs/authentication-security-architecture.md and docs/motion-design-system.md.

## Decision

Seven confirmed defects corrected with passing regressions. Both physical passes and local closure approved. See the [completion report](phase-2-completion.md) for checkpoint identification and the gated handoff. Phase 3 is unauthorized. Production NO-GO. See [production roadmap](production-roadmap.md) for separate release gates.
