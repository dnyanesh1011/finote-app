# Finote motion design system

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

[Phase 2F.1](phase-2f1-gesture-navigation.md) uses Expo Router history, Gesture Handler and Reanimated. Preserve the natural 28-92 dp left activation band. Leave the OS edge alone. Track the finger directly, progressively reveal the prior route, coordinate subtle parallax and restrained edge separation. Protect vertical scrolling, chart controls, keyboards and sheets. Never pop a tab root. Use distance and release velocity for intent and allow interruption of entry and recovery. Complete one approved Back action at most.

Current Android entry and exit use a 210 ms base, scaled by remaining distance on exit. Recovery uses 130 ms timing. Parallax is 8%. Tabs switch directly with existing feedback. These accepted values remain in force. Release velocity currently informs the decision. Continuous momentum through settling is future refinement.

Reject positional snaps, blank frames, background flashes, duplicate actions and avoidable remounts. Preserve native Back and visible alternatives. A cancelled drag returns to the same screen and state.

## Phase 2F.2 accepted functional baseline

feedbackMotion in components/ui/tokens.ts defines 210 ms dialog entry, 290 ms sheet entry, 190 ms toast entry, 150 ms short exit and a 3.4 second toast lifetime. The sheet handle follows vertical travel directly and projects velocity for release. Interrupted drags return through a clamped spring. Reduced motion skips these transitions and retains labeled actions. Button press scale is 0.97. Sheet tracking uses shared values directly with controlled spring cancellation. These settings describe the implementation. Their optimality is unproven. [Physical evidence](phase-2f2-feedback-system.md) is limited to the recorded cases. No change to 2F.1 navigation thresholds.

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
