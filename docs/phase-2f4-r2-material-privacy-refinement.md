# Phase 2F.4-R2 | Material engineering and privacy

Phase 2F.4 closed locally. See [final R5 acceptance and outstanding gates](phase-2f4-r5-motion.md) for the current decision. Earlier acceptance and authorization notes below are historical. Production NO-GO.

## Phase 2F.4-R3

Developer reported R2 acceptance 16/16 and all eight subjective categories Good. Refined materials significantly better than previous materials. The original R9 diagnostic history below remains historical evidence. Signed-build verification remains open. See [R3 findings](phase-2f4-r3-auth-navigation.md).

Open. No checkpoint approval. Production NO-GO. Baseline on main 6c1c416e6cd46772891ef84bab40d166392b4f28, 53 tracked changes and 23 untracked files preserved. Prior automated baseline 277/277 in 37 files including 56 financial cases.

## Developer evidence from Phase 2F.4-R

OnePlus 15R, Expo Go, Standard. Functional physical acceptance 12/13. The eight image files were unavailable in the attachment directory. This review used the developer's written screenshot findings and the actual source.

| Check | Result |
| --- | --- |
| R1 Password-change defect | PASS |
| R2 Password policy | PASS |
| R3 Authentication design | PASS |
| R4 Theme management | PASS |
| R5 Glass materials and scrollbars | PASS |
| R6 Add income | PASS |
| R7 Add expense | PASS |
| R8 Transaction safety | PASS |
| R9 Screenshot and recording protection | FAIL |
| R10 Biometric enrollment | PASS |
| R11 Biometric lifecycle | PASS |
| R12 Help centre | PASS |
| R13 Motion and accessibility | PASS |

Authentication design Good. Glass material quality Average. Transaction usability Good. Theme consistency Good. Overall animation smoothness Good. Overall premium experience Average. The original P5 failure passed as R1. Keep these results until new evidence warrants a change.

## R9 trace

The developer captured a screenshot, recorded the screen and saw financial information in the recent-app preview. The protection testing option was missing and activation unconfirmed. Settings explicitly said "Capture allowed for local review." This matches the synthetic default. No evidence of a failed native protection call in that run.

config/runtime.js selects localTools in development with LAN configuration. scripts/benchmark-transformer.cjs selects the same synthetic implementation in the isolated minified runtime. app/_layout.tsx chooses LabSecurity and Shell. In the previous dev/lab-tools.tsx the Tools modal registered one unconditional button called Test capture restrictions, separate from Settings and feedback examples. Its wording changed with the request. Neither a named security panel nor requested-versus-acknowledged diagnostics existed. No conditional branch was found that intentionally hid the button from Standard. The installed runtime and exact menu visited were not captured. The precise reason for its absence on the phone remains unknown.

LOCAL LAB > Tools > Security diagnostics > Screen capture protection now exposes requested mode, generation, availability, pending, acknowledgement or error, enable and disable, plus three manual result fields. Results are volatile, separate for each generation and reset on account remount. Never interpret a resolved API promise as physical verification. The material switch is independent of capture and motion.

components/device-security.tsx keeps one serialized root owner above the UID gate. Suppress stale completions. The installed Expo module adds a tag before awaiting the native call. A repeated tag could otherwise acknowledge without another native call after failure. Each protection request gets a new tag. The lab release callback drains its root tags. Account, navigation and lifecycle changes never release protection. The production graph supplies no release callback. Check Security for errors. A failed request leaves access available with unconfirmed protection.

