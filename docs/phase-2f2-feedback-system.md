# Phase 2F.2 | Premium feedback

## Inventory before implementation

Clean main at 94e583f, Expo 54.0.38, Reanimated 4.1.5 and Gesture Handler 2.28.0. The 176-test baseline includes financial, navigation, picker focus and lab tests. The following inventory separates application decisions from platform prompts.

| Source and trigger | Prior feedback and risk | Target and accessibility | Coverage to add or retain |
| --- | --- | --- | --- |
| app/(modals)/transaction-modal.tsx, create or edit | Native alerts, dropdowns and busy button. Exact amount, currency, revision and privacy sensitive | Labeled field errors, persistent status, sheet selectors and acknowledged toast | Financial emulator, new outcome and sheet tests |
| Same route, delete | Native irreversible confirmation | Safe default dialog, explicit delete | Duplicate and cancel tests |
| app/(modals)/wallet-modal.tsx | Inline save errors, picker, spinner and interrupted request recovery | Name hint, accessible pending state, recovery and acknowledged toast | Creation replay tests and device retry |
| components/navigation-layer.tsx, dirty Back | Native discard confirmation | Keep editing first, Back cancels | Existing navigation harness and dialog semantics |
| components/account.tsx and components/tools.tsx | Sign-out and sensitive export alerts, profile save and calculator errors | Safe cancel, explicit proceed, profile toast, retain inline errors | Account harness and device checks |
| app/(auth) login, sign-up, forgot-password and change-password modal | Native validation, service errors and reset or password success | Sanitized inline alerts, accessible acknowledged feedback | Validation tests and phone review |
| components/ledger.tsx, ui/surfaces.tsx, statistics, tools, account and dev/currency-review.tsx | Static modal selectors for filters, currency, locale and historical choices | Handle-only pan, explicit Close, Back, trigger refocus | Existing picker test and interactive harness |
| components/wallets.tsx and dev/currency-review.tsx | Quarantine labels, inline plan, conflict and busy states | Explain exclusion, independent evidence and explicit confirmation | Existing lab review and new messaging tests |
| Dashboard, discovery, ledger, tools, preferences and account | Skeletons, retry, loading labels, disabled buttons, persistence errors | Retain durable recovery and live text. Preferences have no per-update acknowledgement callback | Existing lifecycle, preferences and UI suites |
| dev/lab-tools.tsx and standalone preview files | Synthetic reset prompt and fixture stubs | Keep lab reset separate from the app overlay and preserve preview isolation | Lab and bundle checks |

System permissions, date and image pickers, keyboard and Android folder selection remain platform-owned.

## Implementation log

Added a UID-scoped feedback controller, modal surface, notice and toast host. Connected transaction and wallet forms, account and authentication feedback, sensitive export, historical review and draft exit. Financial services and rules are unchanged. Selector, regression and export checks are recorded below.

The lab now exposes feedback examples under More. The seven Auth and Firestore integration scenarios passed on isolated ports. Expo dependency checks passed and Doctor passed 18/18. The first 17 new controller and host tests passed. Wallet acknowledgement coverage followed.

All 18 focused feedback tests passed, including the delayed and interrupted wallet save harness. The first strict lint run flagged a redundant memo dependency. The controller now explicitly records its owner, with no device persistence. The subsequent type and lint checks passed. Final verification follows below.

## Architecture and public interfaces

One FeedbackRoot sits under AuthProvider and above the lab shell and Router. It provides a UID-scoped controller and subscribes only the host to updates. Changing owner disposes old state and callbacks. No account contents are persisted. useFeedback() guards unmounted callers.

- notify(message, kind) accepts success or info. Latest distinct notice wins, repeats coalesce and a stale timer cannot dismiss its replacement. A new decision supersedes old notices. Toasts are pointer-transparent, announced, offset below the top inset and cleared after 3.4 seconds. Use generic copy without amounts, names, credentials or descriptions. No financial Undo.
- confirm({ title, message, cancel, action, destructive, accept, reject }) serializes decisions. Only the labeled affirmative action can accept. Safe choices precede destructive choices. Back, accessibility escape and backdrop request cancellation. Stale identities and repeated taps are ignored. Existing submission and navigation locks still apply. Isolated previews and provider-free harnesses have a native fallback. The lab reset uses an inline choice inside its existing modal.
- InlineNotice accepts message and kind (info, pending, error or critical). Live text and busy semantics accompany visual status. Critical messages stay until the workflow changes. Field errors and hints cover wallet names and amount precision. Password and required-field checks preserve input. Description remains limited to 500 characters.
- Picker delegates to BottomSheet and the shared modal surface. A separate 48 dp grab area owns downward travel. The content scrolls independently. The modal window handles Android Back and prevents competition with horizontal route gestures. Choice, Close, cancellation and backdrop each settle at most once. The keyboard is dismissed before selection. Titles request accessibility focus and picker triggers recover focus. Other focus restoration depends on the native modal and needs TalkBack checks.
- feedbackMotion shares timing and spring settings with the UI token module. The sheet uses an 8 dp downward activation, 12 dp horizontal rejection and 140 ms velocity projection toward a 35% threshold after 24 dp of travel. A fast upward reversal cancels. Entry and recovery can be interrupted. Worklets update shared transforms and opacity without per-frame React updates. Reduced motion bypasses sheet pan and animation. Existing buttons retain their press and haptic preferences.

