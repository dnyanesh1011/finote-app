# Finote motion design system

## Phase 2 closed locally | Production NO-GO

Phase 2F.5 passed 317/317 automated tests and 58/58 user-reported Expo Go checks on OnePlus 15R, 29/29 per runtime. See [Phase 2 completion and gated handoff](phase-2-completion.md). Phase 3 requires explicit authorization. Earlier status and approval statements below are historical. Preserve Glide 245ms and Performance v2. No motion tuning or instrumented device timings in this phase.

## Phase 2F.4 closed locally | Production NO-GO

Read the [final acceptance and release gates](phase-2f4-r5-motion.md). Glide is the default root-tab motion with 245ms opaque directional travel. Keep the persistent capsule, live icons, retained Statistics and Performance v2 modal gestures. Standard Expo Go acceptance passed 7/7, with Excellent smoothness and the previous freezing sensation reported completely eliminated. The cause remains unconfirmed. Minified physical comparison, signed Android verification and native measurements remain open. PIN stays deferred. Wait for explicit Phase 2F.5 authorization.

Earlier phase notes below describe their original scope and approval state.

## Phase 2F.4-R4 | Accepted before R5

Read [R4 findings and phone checklist](phase-2f4-r4-visual-hierarchy.md). R3 passed 14/14 executable checks with PIN deferred. Keep opaque signed tab travel, one measured selection, semantic Inter roles, grouped Settings, lab-only diagnostics and the persistent feedback host. Preserve Performance v2. No checkpoint or Phase 2F.5. Production NO-GO.

## Phase 2F.4-R3

R4 supersedes the R3 20% shift and scene alpha. Use full viewport travel with navigator-owned signed progress, opaque surfaces and 260 ms cubic deceleration. The persistent dock uses one measured horizontal selector spring and selection-driven Reanimated icon parts. Reduced motion and cover snap to destination. Preserve all Performance v2 modal thresholds, input and exit ownership. Feedback examples can be exposed from LOCAL LAB > Tools. See [R3 findings](phase-2f4-r3-auth-navigation.md).

## Phase 2F.4-R | Open

Preserve Performance v2, the 28 dp to midpoint start region, 16 dp activation, 10 dp failure, one pointer, 45% completion, 130 ms cancellation, 8% parallax and existing velocity policy. Glass adds no animated blur or list-row effects. Repeat phone checks with diagnostics off. Follow [remediation and physical checklist](phase-2f4-remediation.md).

## Purpose and reference

Motion should explain where a screen came from, what the user controls, which elements belong together and how a state changed. Show progress, acknowledgement and failure distinctly. Prefer an immediate response over decoration. Never delay an available action to finish a flourish.

Telegram is a qualitative reference for direct tracking, momentum, controlled settling, interruption and predictable hierarchy. This specification uses the developer's written brief. The recording was unavailable for inspection. Keep Finote's identity. No assertion of equivalence.

## Application-wide contract

Use shared tokens in components/ui/tokens.ts and reusable primitives in components/ui/motion.ts and components/navigation-layer.tsx. Extend these before creating a new animation. A static change is appropriate when movement adds no information.

- Navigation preserves spatial continuity across pushes, Back, tabs, modals and auth transitions. Keep a live previous screen, existing scroll offset, form state and ownership boundary.
- Feedback ties progress to the operation, validation to its field and errors to a recovery action. Toasts must not block input. Financial warnings and confirmation dialogs require explicit decisions.
- Buttons, switches, segmented controls, expandable sections, dropdowns, sheets and wallet or category selectors respond immediately. Show one coherent change per action. Keep selection and dismissal distinct.
- Wallet cards, balance changes, transaction lists and income or expense summaries preserve identity and exact figures. Charts and donuts track selection directly. Keep loading, empty and reconciliation states legible without motion.
- Profile, settings, password and privacy workflows retain clear focus and feedback. Account switches must never animate previous-owner data into a new session.

## Accepted navigation baseline

[Phase 2F.1](phase-2f1-gesture-navigation.md) uses Expo Router history, Gesture Handler and Reanimated. Allow starts from the larger of 28 dp or the safe left inset through 50% of the measured navigation panel. Keep completion relative to full width. Leave the OS edge alone. Track the finger directly, progressively reveal the prior route, coordinate subtle parallax and restrained edge separation. Protect vertical scrolling, chart controls, keyboards and sheets. Never pop a tab root. Use distance and release velocity for intent and allow interruption of entry and recovery. Complete one approved Back action at most.

