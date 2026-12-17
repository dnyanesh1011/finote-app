# Phase 2F.1 | Interactive navigation

## Baseline and architecture

Clean main at 44a2b9a. Installed Expo 54.0.38, Router 6.0.24, React Navigation native 7.1.21, Reanimated 4.1.5 and Gesture Handler 2.28.0. Native stack declares gestureEnabled iOS-only. No JS stack installed. Keep the native stack, single AuthProvider and WalletProvider. Auth replaces the current route on UID change. Custom tabs host Home, Statistics, Wallet and More. Root routes and authentication have no custom pan. Previously nine modal routes used native presentation, Wallet selected details in component state with a hardware listener, and Search unmounted on blur. Historical review is an inline lab-only wallet child.

## Local acceptance

Developer-approved checkpoint based on 44a2b9a. Preserve the implementation below. The [motion design system](motion-design-system.md) describes future refinements separately.

## Interaction policy

The root GestureHandlerRootView surrounds the existing providers. Stack screenLayout adds a route layer, keyed by the native route, with no separate history store. A UID change replaces the stack. Only a signed-in modal over tabs or another signed-in modal on Android can pan. The previous screen stays visible under transparent presentation. A shared route key and offset move just that screen by up to 8% of width. The foreground has 6 dp elevation during travel. Native iOS modal presentation stays in place.

Android forward and approved exit use 210 ms cubic ease-out, with exit time scaled to remaining distance. Recovery takes 130 ms. A fresh drag can interrupt entry or recovery. Once exit wins, serialize it through completion. Authentication uses native fade, tabs switch directly with existing tab feedback, and the native modal duration token is 280 ms where supported. System or app reduced motion disables custom pans and skips screen motion. No frame-rate assumption.

The initial 28-92 dp band was superseded by the [final 2F.3 gesture change](phase-2f3-motion-performance-remediation.md). Start at max(28 dp, safe left inset) through the measured panel midpoint inclusive. Native hit testing applies on initial touch. A qualifying drag can continue across the screen. Android input fields have priority. The developer accepted the wider region on OnePlus 15R using Performance v2 in minified Expo Go over LAN. G1-G8 passed 8/8 with overall gesture quality Good. Preserve this baseline. Require 16 dp rightward intent before 10 dp vertical or leftward drift, one pointer, no keyboard and no pending operation. Native sheets, pickers and dialogs own their windows. Charts and all four tab roots have no recognizer. No OS exclusion rectangles. Back and the labeled Back, Cancel and All wallets controls remain for keyboard, motor and screen-reader users. Covered routes ignore touches and are hidden from Android accessibility. Native focus restoration and sheet focus handling remain in charge. Verify TalkBack and font scaling on device.

Thresholds accepted on OnePlus 15R. At 360 dp the original 30% target would accept a slow 108 dp correction. Use 45% (162 dp), or project 140 ms of positive velocity after at least 32 dp. A 72 dp drag at 720 dp/s projects to 173 dp. A reversal faster than 400 dp/s cancels. Synthetic boundaries at 320, 360, 412 and 600 dp reject 44% slow pulls, accept 46%, reject 30 dp flings and accept deliberate 20% flicks at two widths per second. Retain these settings unless new evidence warrants review.

## Safety and lifecycle

usePreventRemove funnels Android Back, visible controls and completed pans through one exit decision. Only the captured original action can resume. Dirty transaction fields, wallet name, icon or currency, and historical choices require a discard decision. Keeping the form or aborting a drag leaves the draft mounted. The exit gate locks synchronously with submission, blocks competing navigation, unlocks for retry and clears dirty state on acknowledgement. Reconciliation can only run from the explicit lab controls. No change to services, rules, request IDs, tombstones, revisions, provenance or H2/H4 containment.

Wallet detail owns a single UID and wallet scoped history subscription until popped. Search keeps its page and Statistics keeps the selected report while an editor covers it. Leaving the Statistics tab still disables that query. This retains covered views for stack depth and avoids refetch on cancelled drags. FlashList, dashboard queries and provider count are unchanged. No snapshots or duplicate screen trees. Drag work is on shared values. Only the completion decision crosses to JS. The mocked renderer exercises 201 position updates with one draft render, cancellation, discard and listener teardown. It cannot measure native frames, memory, predictive Back or gesture competition. Device profiling remains outstanding.

## OnePlus 15R | Developer-reported physical acceptance

Expo Go over LAN in the unified synthetic lab. Each case below passed. Total 16/16, zero failures, zero unobserved and no additional defects. Smoothness Good, activation Natural. Excellent remains the subjective target. Complete TalkBack focus restoration and frame or memory measurements are outstanding.

| Group | Passed cases | Result |
| --- | --- | --- |
| A. Quality | A1 More to Profile to Settings, A2 Change password, A3 Edit profile, A4 rapid gestures and Back | 4/4 |
| B. Conflicts | B1 Wallet vertical scroll, B2 Statistics charts and transaction editing, B3 amount keyboard, B4 root tabs | 4/4 |
| C. Financial safety | C1 unsaved transaction dismissal, C2 wallet creation and pending navigation, C3 wallet edit and Android Back, C4 account and draft isolation, C5 historical review dismissal | 5/5 |
| D. Performance and accessibility | D1 large history navigation, D2 reduced motion and accessible Back, D3 search and utility returns | 3/3 |

