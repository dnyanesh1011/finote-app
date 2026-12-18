# R5 motion engineering and device comparison

## Phase 2F.4 final acceptance

Developer-reported OnePlus 15R results

- Preferred motion profile: R5 A — Glide.
- Animation smoothness: Excellent.
- Previous freezing sensation: Completely eliminated.
- Runtime tested: Standard Expo Go runtime.
- Physical regression verification: All seven checks tested and passed.
- Checkpoint closure authorized: Yes.

| Physical regression | Result |
| --- | --- |
| Financial correctness | PASS |
| Biometric authentication | PASS |
| Screenshot, recording and recent-app privacy | PASS |
| Account isolation | PASS |
| Reduced motion and accessibility | PASS |
| No transition flashing | PASS |
| No repeated Statistics loading | PASS |

Glide is the root-tab default in the app and lab. Keep the physically accepted 245ms directional curve, opaque theme surfaces, single persistent capsule, refined icons and navigator-owned interruptions. Only the synthetic lab offers R4 and Inset selection. Performance v2 remains the modal and half-screen gesture system.

The symptom resolution is subjective. Its precise cause remains unconfirmed. R5 physical evidence covers standard Expo Go only. Minified device evaluation, signed standalone testing and native frame-pacing verification remain open. Bundle checks establish isolation only.

## Final verification

After Glide promotion the isolated demo-finote suite passed 301/301 across 38 files. This includes financial operations 56, migration planner 13, wallet reconciliation 10, account session 19, device security 3, security remediation 8, navigation 22, tabs 13, motion comparison 7 and benchmark 9. Seven isolated lab scenarios passed. TypeScript, strict ESLint, Expo dependencies and Doctor 18/18 passed. Android Hermes marker checks found 72/72 in development and 0/72 in production. The minified synthetic bundle passed 20/20 marker checks.

Expo emitted the development graph as JavaScript. The installed React Native Hermes compiler produced 22,776,473 bytes of development bytecode. The production Expo export produced 13,225,465 bytes of bytecode. Verified both Hermes headers and repeated isolation checks on bytecode. The separate benchmark bundle check verifies packaging only. No physical minified R5 result. Existing lab services were left running while the isolated demo emulators used separate ports.

## Closure history

| Stage | Outcome |
| --- | --- |
| 2F.4 | Profile, editing, security and privacy. Initial 9/10 with password change P5 open. |
| R1 (2F.4-R) | Password change passed. Recovery and material remediation. 12/13 with capture review R9 open. |
| R2 | Capture policy and material refinement accepted 16/16. |
| R3 | Authentication, dock and retained Statistics accepted 14/14 executable checks. Local PIN explicitly deferred. |
| R4 | Opaque scene compositing and hierarchy accepted 18/18. Flashing eliminated. |
| R5 | Glide selected. Seven checks passed. Local closure authorized. |

## Production NO-GO

Require independent financial and security review, trusted historical currency reconciliation and migration, trusted wallet lifecycle operations, coordinated client and Firestore rules rollout, and backup and restore rehearsal. Keep client wallet deletion and public receipt and profile uploads disabled. Require private storage, native Google authentication verification, trusted password-policy enforcement, secure PIN architecture, invitation controls, account deletion and retention decisions, monitoring and operational readiness. Require signed standalone Android validation including privacy, native performance and frame pacing, and explicit pilot authorization. Phase 2F.5 requires separate instructions.

## Pre-acceptance investigation

Developer-reported R4 physical acceptance on OnePlus 15R was 18/18 with zero failures and flashing eliminated. Typography, Settings, dark appearance, toast look and motion, glass selector and Statistics were Excellent. Light appearance, both tab directions, live icons and overall experience were Good. The remaining symptom is perceived freezing. No device trace establishes a single cause. R4 was the comparison baseline before Glide promotion. Production NO-GO.

## Findings