Current Android entry and exit use a 210 ms base, scaled by remaining distance on exit. Recovery uses 130 ms timing. Parallax is 8%. Tabs switch directly with existing feedback. These accepted values remain in force. Release velocity currently informs the decision. Continuous momentum through settling is future refinement.

Reject positional snaps, blank frames, background flashes, duplicate actions and avoidable remounts. Preserve native Back and visible alternatives. A cancelled drag returns to the same screen and state.

## Phase 2F.2 accepted functional baseline

feedbackMotion in components/ui/tokens.ts defines 210 ms dialog entry, 290 ms sheet entry, 220 ms toast entry, 175 ms toast exit, 150 ms modal exit and a 3.4 second toast lifetime. The sheet handle follows vertical travel directly and projects velocity for release. Interrupted drags return through a clamped spring. Reduced motion skips these transitions and retains labeled actions. Button press scale is 0.97. Sheet tracking uses shared values directly with controlled spring cancellation. These settings describe the implementation. Their optimality is unproven. [Physical evidence](phase-2f2-feedback-system.md) is limited to the recorded cases. No change to 2F.1 navigation thresholds.

Developer-reported OnePlus 15R acceptance in Expo Go over LAN using the unified synthetic lab passed 18/18. Overall animation smoothness **Average**, bottom-sheet gestures **Good**, dialog and toast animations **Average**. Earlier Phase 2F.1 navigation smoothness was **Good**. Functional correctness, financial safety and feedback architecture are accepted locally. Premium motion quality remains unfinished. The subjective target is **Excellent**.

Keep Telegram as the qualitative benchmark. Use the [mandatory 2F.3 investigation](phase-2f-roadmap.md) for controlled comparisons. The ratings establish no frame rate, dropped-frame count, frame-time stability, memory benefit, benchmark equivalence or broader accessibility certification. Comprehensive profiling belongs to 2F.5.

## Future calibration hypotheses

These ranges guide prototypes in authorized sprints. They do not override accepted runtime tokens.

| Interaction | Initial target |
| --- | --- |
| Forward | 220-280 ms |
| Non-interactive Back | 180-250 ms |
| Tracking | Direct, no interpolation lag |
| Completion | Velocity-aware, carry release momentum where appropriate |
| Cancellation | Critically or nearly critically damped spring |
| Background parallax | Explore 20-30% of foreground travel |
| Button down | Scale 0.97-0.98 |
| Button release | Soft controlled spring |
| Tab | 150-220 ms |
| Dialog | 180-250 ms |
| Bottom sheet | 250-350 ms |
| Toast | 180-220 ms |
| Small content change | 120-200 ms |

Start interrupted movement at the current position. Match velocity when direction and safety allow. Short travel generally settles sooner. Use natural acceleration and braking without arbitrary delay, pronounced overshoot or repeated bounce. Test changes against the accepted baseline before adopting them.

## Financial and accessibility boundaries

Only the financial state is authoritative. Never initiate or repeat a mutation from an animation callback. Preserve exact arithmetic, revisions, transaction and wallet idempotency, Firestore rules and trusted provenance. Keep pending exits locked, preserve drafts on cancellation and require confirmation to discard. Report success only after authoritative acknowledgement. Never describe a committed operation as cancelled.

Keep client hard deletion disabled (H2). Keep unverified history accessible, excluded from confirmed amounts and blocked from unsafe writes (H4). Never infer currency or auto-confirm reconciliation. Apply masking to intermediate frames and accessible text. Isolate every owner.

Honor system and app reduced motion. Replace travel with immediate updates or restrained opacity, explicit status text and accessible announcements. Preserve Android Back and labeled alternatives to every essential gesture. Test contrast, large text, screen-reader labels and focus restoration to the invoking control. Covered controls must not take focus.

## Performance and measurement

Target the actual runtime cadence without a fixed 60 FPS cap. OS policy, hardware and Expo Go may expose different rates. Theoretical frame time is 1000 divided by Hz.

| Hz | Theoretical ms per frame |
| ---: | ---: |
| 60 | 16.67 |
| 90 | 11.11 |
| 120 | 8.33 |
| 144 | 6.94 |
| 165 | 6.06 |