## Financial boundary

Transaction and wallet success follows service acknowledgement. Preference updates acknowledge the latest completed settings write. Account visibility retains its existing failure indicator. A missing or uncertain result instructs users to reconnect and inspect history. Retry keeps the original transaction submission identifier or scoped wallet request. No success or cancellation is inferred from overlay dismissal. No mutation runs on drag. Historical review remains synthetic only and requires explicit matching independent choices. H2 and H4, revisions, masking, authentication, exact arithmetic and rules remain in force.

## Final checkpoint verification

Reran all gates against the accepted source. Closure edits were limited to six documents. Financial services, security rules, dependencies, navigation policy and existing regression tests remain unchanged. No financial Undo. The reviewed scope is 22 modified and 10 new files.

Final checks passed. Vitest 194/194 across 29 files including the original 176, 10 new policy tests, seven host tests and one wallet acknowledgement harness. The baseline includes 56 financial-operation emulator, 13 migration planning, 10 reconciliation and 10 navigation tests. Unified lab 7/7, TypeScript clean, strict ESLint clean, Expo dependencies compatible and Doctor 18/18. Android development JS and production Hermes exports passed. Development contained 37/37 original and 6/6 feedback markers. Production contained 0/37 and 0/6 respectively. Recovery and feedback positive controls present. Git whitespace checks passed.

The host harness uses React Test Renderer, synthetic owners, fake timers and mocked native gesture/animation modules. The real wallet form ran against a deferred synthetic service response, including failed acknowledgement, retained draft, same-request retry and one successful return. Emulator checks are independent of the UI harness. Export checks read actual bundle bytes. No runtime dependencies or service/rules edits.

Commands used with dotenv disabled, CI enabled and the [isolated demo port configuration](phase-2f1-gesture-navigation.md). Both Android exports included synthetic public LAN/session placeholders.

```powershell
pnpm.cmd exec vitest run tests/feedback
pnpm.cmd exec firebase emulators:exec --config .expo/integrity/firebase.json --only firestore --project demo-finote "pnpm exec vitest run --reporter=default --reporter=json --outputFile.json=.expo/feedback-closure.json"
pnpm.cmd exec firebase emulators:exec --config .expo/integrity/firebase.json --only auth,firestore --project demo-finote-lab "node X:/finote-app/.expo/integrity/scripts/serve-lab.mjs --check"
pnpm.cmd typecheck
pnpm.cmd exec eslint . --max-warnings 0
pnpm.cmd exec expo install --check
npx.cmd --yes expo-doctor --verbose
pnpm.cmd exec expo export --platform android --dev --no-bytecode --output-dir .expo/feedback-dev --max-workers 2
pnpm.cmd exec expo export --platform android --output-dir .expo/feedback-prod --max-workers 2
node scripts/check-feedback-export.mjs
git diff --check
git diff --cached --check
git ls-files --others --exclude-standard
```

The separate 37-marker scan reused the Phase 2F.1 byte checks. Vitest warned about future config loading and Metro about browser metadata age. No dependency updates.

## OnePlus 15R | Final developer-reported acceptance

Developer-reported OnePlus 15R acceptance in Expo Go over LAN using the unified synthetic lab passed 18/18. Overall animation smoothness **Average**, bottom-sheet gestures **Good**, dialog and toast animations **Average**. Earlier Phase 2F.1 navigation smoothness was **Good**. Functional correctness, financial safety and feedback architecture are accepted locally. Premium motion quality remains unfinished. The subjective target is **Excellent**.

All cases in the table passed. Zero failed, unobserved or pending. No additional observations reported. No repeat run during closure.