| Evidence | Pipeline stage | Finding |
| --- | --- | --- |
| Verified in source | Input | Dock Pressable starts scale feedback on press-in. Release emits cancellable tabPress, one selection haptic on a valid change and navigator dispatch. Press handlers still need JS. No input lock or animation-completion gate. |
| Verified in source | Navigation | Expo Router forwards layout and options to installed bottom-tabs. BottomTabView uses native signed progress for previous and focused routes and snaps unrelated routes. First access can mount a lazy route. Navigator timing can retarget position without guaranteeing velocity. An interrupted third destination can expose the opaque canvas. |
| Verified in source | Icon start | R4 assigns maximum deformation then schedules a spring. Statistics bars add up to 64ms stagger. Candidates animate into a smaller pose immediately and return without a delayed start. |
| Experimentally supported | React work | Before memoization, two mocked phosphor glyphs rendered 28 times on 14 updates. The same sequence now renders them 13 times under each profile. Stable scalar props allow unchanged icons to skip work. This counts render calls only. |
| Disproved for the tested warm path | Repeated Statistics loading | Renderer probe measured one presentation mount, three renders, one subscription and zero return skeletons, including the extended rapid sequence. Period replacement and account changes drop previous results. Route owner key, feed and chart memoization remain intact. |
| Verified in source | Layout and compositing | Equal measured frames reuse their existing object. The spring drives a transform, with fixed dock dimensions and stationary opaque backing. Android has no dock blur. No per-frame SVG creation or JS render-time shared-value read in tab movement. |
| Suspected | Physical pacing | JS dispatch contention, first mount, SVG construction on data changes, native attachment, layer overdraw, shadow compositing, UI scheduling and development overhead may contribute. Independent Android GPU and presented-frame measurements are unavailable here. |

The 14 updates after Home are Statistics, Wallet, More, Wallet, Statistics, Home, More, Statistics, Wallet, Wallet, Home, Statistics, Home, Statistics. The renderer checks a stable capsule, icon nodes, selected state and glyph counts. Statistics uses a separate retained-route harness with mocked snapshots.

## Motion contract

| Interaction | Implementation |
| --- | --- |
| Press and release | Existing Performance v2 clamped springs, 0.97 press scale and immediate pressed state. Single acknowledgement on accepted actions. |
| Icon | 170ms selection scale. Candidates use 68ms compression and 125ms release. Home compresses 7.5%, Wallet lifts 1.8dp, bars scale from the bottom at different depths, More cells move 0.85dp per axis. Stable 23dp geometry. |
| Selector | One measured capsule spring with mass 0.8, damping 30 and stiffness 420. Assign a new target directly to preserve spring continuity. Theme segments keep one measured target. |
| Tab | R4 Accepted uses native full width, 260ms cubic out. R5 A / Glide keeps full travel with monotone Hermite easing, initial normalized slope 1.9, 245ms. R5 B / Inset uses navigator cut plus incoming Reanimated travel, 10% width capped at 40dp, 210ms maximum. |
| Content and feedback | Existing content appearance 165ms, sheet 290ms, dialog 210ms, toast 220ms in and 175ms out. Keep replacement safeguards, critical errors and owner checks. |
| Gesture | Preserve Performance v2 modal 210ms forward, close proportional to remaining distance, 130ms cancellation, existing release thresholds and sheet velocity handling. No changes to half-screen bounds or dirty and pending exits. |

Inset keeps an opaque navigator scene behind incoming content. The layout observes the last committed index solely to derive direction. No additional route state, timers or queue. Same-direction interruptions carry remaining displacement and shorten timing by the square root of the remaining fraction. On reversal the new destination enters from the appropriate side. Timing does not promise instantaneous velocity continuity. Width changes, cover and reduced motion clear displacement. Both candidates share icon changes. Compare A with B to isolate travel. All profiles share render optimizations and light materials.

Analytic displacement in dp for a 400dp viewport starting at rest of the interface, sampled by elapsed time independently of refresh rate. These are curve evaluations, not phone observations.

| Profile | 50ms | 100ms | 150ms | End |
| --- | ---: | ---: | ---: | ---: |
| R4 | 189.2 | 306.8 | 369.7 | 400 |
| Glide | 141.4 | 254.2 | 336.2 | 400 |
| Inset | 16.2 | 28.5 | 36.5 | 40 |

## Interaction and optical audit

Primary, secondary, icon, Back, visibility and authentication actions share press, repeat guards, loading and disabled semantics. Ledger tiles cover wallets and pickers. Transaction rows use lightweight color feedback with one selection tick. Native switches, date controls and input focus retain platform behavior. Amount and category entry retain validation and keyboard ownership. Chart selection ticks only on an actual change. Dialogs, sheets, draft exit, biometric lock, Settings and toasts retain accepted behavior. No additional idle loops, texture flags or blanket list animations.

Light dock and controls now use separate neutral tints, stronger neutral boundaries, softer floating elevation and a lower-chroma financial gradient. Raised press surfaces stay distinct. Ink, violet, semantic financial colors, typography and dark palette stay unchanged. Contrast tests cover standard text on panels, gradient stops and dock plus selected accent and action labels. Inspect edge visibility, focus, disabled and pressed states on the phone.

## Device protocol