Prefer shared values, UI-thread worklets, transforms, opacity, stable references, composed gestures and virtualized lists. Avoid per-frame React renders, JS crossings, heavy computation, repeated layout reads, blur and excess compositing. Bound retained screens and release listeners. Never duplicate subscriptions or fetch on each transition. Profile before adding complexity.

The simulated harness drove 201 drag updates with one draft render. Developer-reported OnePlus 15R Expo Go LAN acceptance passed 16/16 with Good smoothness and Natural activation. Excellent remains the subjective goal. This evidence does not establish frame stability, dropped-frame counts, high-refresh operation, memory gains or complete TalkBack focus restoration.

## Acceptance and sprint ownership

For changed interactions compare slow drags, flicks, reversals, interrupted recovery and rapid Back against the accepted behavior. Require immediate control, no visual discontinuity, a single outcome, retained position, safe cancellation and equivalent reduced-motion operation. Include keyboard, scroll, chart, sheet, large text, account changes and pending writes. Record environment, observed results, failures and unobserved checks separately. Repeat only affected acceptance when material changes warrant it.

| Phase | Responsibility |
| --- | --- |
| 2F.1 | Preserve accepted gestures, physical record and this standard |
| 2F.2 | Theme-aware dialogs including white dark-mode alerts, success toasts, contextual errors, clearer reconciliation copy, interactive sheets, inline validation, safe financial confirmation and reduced motion |
| 2F.3 | Coordinate transitions, momentum, springs and easing. Refine typography, historical spacing, button hierarchy and press feedback, apparent Home clipping, negative-zero presentation, wallet and transaction movement, statistics, loading and empty states. Remove discontinuities and target Excellent |
| 2F.4 | Profile, settings, account transitions, password, privacy and accessible security feedback |
| 2F.5 | Integrated financial and navigation regression, rapid stress, large histories, TalkBack and device profiling |

For 2F.5 record device, OS, build, thermal conditions, actual refresh mode and available instrumentation. Separate Expo Go observations from release-build measurements. Repeat comparable warm and cold paths on Standard and 1,000 transactions. Where supported collect frame-time distributions including p95 and p99, missed deadlines, UI and JS workload, React commits, memory before and after repeated push/pop cycles and active listener counts. Compare like-for-like traces. Label unsupported measurements unavailable. Review regressions before changing shared tokens.

Future phases require separate authorization. Production remains NO-GO.

## Phase 2F.3 accepted motion calibration

[Phase 2F.3](phase-2f3-visual-motion-refinement.md) is implemented locally on ee2f473. [Phase 2F.3-R](phase-2f3-motion-performance-remediation.md) and Phase 2F.3 are closed locally upon verification of the authorized checkpoint. OnePlus 15R functional 13/13 and remediation 8/8 passed. Performance v2 earned 8/8 Excellent in minified Expo Go. Expanded gesture checks G1-G8 passed 8/8 with overall quality Good. These records overlap. Preserve the v2 default and accepted geometry. Require explicit authorization for demonstrated motion regression fixes. Production NO-GO. The audit and physical protocol are linked above. Keep useMotionPolicy as the preference boundary. System restrictions win. Reuse utils/motion-profile.ts for curves and components/ui/motion.ts for UI builders. Keep discrete user actions on JS and continuous position updates on the UI thread. Never use a visual exit as authorization for a write.

Historical Refined v1 comparison only. This profile used bounded cubic settling on clean releases. For distance d, extent w, positive speed v and base milliseconds b, use the smaller of b sqrt(d/w) and 3000d/v, omitting the speed cap at rest. Initial normalized slope is v times duration divided by 1000d, bounded to 0-3. Terminal speed is zero. Preserve direct tracking and allow interruption. Keep financial data, contrast and hit targets stable during selection changes.

### Gesture comparison

Performance v2 selectively restores original navigation and sheet timing, retains interrupted travel and avoids a toast replacement dip. V2 was promoted following phone acceptance. Preserve its timing. Compare equal-duration callback windows against the observed median with identical data, phone settings and actions. Evaluate perceived quality again with sampling off.

## Profile and account security

Phase 2F.4 reuses Performance v2, existing panel bounds and draft exit guard without changes to timing or gesture policy. Keep the previous eight Excellent motion ratings separate from the expanded gesture rating Good. Check name and password drafts, keyboard dismissal, sign-out confirmation, secure field selection and reduced-motion Back with the [account checklist](phase-2f4-profile-account-security.md). No new physical rating yet.
