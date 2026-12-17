# Phase 2F | Approved requirements and feasibility

Phase 2F.0 financial remediation was separately authorized for local implementation. See [remediation](financial-remediation.md). 2F.1 physical acceptance passed 16/16 and the local checkpoint is authorized. Phase 2F.2 functional acceptance and local checkpoint approval are recorded. Later phases, commits and deployment require separate approval. See [acceptance](phase-2e-acceptance.md) and [status](development-status.md).

## Current gate

[Phase 2F.0-R](phase-2f0-remediation.md) addresses the nine financial findings. The developer approved H2 and H4 containment and the local checkpoint. Seven findings resolved, two contained and zero open locally. Independent external financial and security review remains mandatory. Production NO-GO.  Keep wallet deletion disabled. Inventory pre-contract origins, verify opening evidence and independently review rules before any production decision. See the [motion standard and sprint assignments](motion-design-system.md).

## Priority and dependencies

1. Treat the financial denial investigation in 2F.5 as the first release blocker. Use the unified lab and the [integer and decimal evidence](development-status.md#financial-investigation) before changing any mutation behavior. Obtain a separate review for any new rule or financial contract.
2. Preserve the accepted 2F.1 gestures. The start region now extends from 28 dp or the larger safe left inset through the panel midpoint. Verify device performance and TalkBack in 2F.5.
3. Preserve 2F.2 feedback protections. Review 2F.4 with the account lifecycle before shipping sensitive actions.
4. Build 2F.3 on validated data. Repeat 2F.5 across the final UI and require device evidence before any pilot decision.

## 2F.1 | Gesture-first navigation

The installed Expo Router stack uses React Navigation native-stack. Its installed src/types.tsx and react-native-screens/src/types.tsx mark gestureEnabled and gestureDirection as iOS-only. The existing Android navigator does not expose the requested interactive horizontal pop through those options. A translated foreground view alone cannot guarantee a live previous screen or predictive Back integration.

[Implementation and acceptance](phase-2f1-gesture-navigation.md) records the retained native stack with transparent Android layers and live reveal. Developer-rated Good smoothness and Natural activation. V2 subsequently reached Excellent in minified Expo Go. Retain completion thresholds while verifying the wider start region.

Keep native Android and predictive Back where available. Do not install a competing system-edge handler. Test gesture and button navigation on Android, nested screens, keyboard, charts, horizontal scrolling, text selection, interrupted transitions and vertical lists. Guard dirty forms and pending submissions on every exit. Retain a labeled 48 dp fallback even if the oversized arrow container is simplified. If Expo Go cannot arbitrate the gesture or show the prior route reliably, retain native Back and a compact accessible Back control. A change of navigator or native build requires a separate decision.

## 2F.2 | Premium feedback

[Implementation, inventory and acceptance](phase-2f2-feedback-system.md). Developer-reported OnePlus 15R acceptance in Expo Go over LAN using the unified synthetic lab passed 18/18. Overall animation smoothness **Average**, bottom-sheet gestures **Good**, dialog and toast animations **Average**. Earlier Phase 2F.1 navigation smoothness was **Good**. Functional correctness, financial safety and feedback architecture are accepted locally. Premium motion quality remains unfinished. The subjective target is **Excellent**. The next section tracks this work. Production remains NO-GO.

## 2F.3 | Mandatory motion investigation and visual refinement

[Phase 2F.3](phase-2f3-visual-motion-refinement.md) is implemented locally on ee2f473. [Phase 2F.3-R](phase-2f3-motion-performance-remediation.md) and Phase 2F.3 are closed locally upon verification of the authorized checkpoint. OnePlus 15R functional 13/13 and remediation 8/8 passed. Performance v2 earned 8/8 Excellent in minified Expo Go. Expanded gesture checks G1-G8 passed 8/8 with overall quality Good. These records overlap. Preserve the v2 default and accepted geometry. Require explicit authorization for demonstrated regression fixes and before Phase 2F.4. Production NO-GO. The original investigation criteria follow for reference. These are hypotheses. The subjective scores alone do not identify a cause. Preserve the responsive start region, safe cancellation, accessible alternatives, financial locks and one-action semantics.

1. **Dialogs.** Compare first and repeated opens and dismissals. Check abrupt boundaries, scale and opacity coordination, synchronized dimming, mount cost, responsiveness and interruption in either direction.
2. **Toasts.** Check entry and exit easing, position relative to opacity, abrupt removal, rapid replacement, navigation overlap, layout shifts and response latency.
3. **Bottom sheets.** Compare slow and fast tracking, release velocity, spring damping and settling, backdrop coupling and interrupted recovery. Exercise scrolling and the keyboard separately.
4. **Navigation.** Preserve accepted gestures while assessing momentum transfer, foreground and background coordination, visual continuity, forward versus reverse movement, springs and easing.
5. **Application workload.** Separate JS and UI-thread work. Inspect avoidable renders, mount and unmount cost, layout recalculation, expensive compositing, retained animation memory, dropped frames where measurable and actual refresh-rate limits.

Use the same phone, runtime, theme, scenario and interaction sequence for baseline and candidate. Repeat short and interrupted transitions under Standard and 1,000 transactions. Record cold versus warm behavior, subjective comparisons, available traces and measurement gaps. Change one factor at a time. Duration changes alone are insufficient evidence. Require physical comparisons for dialog, toast and sheet refinements. Reserve comprehensive profiling for 2F.5.

Verify typography, historical wallet spacing, general action hierarchy, apparent Home clipping, negative-zero presentation, graphical transitions, gesture momentum and broader micro-interactions. Preserve the accepted gesture band and exact monetary values.

The separately authorized graphical Statistics implementation passed Phase 2E functional acceptance. See [status](development-status.md) and [device checks](phase-2e-acceptance.md). Retain accessibility coverage in future device checks. The line shows interval cash flow. A balance trend still requires a verified opening balance and complete history. Other Phase 2F work remains pending.

## 2F.4 | Profile and account security

Authenticated More opens Profile. components/account.tsx shows name and registered email, edits the display name and confirms sign-out. The account preview stubs password management and switches synthetic users. The tabs preview intentionally opens Settings from More. Neither preview validates Firebase sign-in.

The change-password route checks the current and matching new passwords with masked inputs. context/auth-context.tsx builds an email credential, reauthenticates, then calls Firebase updatePassword. The forgot-password route uses sendPasswordResetEmail. Inspect real outcomes only with isolated Auth and synthetic identities. No verification-state or provider-specific management UI was found.

Extend personal information editing and registered email display, expose email verification status, handle provider differences, recent authentication, cancellation, loading, recovery and safe errors. Use supported Firebase Auth flows. Never persist plaintext passwords, log credentials or bypass reauthentication. Keep public profile and receipt uploads disabled. Account deletion and biometric locking require separate security and lifecycle review.

## 2F.5 | Reliability

Carry forward native frame pacing, actual refresh behavior, memory, input latency, long-duration stability, large histories, navigation and overlay stress, accessibility and Android release-build profiling. Excellent subjective v2 acceptance in minified Expo Go does not satisfy these gates.

Use demo-finote and the [isolated verification procedure](phase-2e-acceptance.md). Cover wallet creation and edits, transaction creation, edits, moves, reversal and deletion, insufficient funds, foreign owners, duplicate submission IDs, interrupted navigation, account changes, failed saves and retry. Check every aggregate and history record after successes and denials.

Extend the projection regression matrix in tests/financial-operations.test.ts. The desired future behavior is acceptance of exact, representable financial changes while rejecting forged projections, unsafe integers and invalid precision. Keep minor units canonical. Require independent review of every write path and rule before changing the contract. Do not introduce tolerance-based authorization or change submitted amounts to work around denials.

Plan historical currency confirmation and reconciliation from synthetic exports only. Reuse offline planner and reconciliation tests. Require explicit owner evidence, verified opening balances, backup and restore rehearsal and separate authorization before migration. The legacy USD compatibility fallback cannot establish owner intent. Never assume INR.
