# Phase 2F.4-R4 | Visual hierarchy and scene compositing

Phase 2F.4 closed locally. See [final R5 acceptance and outstanding gates](phase-2f4-r5-motion.md) for the current decision. Earlier acceptance and authorization notes below are historical. Production NO-GO.

R3 accepted by the developer on the OnePlus 15R, 14/14 executable checks. Local PIN deferral accepted. Lock design Excellent, forward and reverse transitions Average, overall Good. R4 subsequently passed 18/18 physical checks, including elimination of transition flashing. See [R5](phase-2f4-r5-motion.md) for ratings and remaining motion work. Checkpoint on hold. Production NO-GO.

## Source evidence

The report identifies grey overlap at 2.74, 3.92, 5.88, 6.47 and 7.84 seconds. The recording was unavailable for independent frame inspection. The verified blending mechanism was in utils/tab-motion.ts. The installed bottom-tabs BottomTabView animates previous and focused routes in parallel, places the focused native screen above its peers and applies sceneStyle to the entire Screen. Uninvolved routes receive an instant target. Inactive screen attachment depends on progress and platform. An opaque child canvas cannot cancel parent opacity.

At signed progress -0.5/+0.5 the old 400dp scene offsets were -40/+40. Both trees occupied the same 320dp with opacity 0.8 each. Standard alpha composition there allowed 16% of the lower scene and 4% of its backdrop through the foreground. This explains a possible double image without requiring a native detach bug. No independent evidence of a stuck style, native detachment fault or duplicate navigation state.

R4 uses signed full-width travel, no animated scene alpha, and the same opaque theme canvas at viewport, navigator scene and content. The viewport clips overflow. At the same progress offsets are -200/+200. Paired scenes meet edge to edge. Forward moves left and reverse moves right. Cubic deceleration over 260ms keeps the native driver. Focus controls touches and accessibility. No second router or transition queue. Unmeasured width, shield and reduced motion disable travel. During a third-route interruption the navigator can snap a previous participant away before the new pair align. The opaque canvas covers any gap. Confirm actual frame continuity, first lazy mount and native attachment on device.

tests/tabs.test.mjs compares both offset functions on Home > Statistics > Wallet > More > Wallet > Statistics > Home > More > Statistics > Wallet > Wallet > Home > Statistics > Home > Statistics. The comparison uses six normalized samples per moving pair. It also exercises partial progress retargets, final position, inactive focus guards and stable dock nodes. These are model and renderer checks. They cannot measure displayed frames or input latency.

## Presentation audit

- Shared Label and Header use Inter with native scaling. Screen titles 27sp, sections 19, subsections 16, primary labels 15, support 13 and metadata 12. Financial display 34 with existing digit-aware sizing, grouping, wrapping and masking. Preserve 48dp actions and stacked options.
- Light canvas #F6F6FA, white panels, #EFEDF5 raised, #191822 ink and #F1EDF9 dock. Darker secondary #5D5B68, violet #603BBE, income #116C4E and expense #AD2C49 support small text on tinted surfaces. Contrast tests cover both palettes, financial stops, panels, dock, selected accent and action text. Softer balance tint and light floating shadow. Dark content palette retained.
- Home drops the duplicate Search shortcut. More retains Search transactions. Grouping, latest 30, UTC, FlashList and measured clearance unchanged. Header, actions, balance spacing and activity details share the scale. Statistics history is a section alongside charts. Wallet image is subordinate. Wallet balances and transaction fields retain monetary presentation.
- Auth brand and dialog titles no longer compete with principal content. Lock, Help, More, Profile, transaction forms and sheets inherit shared type and material roles. No changes to credential handling or modal gestures.
- Settings groups short rows and expands Security details on request. Delay risk appears for saved nonzero delays. Capture failures stay visible. Tools > Security diagnostics owns synthetic status. Offline Help explains limitations. Immediate preference changes no longer trigger redundant acknowledgements.
- Pressed and checked previously received the same fill, allowing two highlights while pressing. No persistent dual checked value was established. One measured indicator follows the controlled value, retargets on interruption and snaps under reduced motion. A single selected fallback covers first layout. Checked accessibility derives from the value.
- Opaque stationary dock underlay protects labels. One spring capsule and brief icon response track focus. No per-frame blur. FeedbackRoot retains one v2 toast host with a semantic icon, soft edge, 9dp travel and 0.96 scale, 220ms in and 175ms out. Replacement, owner isolation, critical notices and acknowledged financial outcomes retain existing safeguards.

## Local verification

Isolated demo-finote regression 293/293 across 38 files. Seven synthetic lab scenarios passed on separate ports. TypeScript, strict ESLint, Expo compatibility and Doctor 18/18 passed. Android development JS 14,043,207 bytes with 66/66 synthetic markers. Production Hermes 13,219,366 bytes with 0/66. Minified lab benchmark 14/14 markers. Git tracked, index and untracked whitespace validation passed. Nothing staged.

The first export check matched the lab heading inside a user-facing capture warning. Clarified the warning, reran account UI 17/17 and lint, rebuilt both exports and reran the unchanged marker and benchmark checks. The emulator CLI reported another lab instance. Existing services were left running.

## OnePlus 15R acceptance

Use Expo Go on trusted private Wi-Fi, pnpm.cmd lab, LOCAL LAB banner and Standard synthetic accounts only. Tools > Security diagnostics > Allow synthetic screenshots for visual review. Check acknowledgement. Stop the launcher before pnpm.cmd lab:benchmark. Use the same data, Performance v2, theme and text scale with sampling off for subjective motion. Record pass/fail and perceived quality separately.

1. Check light and dark, rotation, large type and TalkBack across auth, Home, Statistics, Wallet, More, forms, Help, sheets and decisions. Check long balances, masking and focus.
2. Settings > System, Light, Dark, System rapidly. Check one indicator and checked option, persistence, no redundant notices, Security details, delay warning and immediate reset.
3. Home has no Search. Open Search from More. Check actions, date groups, currency separation, final row clearance and dock labels over scrolling text.
4. Tools > Show feedback examples in More. Check icon, readable text, lift, replacement during exit and expiry. Confirm critical errors persist. Repeat with reduced motion.
5. Run the sequence above slowly then rapidly in benchmark. Look for grey, exposed canvas, ghosts, flashes, intermediate tabs, stale touch targets, dock movement or delayed selection. Check retained Statistics, Android Back and half-screen swipe with draft protection.
6. Verify biometric cancel, retry and online fallback. Check background shield, account switch and PIN absence. Test capture restrictions on Home and a sheet with screenshot, recording and recents separately. Restore synthetic review only in lab.
7. Add and reverse a synthetic decimal expense. Check exact balances, totals and history, UTC period changes, quarantine and disabled wallet deletion.

Signed-build capture and recents enforcement, trusted credential policy, invitation and OAuth controls, independent review, historical reconciliation, private storage and operational release gates remain open. No checkpoint or Phase 2F.5.
