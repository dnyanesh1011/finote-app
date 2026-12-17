# Phase 2F.3-R | Performance investigation

## A. Accepted evidence on main ee2f473

Started with 27 modified tracked files, four new, nothing staged and 208/208 tests in 31 files. Developer reported OnePlus 15R, Expo Go LAN, synthetic lab. All A1-A13 passed in order for navigation, dialogs, toasts, sheets, buttons, statistics, large histories, Home clipping, financial signs, historical guidance, loading/errors, accessibility and financial safety. 13 passed, zero failed, pending or unobserved. Unchanged results stand.

| Category | Original | Refined v1 |
| --- | --- | --- |
| Overall | Average | Average |
| Navigation | Good | Average |
| Sheets | Good | Average |
| Dialogs | Average | Average |
| Toasts | Average | Average |
| Statistics | Not assessed | Average |
| Micro-interactions | Not assessed | Average |
| Visual consistency | Not assessed | Average |

Refined slightly preferred. No other observations. Two subjective regressions. Zero of eight Excellent. No video supplied. Telegram remains qualitative. This initial trial left motion quality open. Production NO-GO.

## B. Evidence before calibration

- Measured by React harness with mocked native APIs. Five distinct notices mounted five original shells and one v1 shell. No device trace. Developer ratings above are subjective.
- Source and math. At half remaining travel and low positive speed, v1 square-root duration is 148.5 vs 105 ms for navigation and 205.1 vs 145 ms for sheets. As speed approaches zero from above, initial slope approaches zero. At zero the non-gesture curve uses a different slope and linear duration. V1 cancel varies with travel vs original 130 ms. This discontinuity is real. Its perceptual contribution is unknown.
- Source. Same native stack, hit band, direct tracking and parallax. Navigation crosses to JS for exit authorization and returns after animation for dispatch. Sheet release crosses to JS to lock dismissal. Recovery spring, handle arbitration, scroll surface and keyboard dismissal unchanged. Both overlay types mount a native modal and wait for onShow. Dialog actions claim immediately. A notification published during dialog retirement updates the same host and can rerender the unchanged dialog. Toast replacement reads UI progress from JS. Selection rebuilds SVG trend coordinates despite stable geometry. Charts already memoize domains. FlashList and owner subscriptions remain in place.
- Hypotheses. JS stalls during mount or subscription delivery, layout and onShow latency, overlapping dimming, shadows, translucency, elevation, SVG rasterization and development overhead could affect delivery. No evidence yet of a subscription surge, memory leak, specific Android refresh cap, native frame loss or an Expo Go ceiling. No basis for attributing subjective regressions to any one factor.

## C. Bounded diagnostics

Installed Reanimated exposes useFrameCallback and unregisters on unmount. Mount only during an explicit 8 s session (2048 intervals maximum). One UI to JS transfer at completion, nearest-rank percentiles and counts above 1.5 and 2.5 times observed median. No per-frame React updates or logging. Background or timeout discards session. Keep last three reports in memory. Compare JS 50 ms timer gaps and development subtree commits as separate signals. Counts include setup commits and exclude work outside the subtree. No sample proves native presentation, hardware refresh, individual dropped frames or input latency.

## D. Controlled scenarios

The installed Expo CLI advertises --go --lan --no-dev --minify. Plain --no-dev disables emulator guards. pnpm.cmd lab:benchmark uses a separate Metro cache and start-only transformer. It routes runtime imports directly to synthetic tools, rejects normal Firebase client resolution and preserves local upload and rates restrictions. The original lab network selection, in-memory Auth, demo project guard, address validation and relay isolation apply. The benchmark environment rejects export. Standard lab and normal exports use Expo defaults.

## E-I. Candidate decisions