## Archived procedure for affected regressions

Run **pnpm.cmd lab** on a trusted LAN, scan with Expo Go and verify LOCAL LAB. Use synthetic accounts only. No ADB. For each gesture begin about one finger inward from the left edge.

1. Standard > More > Profile > Settings. Slowly pull halfway. Look for live Profile reveal, edge separation and subtle parallax. Release to return only to Profile.
2. Profile > Change password. Flick right deliberately. Expect one return without submitting.
3. Profile > Edit profile. Pull a quarter and release slowly, then interrupt recovery. Expect the same form until a deliberate exit.
4. More > Profile > Settings. Repeat fast gestures and Back during settlement. One exit per completed interaction, no skipped route or tab change.
5. Wallet > a wallet. Scroll vertically near the strip. No sideways drift. All wallets returns to the same list position.
6. Statistics > bars, line and donut. Select points and switch periods. Open a transaction and return. Expect intact period, list and chart interactions.
7. Home > Add expense > Amount. Type 0.29, select text, dismiss keyboard with Android Back. Expect the draft to remain. Open a picker and dismiss it first.
8. Home > Add income and Home > recent transaction. Change a field, cancel a short swipe, then complete one. Keep editing retains values. Back > Discard exits without a write.
9. Empty > Wallet > New wallet. Enter a name and choose INR. Cancel > Keep editing retains both. Save once and immediately try Back and repeated taps. Verify a single wallet. Repeat during a valid Standard income save. If the pending interval is too short to observe, mark that check unobserved.
10. Wallet > wallet > Edit wallet. Change name and use Android Back. Keep editing, then discard. No rename or deletion. Test system edge Back separately.
11. Home, Wallet, Statistics and More. Inset horizontal pulls must never switch tabs or exit the app.
12. Standard > Home > Add expense. Switch via lab Tools to Mixed currencies. No previous draft, account history or Back path into the prior account.
13. Historical > Wallet > Phone pay > Review historical currency. Choose one currency, swipe and keep editing. Discard, reopen and verify no confirmation or change in confirmed totals.
14. 1,000 transactions > Wallet > wallet > history and Statistics > last transaction. Scroll, enter edit, cancel and return. Check position, responsiveness and final row visibility.
15. More > Settings > Reduce motion. Reopen Settings and use Back. Expect immediate navigation and no custom drag. Repeat with system motion disabled. With TalkBack and large text verify Back labels, focus return and reachable actions.
16. More > Search transactions > result > Back. Check preserved search. Open Exchange rates, Loan calculator, Split bill and Export transactions. Return without exporting. Check Loading and Error and retry scenarios for normal tab and retry behavior.

Record outcomes and any device-specific conflicts. Deferred UI work includes white native alerts, historical spacing, button hierarchy, technical reconciliation copy, apparent Home balance clipping and negative-zero display. No 2F.2 authorization or production clearance.

## Verification record

PowerShell with EXPO_NO_DOTENV=1, EXPO_NO_TELEMETRY=1 and CI=1. Used ignored .expo/integrity copies of the local emulator configuration, rules, indexes and lab scripts. Only port numbers changed. Firestore used 18080, Auth used 19099, lab relays used 19199 and 18180, control 19188, hub 14400, logging 14500 and websocket 19150. Existing emulators stayed running.

```powershell
pnpm.cmd exec firebase emulators:exec --config .expo/integrity/firebase.json --only firestore --project demo-finote "pnpm exec vitest run --reporter=default --reporter=json --outputFile.json=.expo/gesture-closure.json"
pnpm.cmd exec firebase emulators:exec --config .expo/integrity/firebase.json --only auth,firestore --project demo-finote-lab "node X:/finote-app/.expo/integrity/scripts/serve-lab.mjs --check"
pnpm.cmd typecheck
pnpm.cmd exec eslint . --max-warnings 0
pnpm.cmd exec expo install --check
npx.cmd --yes expo-doctor --verbose
pnpm.cmd exec expo export --platform android --dev --no-bytecode --output-dir .expo/gesture-closure-dev --max-workers 2
pnpm.cmd exec expo export --platform android --output-dir .expo/gesture-closure-prod --max-workers 2
git diff --check
git diff --cached --check
git ls-files --others --exclude-standard
```

Both exports used synthetic public LAN and session placeholders to exercise dev-only exclusion. Scan Android JS and Hermes bytes for the same 37 lab markers as Phase 2F.0-R, plus five recovery and provenance strings as positive controls. Check untracked files individually with git diff --no-index --check against /dev/null.

Initial checks identified a leftover wallet listener and missing router import. Two existing suites could not load native gesture imports through the tab layout. Corrected imports and moved navigationMotion to the pure token module. The original tests were left intact.

Final local checks passed. Vitest 176/176 in 26 files (166 baseline plus 10 navigation tests), including 56 financial operations, 13 migration planner and 10 reconciliation tests. All seven unified lab scenarios passed. TypeScript and strict ESLint clean. Dependencies compatible. Doctor 18/18. Android development and production Hermes exports passed with 37/37 and 0/37 lab markers respectively and all five positive controls in both. Git whitespace checks passed. No changes to services, rules or dependencies.

Vitest warned about future native config loading and Metro reported stale browser mapping metadata. No dependency changes. No phone retest during closure. Wait for 2F.2 authorization. Production NO-GO.