The installed Android ScreenCaptureModule adds or clears FLAG_SECURE on the current Activity window. See [Expo ScreenCapture](https://docs.expo.dev/versions/v54.0.0/sdk/screen-capture/) and [Android sensitive activity guidance](https://developer.android.com/security/fraud-prevention/activities). Verify separate modal windows, screen recording and task previews independently. AppState background now hides content and covered sheets even without biometrics. JavaScript callbacks may run after a task snapshot. This UI cover neither authenticates nor guarantees native snapshot privacy. Strong biometrics and account password fallback retain the prior gate. Carry unsupported Expo Go cases into signed-build testing.

## Design and performance

The prior shared fill used near-opaque charcoal and the same edge around panels, controls and summaries. Nested amount padding, a repeated currency line and identical balance cards obscured hierarchy. See [material roles](glass-design-system.md). Existing expo-linear-gradient provides one static directional wash on the Home financial surface and a decorative welcome mark. Existing iOS tab blur stays static. Android relies on a tinted layer. No new dependency, per-row shadows, animated blur or chart data changes.

The welcome screen uses an open composition with a violet mark, headline and sign-in priority. Home compresses balance padding, gaps, secondary currency text and row spacing. Statistics reduces filter gaps and removes summary containment to bring plots forward. Wallets uses a side accent, compact totals and a header creation action. The transaction screen groups selectors and removes the extra amount frame. Settings uses shorter descriptions and theme-owned thumb and track colors. Help adds a search icon, placeholder and expansion cues to the same 23 offline articles. Toast edge and overlay highlights stay in FeedbackRoot.

The prior tab bar participated in layout with a full-width opaque canvas wrapper and duplicated fallback fill. The new absolute wrapper passes through touches outside the bar. A measured height including the bottom safe area and label wrapping feeds final padding in Home, Wallets, Statistics and More. The additional clearance is 12 dp. Measurement updates only when layout changes. Tab selection uses an integrated capsule. Check the last row after rotation and text scaling.

MaterialOverride changes the palette resolver in place. The synthetic prior treatment retains original surface tokens and selected earlier spacing. Both variants share the updated route structure, financial data, typography and interaction paths. This isolates material differences and cannot reproduce every old pixel. No new list subscriptions or animation loops. Existing memoized charts, row rendering, FlashList, latest 30, UTC grouping, stable route keys and gesture thresholds remain. An additional static gradient incurs compositing cost. Android tab fallback removes one full layer and duplicate shadow. No evidence quantifies a native performance regression. Callback sampling is separate from displayed FPS.

## Automated verification

Full isolated demo-finote regression passed 282/282 across 37 files, including 56 financial, 13 migration planner and 10 reconciliation cases plus account, recovery policy, navigation, feedback, presentation, comparison, benchmark and isolation coverage. Synthetic Auth and Firestore lab integration passed all seven scenarios on separate loopback ports. TypeScript and strict ESLint passed with zero errors and warnings. Expo compatibility passed and Doctor passed 18/18. Android development JS and production Hermes exports passed. Verified 64/64 synthetic markers in development and 0/64 in production, including six new diagnostics and material controls. The minified synthetic benchmark bundle contained all 12 checked markers. Git worktree, index and untracked whitespace checks passed. No staged files. No new dependencies in R2.

The five new cases cover capture diagnostics and lifecycle, material hierarchy in both themes, wallet currency presentation and tab clearance. Extended existing checks include switch styling, help labeling and contrast. Native calls are mocked in renderer tests. The launcher reported another emulator instance for the same demo project. Verification used separate ports and left the existing instance running.

## Physical acceptance protocol

Use only OnePlus 15R, Expo Go, private LAN, Standard and synthetic data. Restart the launcher after updating. Require the LOCAL LAB banner. No personal sign-in or ADB. Record actual observations without credentials or financial captures.

1. Run pnpm.cmd lab. Open Tools then Security diagnostics. Confirm Screen capture protection, requested Allow and current generation. Record availability and acknowledgement. Select Test capture restrictions. Confirm Protect, incremented generation and outcome. If unavailable or failed, record the exact stage and carry the native test forward.
2. Close Tools. Test a screenshot on Home and again with an open sheet. Check saved output for visible information. Record screenshot separately. Test recording started before entry and during protection. Review playback for exposed frames and record recording separately. Open recent apps from Home and an overlay. Inspect the preview and record recent apps separately. Reopen diagnostics and enter each manual result. Leave unsupported cases untested with an explanatory note.
3. Navigate, background, resume and switch synthetic accounts. Verify generation stability, no unrequested release and no old account content. Disable with Allow synthetic screenshots, verify the new request and return to Protect for privacy checks. Repeat enrollment, cancellation, immediate and delayed unlock and restart. Check fallback and account isolation.
4. Stop the functional launcher. Start pnpm.cmd lab:benchmark and repeat panel discovery. Keep Performance v2 and diagnostic sampling off. Compare Use previous materials with Use refined materials using the same account, orientation, display settings, theme, font scale and top scroll position. Repeat separately in Light and Dark.
5. At rest count fully visible Home transactions and partially visible rows separately. Record the first visible Statistics chart and visible plot fraction. Check totals, currency identification, privacy masking, latest activity, date boundaries, filters, chart selection and wallet history. Check final-row touch access, floating tab edges and safe areas. Check wallet creation and historical quarantine.
6. For both types enter 0.29 with an eligible remembered wallet and default date. Count field taps, picker interactions, keyboard dismissal and scroll gestures separately. Verify the expense category, note expansion, exact balance effect and draft cancellation. Repeat with multiple wallets, large type, keyboard and landscape.
7. Inspect welcome, login, recovery and password entry. Verify theme-colored switches and Settings-only theme access. Search Help by body and title, check empty state and expand an article offline. Check TalkBack, reduced motion, focus return, Android Back, half-screen swipe, feedback and gestures. Rate readability, material quality, consistency and smoothness separately.

| Standard measurement | Prior treatment | Refined treatment |
| --- | --- | --- |
| Home fully and partially visible rows | Pending | Pending |
| Statistics visible plot fraction | Pending | Pending |
| Income and expense taps and scrolls | Pending | Pending |
| Readability, material quality, consistency, motion | Pending | Pending |

Renderer coverage retains two income and four expense form actions under the controlled one-wallet protocol, excluding typing, opening, dismissal and scroll. Physical taps and viewport measurements require the phone. See [transaction protocol](transaction-experience.md).

## Remaining gates

Wait for developer acceptance and explicit checkpoint authorization. R9 remains open until observed. Require signed-build privacy verification, independent financial and security review, trusted password policy and history, invitation enforcement and native identity configuration, historical evidence and reconciliation, private storage, recovery and operational approval. No deployment, checkpoint, push or Phase 2F.5.