- E. V2 reuses original cubic navigation entry and proportional exit with fixed recovery. Keeps single cancellation, 28-92 dp band, 8% reveal, keyboard rules, owner and draft gates.
- F. V2 restores original sheet entry and proportional speed-capped exit. Keeps v1 interrupted travel accounting, existing recovery spring, heading focus, close action and Back.
- G. V2 keeps the persistent toast shell and retargets directly to full visibility on replacement. Skips the v1 JS progress read and dip. Dialog motion stays fixed to isolate retirement workload. No animation authorizes a mutation.
- H. Removed the unused dialog layout callback while retaining sheet measurement. Memoized DecisionDialog for stable store and decision identity during pending toast delivery. Memoized SVG trend coordinates across selection-only changes, preserving selected points and exact values. No list or subscription changes.
- I. Original and v1 remain controls. At the original comparison stage Performance v2 was opt-in and production defaulted to v1. The final promotion below supersedes this decision. All profiles share immediate exactly-once decisions, safe financial presentation and accessibility.

### Overhead and runtime limits

Node 26.12.1 on the development host aggregated 2048 synthetic intervals (6 + (17i mod 23) ms) in 0.355 ms median and 0.671 ms p95 over 1000 runs after 100 warmups, during verification. Only the post-window computation was timed. The device cost of callback registration, sample writes, React Profiler and the JS timer is unknown. A callback loop may itself change idle cadence. Compare with sampling off. A 50 ms timer gap is a scheduling signal, not a CPU utilization measure. Native frame presentation and input-to-photon latency would require a separately approved device trace later. Do not lower the target or assume the maximum advertised refresh rate.

### Targeted phone protocol

1. Start pnpm.cmd lab on trusted private Wi-Fi. Scan the QR in Expo Go and require LOCAL LAB. Choose Standard. Set the same theme, font scale, haptics and standard motion each run. Keep battery mode and display settings fixed. Let seeding and initial loads finish.
2. More > Feedback examples shows the active profile. Use original motion selects Original. Use refined motion returns to v1. Use performance v2 selects the candidate. Change only between idle trials. The first scenario is Idle. Tap Next scenario until the displayed name matches. Tap Measure 8 seconds once, perform the task immediately and return to the panel after the window. The label selects a manual task, it never drives the account. Record the newest report before switching scenarios. Only three reports persist in memory. Discard background, interrupted or changed-profile runs.
3. Idle stays still. Forward opens Settings and returns by Back. Swipe back opens the same route and drags from inside 28-92 dp across half the width. Cancel swipe pulls a short distance slowly and releases, then regrabs. Repeat the same sequence at the same speed. Settings is the setting-modal route. Record the route. No saving.
4. Dialog opens Sample confirmation and cancels, then confirms once. Replace toast uses Sample success followed by four Replace motion notice taps. Open sheet opens Sample sheet and closes with Back. Recover sheet drags the handle briefly, releases, regrabs and then dismisses. Check scroll, keyboard and focus.
5. Statistics periods switches week, month, year and picks a point. Check exact line position and labels. Large history uses the 1,000 fixture, same wallet and two scroll flings. Check a press and slide-off, and reduced-motion Back and Close. Keep these targeted checks separate from the accepted financial suite.
6. Warm up once. Prioritize three windows each for swipe, cancellation and sheet recovery, counterbalancing profile order. Compare idle, dialog, toast and other scenarios as needed. Retain raw reports and compare median of repeated p95s and long-interval fractions at similar cadence. Note first runs separately. Repeat subjectively without sampling. Score all eight categories Poor / Average / Good / Excellent.
7. Stop only your lab with Ctrl+C. Run pnpm.cmd lab:benchmark and scan its new QR. Require LOCAL LAB and a Minified report. If either is missing stop. Repeat equal scenarios on fresh synthetic fixtures. Never run bare --no-dev. This uses production-mode JS in Expo Go, not a release build. Whether development overhead changes results awaits paired device reports.

## J. Verification and continuation | 2026-12-17

