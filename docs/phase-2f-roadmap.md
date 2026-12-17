# Phase 2F | Approved requirements and feasibility

Phase 2F.0 financial remediation was separately authorized for local implementation. See [remediation](financial-remediation.md). Wait for approval before 2F.1 or later implementation, commits or deployment. See [acceptance](phase-2e-acceptance.md) and [status](development-status.md).

## Current gate

[Phase 2F.0-R](phase-2f0-remediation.md) addresses the nine financial findings. The developer approved H2 and H4 containment and the local checkpoint. Seven findings resolved, two contained and zero open locally. Independent external financial and security review remains mandatory. Production NO-GO. Phase 2F.1 requires separate authorization. Keep wallet deletion disabled. Inventory pre-contract origins, verify opening evidence and independently review rules before any production decision. Phase 2F.1 remains unauthorized.

## Priority and dependencies

1. Treat the financial denial investigation in 2F.5 as the first release blocker. Use the unified lab and the [integer and decimal evidence](development-status.md#financial-investigation) before changing any mutation behavior. Obtain a separate review for any new rule or financial contract.
2. Prototype 2F.1 with synthetic navigation and verify Android Back, cancellation, form safety and accessibility before rollout.
3. Apply 2F.2 to dialogs and forms. Review 2F.4 with the account lifecycle before shipping sensitive actions.
4. Build 2F.3 on validated data. Repeat 2F.5 across the final UI and require device evidence before any pilot decision.

## 2F.1 | Gesture-first navigation

The installed Expo Router stack uses React Navigation native-stack. Its installed src/types.tsx and react-native-screens/src/types.tsx mark gestureEnabled and gestureDirection as iOS-only. The existing Android navigator does not expose the requested interactive horizontal pop through those options. A translated foreground view alone cannot guarantee a live previous screen or predictive Back integration.

Prototype a Telegram-inspired left-edge swipe toward the right using the installed Gesture Handler and Reanimated only where safe. Start with 20-24 dp activation, about 30-35% width or a deliberate horizontal velocity, and 200-280 ms settling. These are design targets. Follow the finger and reveal the previous screen when supported. Restore smoothly on cancellation. Respect motion and haptic preferences. Use one completion signal and permit only one pop on the focused route with real history.

Keep native Android and predictive Back where available. Do not install a competing system-edge handler. Test gesture and button navigation on Android, nested screens, keyboard, charts, horizontal scrolling, text selection, interrupted transitions and vertical lists. Guard dirty forms and pending submissions on every exit. Retain a labeled 48 dp fallback even if the oversized arrow container is simplified. If Expo Go cannot arbitrate the gesture or show the prior route reliably, retain native Back and a compact accessible Back control. A change of navigator or native build requires a separate decision.

## 2F.2 | Interface refinement

The 2E fallback card and in-flow tab bar are the baseline for physical retest. Preserve unavailability and per-currency totals. Review final item visibility at large font scales. Replace native Alert usage where appropriate with theme-aware application dialogs in both themes. Preserve confirmation, cancellation, error recovery, focus and Back behavior. A light native alert in a dark app is a reported styling mismatch. The current transaction screen uses Alert.alert outside the app theme.

Simplify More by removing redundant Wallet and Statistics links where appropriate. Keep Profile easy to find. Unify typography, spacing and financial form presentation. Use compact currency symbols with explicit codes when ambiguous and full accessible precision. Never change stored representations, infer a historical currency or silently combine currencies.

## 2F.3 | Visualization

The separately authorized graphical Statistics implementation passed Phase 2E functional acceptance. See [status](development-status.md) and [device checks](phase-2e-acceptance.md). Retain accessibility coverage in future device checks. The line shows interval cash flow. A balance trend still requires a verified opening balance and complete history. Other Phase 2F work remains pending.

## 2F.4 | Profile and account security

Authenticated More opens Profile. components/account.tsx shows name and registered email, edits the display name and confirms sign-out. The account preview stubs password management and switches synthetic users. The tabs preview intentionally opens Settings from More. Neither preview validates Firebase sign-in.

The change-password route checks the current and matching new passwords with masked inputs. context/auth-context.tsx builds an email credential, reauthenticates, then calls Firebase updatePassword. The forgot-password route uses sendPasswordResetEmail. Inspect real outcomes only with isolated Auth and synthetic identities. No verification-state or provider-specific management UI was found.

Extend personal information editing and registered email display, expose email verification status, handle provider differences, recent authentication, cancellation, loading, recovery and safe errors. Use supported Firebase Auth flows. Never persist plaintext passwords, log credentials or bypass reauthentication. Keep public profile and receipt uploads disabled. Account deletion and biometric locking require separate security and lifecycle review.

## 2F.5 | Reliability

Use demo-finote and the [isolated verification procedure](phase-2e-acceptance.md). Cover wallet creation and edits, transaction creation, edits, moves, reversal and deletion, insufficient funds, foreign owners, duplicate submission IDs, interrupted navigation, account changes, failed saves and retry. Check every aggregate and history record after successes and denials.

Extend the projection regression matrix in tests/financial-operations.test.ts. The desired future behavior is acceptance of exact, representable financial changes while rejecting forged projections, unsafe integers and invalid precision. Keep minor units canonical. Require independent review of every write path and rule before changing the contract. Do not introduce tolerance-based authorization or change submitted amounts to work around denials.

Plan historical currency confirmation and reconciliation from synthetic exports only. Reuse offline planner and reconciliation tests. Require explicit owner evidence, verified opening balances, backup and restore rehearsal and separate authorization before migration. The legacy USD compatibility fallback cannot establish owner intent. Never assume INR.