1. Run pnpm.cmd lab on trusted Wi-Fi. Open Expo Go and require LOCAL LAB. Choose Standard. Keep Performance v2, refined materials, text size, theme, battery mode and orientation constant. Use synthetic data only. Never reset fixtures between profiles. Keep capture available through Tools > Security diagnostics. Stop recording during timing comparisons.
2. Select LOCAL LAB > Tools > Tab motion laboratory. Choose R4 Accepted, R5 A / Glide or R5 B / Inset. Return to app. Do a cold first visit separately, then warm all four tabs. For subjective runs leave sampling off. Run R4, A, B and then B, A, R4. Stop the launcher before running pnpm.cmd lab:benchmark. Repeat separately in minified Expo Go. Never use a bare production launch.
3. From Home traverse all tabs forward then reverse. Repeat the 14 selections above, alternate Home and Statistics quickly, jump Home to More and back, reselect the active tab. Interrupt with orientation change, background, lock and account switch. Check immediate press, direction, label and capsule alignment, final focus, no flashes, gaps, stale touches, queues or return skeletons.
4. Open and close a transaction, complete and cancel half-screen Back, try a dirty draft and pending save. Exercise category sheet recovery, date, amount, keyboard and chart selection. Check Statistics periods and UTC history. Test appearance changes and toast replacement using Tools > Show feedback examples in More. Compare scrolling on Standard and separately on 1,000 transactions with final row visible.
5. Repeat with reduced motion, TalkBack, large text, both themes and haptics off. Verify biometric cancel, retry, password fallback, protection and synthetic review including screenshots, recording and recents. Verify masked amounts, exact decimal add and reversal, currency quarantine, disabled wallet deletion and account isolation. Keep PIN deferred.
6. For separate diagnostic runs start at the same destination. Open Tab motion laboratory, cycle Next scenario, then Measure 8 seconds. Tools closes automatically. Reproduce one action family per window. Include idle, directions, alternation, jumps, dock/icons, modal entry/exit, swipe completion/cancel, dialog, sheet open/recover, reports, history, theme and toast replacement. Return to Tools after eight seconds. Record each result before the latest three roll off. Repeat three times per profile and scenario. Keep the same Tools-close overhead for idle. Discard backgrounded or interrupted setup runs.
7. Record runtime, profile, fixture, cold/warm, scenario and ratings for touch, forward, reverse, rapid switching, icon craft, dock coordination, gesture continuity, scroll, freezing, light appearance and overall quality. Record functional failures separately. Reject any security, financial, accessibility, retention or flashing regression. Choose a default only after repeatable phone evidence and explicit approval.

## Measurement boundaries

Sampling is opt-in. The UI worklet collects up to 2,048 callback intervals or eight seconds. It publishes once with median, nearest-rank p95 and p99, maximum and counts above 1.5 and 2.5 times the observed median. Compare against idle for each runtime. A median can itself shift with load or variable refresh. No fixed refresh target is assumed. The JS metric is the maximum observed 50ms timer gap. React Profiler counts subtree commits in development only. Tab mounts count scene effects. Feed starts and stops count useFirestoreData listeners across the sampled subtree. Capsule cancellations are unfinished spring callbacks arriving inside the same session, excluding other animations. None of these count dropped display frames, native input latency or GPU utilization. No per-frame React updates, console stream, user data or persisted samples.

## Historical pre-promotion verification and files

Local verification passed 301/301 in 38 files, including eight added cases over 293. Synthetic lab integration passed seven scenarios on separate ports. TypeScript, strict ESLint, Expo dependency compatibility and Doctor 18/18 passed. Android development JS 14,053,205 bytes with 72/72 lab markers. Production Hermes 13,225,366 bytes with 0/72. Isolated minified benchmark bundle passed 20/20 marker checks. Tracked, staged and untracked whitespace checks passed. No staged files. Subsequent physical results are recorded above.

- Tab choreography and optics in app/(tabs)/_layout.tsx, utils/tab-motion.ts, components/live-tab.tsx and components/ui/tokens.ts.
- Stable optional observer in context/lifecycle.ts and hooks/use-firestore-data.ts. Lab selection and counters in dev/lab-tools.tsx and dev/motion-benchmark.tsx.
- Exclusion gate in scripts/check-feedback-export.mjs. Tests in tests/tabs.test.mjs, tests/report-retention.test.mjs and tests/motion-benchmark.test.mjs.
- Handover in AGENTS.md, .agents/skills/finote-liquid-glass/SKILL.md, docs/development-status.md, docs/motion-design-system.md, docs/glass-design-system.md, docs/phase-2f-roadmap.md and R4/R5 records.

The emulator CLI detected another instance of the demo lab. Existing services were left alone. The benchmark gate verifies the synthetic bundle graph. Native timing remains device work. Preserve signed-build privacy, trusted auth and storage, historical reconciliation and operational release gates.