- Isolated demo-finote Firestore emulators:exec with pnpm exec vitest run passed 224/224 in 33 files. All 208 preserved, 16 additions. Includes financial operations 56, planner 13, reconciliation 10, navigation 11, feedback 19, motion presentation 9, motion comparison 7, sampling 8 and benchmark boundaries 4. Mocked v2 half-travel navigation 105 ms, cancel 130 ms and sheet 145 ms. Five v2 notices retained one shell. Queuing a notice during a decision left one dialog render in that harness.
- Isolated demo-finote-lab Auth and Firestore verification passed seven fixtures, both relays, review, replay and account checks. Firebase warned of another emulator instance. Separate ports kept the existing lab untouched. No services, rules, indexes, core financial utilities, dependencies or subscription semantics changed. Exact amounts, revision and replay protections, stable IDs, pending locks, acknowledgement, H2 hard-delete containment and H4 quarantine stand.
- TypeScript and strict ESLint clean after declaring the transformer CommonJS global. Expo dependencies compatible and Doctor 18/18. Android development JS and production Hermes exports passed. Original 37 lab, six feedback, seven motion and five benchmark markers all present in development and absent in production. Positive controls present. The isolated loopback Metro Android dev=false minify=true request returned HTTP 200 with LOCAL LAB, synthetic client, upload and rate guards and benchmark controls. No phone connection or execution was observed in this check.
- No device intervals were supplied. Subsequent ratings and the remaining gate are recorded below.

## Final gesture refinement | accepted

A. Rechecked main ee2f473, 32 tracked changes, 11 new files, no staging. Expo 54.0.38, Reanimated 4.1.5 and Gesture Handler 2.28.0. Prior suite 224/224 across 33 files. Preserve the 13/13 functional result and original vs v1 ratings above.

Developer-reported OnePlus 15R Expo Go LAN remediation results, all PASS. R1 navigation, R2 sheets, R3 dialogs, R4 toasts, R5 statistics, R6 micro-interactions, R7 financial safety and R8 accessibility. 8/8. Performance v2 significantly better. Minified significantly smoother. No other observations.

Final developer assessment of Performance v2 in minified Expo Go rated overall smoothness, navigation, sheets, dialogs, toasts, graphical statistics, micro-interactions and visual consistency Excellent individually. 8/8 Excellent. No other observations. Subjective objective achieved under those conditions. The three records overlap. The subsequent request for a wider start area is separate. No diagnostic samples supplied. No native frame or latency conclusions.

B. V2 now defaults in both lab modes and the application. Original and v1 remain lab comparisons only. No calibration changes. Half travel in ms for Original / v1 / v2 at low positive speed is 105 / 148.5 / 105 for navigation and 145 / 205.1 / 145 for sheets. Five vs one shell mounts is an 80% reduction in the renderer harness.

C. The Android detector is on the nested panel. Installed Gesture Handler checks hitSlop at initial native hit testing with inclusive bounds. Root tabs and Statistics charts have no panel pan. Native modal windows own overlays. Existing segments are presses, with no horizontal carousel or slider on nested screens. Protect text selection and retain single-pointer, direction, vertical failure and keyboard gates.

D. Local panel onLayout supplies the current width after layout, with window width at mount. Native hitSlop starts at max(28 dp, left safe inset) and ends at 50% of the measured panel. Disable empty bands. Only the down position qualifies. Continue beyond the band without cancellation. No overlay.

E. Text inputs in Android panels use a native handler blocking the parent pan. Keyboard, reduced motion, pending state, UID ownership, focus and route eligibility still gate recognition. Taps remain presses. Continue using the existing exit gate and full panel width for completion. No financial control flow changes.

F. Added geometry, native configuration, protected input, root, owner change, default v2 and relayout checks. Retained draft, pending, Android Back, overlay and reduced-motion regressions. Harnesses exercise policy and renderer wiring only.

G. Full isolated demo-finote regression 235/235 across 33 files, preserving 224 and adding 11 navigation cases. Financial operations 56, planner 13, reconciliation 10, navigation 22, feedback 19, motion presentation 9, comparison 7, benchmark sampling 8 and isolation 4. Isolated demo-finote-lab synthetic integration passed seven scenarios. TypeScript, strict ESLint, Expo compatibility and Doctor 18/18 passed. Minified loopback Android bundle passed synthetic client, lab, upload/rate restrictions and benchmark control checks. Android development JS and production Hermes exports passed. Positive controls present. Development 37/37 lab, 6/6 feedback, 7/7 motion, 5/5 benchmark. Production 0/55. Git tracked, cached and untracked whitespace checks passed. No device performance inferred.