| Group | Passed cases | Result |
| --- | --- | --- |
| A. Theme and visual feedback | A1 dark dialog, A2 light dialog, A3 transaction success toast, A4 wallet creation toast | 4/4 |
| B. Financial validation and safety | A5 invalid decimal precision, A6 insufficient balance, A7 transaction deletion, A8 unsaved transaction draft, A9 duplicate confirmation | 5/5 |
| C. Sheets and gestures | A10 interactive wallet selector, A11 long sheet, A12 Android Back and swipe-back | 3/3 |
| D. History and accessibility | A13 historical reconciliation, A14 account feedback isolation, A15 reduced motion and TalkBack, A16 large text | 4/4 |
| E. Reliability and performance | A17 pending and interrupted acknowledgement, A18 large-dataset animation quality | 2/2 |

A18 records functional acceptance. The separate Average overall score still requires refinement. See [current motion settings](motion-design-system.md) and the [mandatory 2F.3 backlog](phase-2f-roadmap.md).

## Archived test procedure

Use **pnpm.cmd lab** on a trusted LAN. Scan in Expo Go and verify LOCAL LAB before continuing. Choose Standard in Tools unless indicated. Record PASS, FAIL or UNOBSERVED for each. If an operation is too fast to observe, record UNOBSERVED. Use synthetic accounts only.

1. More > Settings > Dark, then More > Profile > Sign out. Expect a dark dialog. Cancel and stay signed in.
2. Repeat with Light. Verify contrast, dimming and safe cancel on backdrop and Android Back.
3. Home > Add income. Choose a confirmed wallet, enter 1.25 and submit. Expect one saved notice and one new entry. Edit the note and verify the updated notice.
4. Empty > Wallet > New wallet. Enter a name, choose INR and create. Expect one wallet and one notice.
5. Standard > Home > Add expense. Enter 0.291 and submit. Expect a decimal error, unchanged input and no write.
6. Choose a confirmed wallet and expense category. Enter more than available and submit. Expect a persistent balance explanation with values preserved.
7. Home > recent synthetic expense > Delete transaction. Keep it, verify it remains, reopen and explicitly delete. Expect one acknowledgement and one removal.
8. Home > Add income > change amount > swipe back. Keep editing retains the draft. Discard exits without saving.
9. More > Feedback examples > Sample destructive dialog. Rapidly tap Remove sample. Expect one result. Repeat notice three times produces one notice.
10. Home > Add expense > Wallet. Drag the handle a short distance and release, then flick down. Expect spring recovery then dismissal without selection.
11. More > Feedback examples > Sample wallet name. Open the keyboard then Sample sheet. Scroll to Sample 30 and choose it. Expect no route pop and restored focus.
12. Wallet > wallet > Edit wallet. Change the name. Android Back on the discard dialog keeps the form. Test a separate horizontal swipe after the dialog closes.
13. Historical > Wallet > Phone pay > Show balances if hidden > Review historical currency. Verify exclusion explanation, incomplete selection block and conflicting currency warning. Cancel without changes.
14. Standard > More > Feedback examples > Sample success. Switch through Tools to Mixed currencies. Old notices and callbacks must not follow the account.
15. More > Settings > Reduce motion. Repeat examples with TalkBack. Check announcement, labeled controls, focus, safe dismissals and motion-free sheet selection.
16. Increase system font size and repeat the dialog and long sheet. Reach every choice and Close by scrolling.
17. More > Feedback examples > Simulate pending response > Simulate interrupted response. Check durable recovery copy. Separately save a new wallet and try repeated taps and Back while pending. Verify one result. Record actual delay or interruption separately from the simulation.
18. 1,000 transactions > Statistics > filter picker, then open a transaction. Alternate scrolling, partial sheet drags and route returns. Rate perceived smoothness and note flashes or lost position.

## Limits and continuation

The renderer uses native substitutes. Physical results cover the listed checks only. No device frame, memory or exhaustive accessibility measurements. Profile and security redesign stays in 2F.4 and comprehensive device profiling in 2F.5.

Local checkpoint on main, parent 94e583f6fb88ca4fdca6c88883504b309edf5f54. Subject `feat(ui): introduce premium theme-aware feedback and interactive bottom sheets`. Retrieve the immutable commit ID with `git log -1 --format=%H --fixed-strings --grep="feat(ui): introduce premium theme-aware feedback and interactive bottom sheets"`. No remote push or deployment. Preserve the accepted runtime and wait for explicit Phase 2F.3 authorization. Production remains NO-GO.