H. Updated guide, development status, frontend, motion standard, roadmap, original gesture guide and both 2F.3 records. Preserve accepted financial and visual behavior. Keep the independent review, evidence inventory, trusted reconciliation and migration, coordinated rollout, trusted wallet lifecycle, recovery rehearsal, private storage, credential, privacy, release-build and pilot gates in the [production roadmap](production-roadmap.md).

I. Accepted protocol for reference. On OnePlus 15R run pnpm.cmd lab:benchmark on trusted private Wi-Fi, scan its QR in Expo Go, verify LOCAL LAB and choose Standard. Use default Performance v2. Leave diagnostics inactive. Start gestures on ordinary content away from fields and buttons. Reopen Settings after each exit.

| Gate | Path and action | Expected |
| --- | --- | --- |
| G1 | More > Profile > Settings. Start at 25% and drag right slowly | Follows finger through midpoint with live Profile reveal |
| G2 | Same route. Start at 45% and drag nearly to the right edge | Completes once to Profile |
| G3 | Same route. Start at 60% and drag right | No custom reveal or exit |
| G4 | Wallet > wallet with history. Scroll down, start at 40%, pull 15% and release slowly | Smooth recovery and retained scroll |
| G5 | Scroll that history vertically on the left. Select a Statistics point. Tap a Settings segment. Home > Add expense > Amount, type and select text | No unexpected Back or blocked interaction |
| G6 | Keep 0.29 in Amount. Hide keyboard using Android Back. Swipe from 40-45% on plain content and choose Keep editing | Discard prompt and exact retained amount. No save |
| G7 | Open the wallet picker on the expense form. Drag its handle and use Android Back. Back again and explicitly discard. Swipe right on Home | Sheet owns input, Back handles one layer at a time, root stays put |
| G8 | Repeat More > Profile > Settings with a slow pull and a fast flick from the new area | Excellent v2 continuity, single exit, no new bounce or delay |

## Developer acceptance and authorized local checkpoint

OnePlus 15R, minified Expo Go over LAN, Performance v2. G1 activation at 25% PASS. G2 activation at 45% PASS. G3 outside activation boundary PASS. G4 cancellation and continuity PASS. G5 scrolling and interactive controls PASS. G6 financial draft protection PASS. G7 overlay and Android Back PASS. G8 motion quality preservation PASS.

**8/8 PASS. Overall gesture quality Good.** No additional observations. Checkpoint closure explicitly authorized. The earlier eight Excellent ratings apply to the previous motion assessment. These acceptance records overlap.

Freeze v2, including the 16 dp rightward intent, 10 dp vertical and leftward limits, one pointer, initial touch region described above, 45% full-width completion, 140 ms velocity projection after 32 dp, reversal cancellation, 130 ms recovery and 8% parallax. Preserve input priority, scrolling, root and overlay ownership, native Back, reduced motion and accessible alternatives. No recalibration without explicit authorization for a demonstrated regression.

Use pnpm.cmd lab for debugging and functional checks. Prefer pnpm.cmd lab:benchmark for subjective motion and controlled comparisons. Sampling stays off unless requested. No physical diagnostics were supplied. Keep native presentation, refresh, memory, latency, long-run stress, large lists, overlay and navigation interactions, accessibility and standalone Android release checks in 2F.5.

The 2026-12-17 closure rerun matched section G in full, including 235/235 tests in 33 files, seven synthetic scenarios, zero type and lint errors or lint warnings, Doctor 18/18, Expo compatibility, both exports, the isolated minified bundle and 55/55 development versus 0/55 production markers. The emulator warned about another lab instance. Verification used separate ports. No physical tests repeated. Protected services, Firestore rules and indexes, money and reporting utilities, submission and draft hooks and lockfile remained unchanged. The only package manifest change adds lab:benchmark. The accepted 47 files exclude environment files, credentials, logs, exports and emulator state.

Local checkpoint on main directly after ee2f473ef7f25baf309ead2e7ffebbc763a82516, subject **feat(ui): refine premium motion, visual hierarchy and financial presentation**. Closure takes effect only with the commit matching the reviewed index tree. Find the exact checkpoint with git log -1 --format=%H --fixed-strings --grep="feat(ui): refine premium motion, visual hierarchy and financial presentation" main. No push. Stop here and await separate authorization for 2F.4 Profile and account security. Production remains NO-GO.
