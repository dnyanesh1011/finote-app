# Finote frontend · Phase 2A

Phase 2F.4 closed locally. See [final R5 acceptance and outstanding gates](phase-2f4-r5-motion.md) for the current decision. Earlier acceptance and authorization notes below are historical. Root tabs default to opaque 245ms Glide. Modals retain Performance v2.

## Phase 2F.4-R3

More now uses compact menu groups and shares sign-out with Profile. The security shortcut selects a scoped Settings view. Wallets and Statistics stay in root tabs. After a first Statistics visit the UID-keyed report owner retains its query through tab blur. Wallet metadata and report freshness are reported separately from loading. No global cache. See [R3 findings](phase-2f4-r3-auth-navigation.md).

## Phase 2F.4-R | Historical remediation record

Shared materials and form layout follow [glass](glass-design-system.md). The root owns appearance. See [transaction interaction counts](transaction-experience.md). Follow [remediation and physical checklist](phase-2f4-remediation.md).

## Motion contract

Follow the [motion design system](motion-design-system.md) across navigation, feedback, controls, account flows and financial presentation. The accepted 2F.1 baseline takes precedence over future prototype ranges. Share tokens and keep motion independent from financial mutations.

## Phase 2F.2 feedback

Developer-reported OnePlus 15R acceptance in Expo Go over LAN using the unified synthetic lab passed 18/18. Overall animation smoothness **Average**, bottom-sheet gestures **Good**, dialog and toast animations **Average**. Earlier Phase 2F.1 navigation smoothness was **Good**. Functional correctness, financial safety and feedback architecture are accepted locally. Premium motion quality remains unfinished. The subjective target is **Excellent**. Preserve the single host and accepted 2F.1 route behavior during [future investigation](phase-2f-roadmap.md).

[Feedback contract](phase-2f2-feedback-system.md). One FeedbackRoot inside AuthProvider scopes decisions and transient notices to the current UID. Keep recoverable and uncertain financial results in the form. Picker uses a modal surface with a separate vertical handle and native scroll content. The underlying navigation stack retains its 2F.1 gesture policy.

## Phase 2F.1 navigation

[Navigation architecture and device checklist](phase-2f1-gesture-navigation.md). Expo Router retains the stack. Android modal routes use transparent presentation and a Reanimated panel. Wallet detail now has a stack entry. Keep the previous screen mounted for interactive reveal and register financial drafts with useDraftExit. The tab roots and auth screens have no custom back pan.

## Phase 2D update

The signed-in screens now share device preferences and UID-scoped visibility. Read [Profile, Settings and Utilities](profile-settings-utilities.md) for the hydration boundary, profile image restrictions, bounded search and export behavior. Earlier audit tables describe previous phases.

## Phase 2C update

Wallet and Statistics now use the shared presentation components. A root wallet feed serves signed-in routes. Read [Wallet and Statistics verification](wallet-statistics.md) for the current query, chart, accessibility and reporting design. The audit table below is historical.

## Phase 2B update

The audit below describes the Phase 2A baseline. Home now uses the root auth provider, a single FlashList and the shared presentation components. See [dashboard verification](dashboard-verification.md) for the current implementation and fixture instructions.

## Focused audit

| Area | Existing implementation | Next action |
| --- | --- | --- |
| Routing | app/_layout.tsx wraps the stack and eight modal routes with AuthProvider. The tabs layout checks the outer user and creates another AuthProvider around Home, Statistics, Wallet and More. | Two listeners and two profile/navigation effects can fire. Keep the topology unchanged until sign-in, logout, profile recovery and deep links can be verified together. |
| Layout | ScreenWrapper handles three safe edges and always uses light status text. ModalWrapper uses fixed top offsets. HomeCard stretches a background image. | Adopt Screen per route. Check edge-to-edge Android, landscape and keyboard insets before replacing wrappers. |
| Shared UI | Typo scales by device height. Input and TextInput overlap. Button uses fixed height, a press transform and medium haptics. | Migrate whole flows incrementally. Use minimum heights and flexible text instead of shrinking labels to fit. |
| Theme | constants/theme.ts has raw neutrals, scaled horizontal/vertical spacing, scaled radii and Quicksand names. No root registration for those faces. app.json requests dark UI. | Keep legacy tokens intact. New ThemeProvider supports explicit dark/light and native scheme fallback. The showcase selects its own scheme. Defer changing global appearance until legacy screens support both. |
| Charts | Statistics uses Gifted Charts BarChart with currency axis formatting. | Retain chart calculations. Check large labels and provide a text summary before visual changes. |
| Lists | Home puts TransactionList (FlashList) inside a vertical ScrollView. Wallet uses FlatList. Transaction rows delay entrance by index × 70 ms. | Use one virtualized surface, stable document keys and a header. Remove per-index delays before measuring scrolling. |
| Render cost | Home memoizes query constraints and HomeCard memoizes aggregates. TransactionList builds fresh callbacks per render. Auth context creates a new value each render. | Preserve query identity. Profile renders and listener counts on a device before further memoization. Pass stable callbacks and icons to memoized rows. |
| States | Home shows subscription errors separately from the list. A failed empty result can show an empty message alongside the error. Loading uses offset spinners. | Give initial loading, errors, empty and populated views explicit precedence. Never render an unknown balance as zero. |
| Accessibility | Icon-only presses often lack explicit names. Custom tabs need selected-state checks. Motion settings and touch target sizes vary. | Test TalkBack reading order, increased font size, reduced motion, back dismissal and focus restoration on Android. |

## Foundation

New shared primitives live under components/ui. No dashboard or modal route has been reskinned. Use ThemeProvider once at the adoption boundary. Keep subscriptions and navigation in the route.

- tokens.ts and theme.tsx define semantic OLED and light palettes, spacing, radii, shadows, text styles, dynamic width and font-scale layout. Inter has a compact texture for ledger rows and distinguishable digits. Manrope has rounder display forms. We chose Inter Regular and SemiBold with bundled assets, system fallback and tabular amounts.
- finance.tsx and amount.ts take explicit supported currency codes and integer cents. Supply a positive magnitude for directional transactions. A signed balance needs no direction. Keep ambiguous and mixed balances separate. The presentation formatter keeps cents intact at the safe integer limit.
- controls.tsx provides primary and secondary actions, labeled icon buttons, radio segments and labeled fields. surfaces.tsx covers safe screens, headers, static skeletons, empty/error views, dialogs and sheets. The sheet uses back, backdrop and Close. It has no drag gesture.
- motion.ts uses Reanimated 4.1.5 for UI-thread spring scale, short entry/exit and layout transitions. System reduced motion suppresses movement and optional selection haptics. Press opacity remains visible. Gesture Handler 2.28.0 is available for future tracked gestures. No new gesture recognizer or sheet dependency is needed for these controls.

## Preview

Run in a separate PowerShell session. Close that session after stopping Metro to discard the preview flag.

```powershell
$env:EXPO_NO_DOTENV='1'
$env:EXPO_PUBLIC_UI_PREVIEW='1'
pnpm.cmd exec expo start --localhost --clear
```

Use an Android emulator with local Metro access. The development branch in index.js registers dev/showcase.tsx directly, outside Router and Auth. Default startup uses expo-router/entry. No fixture data leaves the component. Toggle the sun/moon action, switch states, retry, open each row, enter a note and test the 60-character limit.

## Dependency and warning review

Community blur 4.4.1 had no source consumers. CustomTabs uses expo-blur on iOS and a plain View on Android. Removed the unused package and added @expo-google-fonts/inter 0.4.3. Expo remains 54.0.38. pnpm reports an existing Firebase Auth compat peer range for AsyncStorage 1.x with 2.2.0 installed. Keep the Expo-compatible installation pending separate auth testing.

Removed unused and duplicate imports and an unreachable upload return. The auth listener now sets initialization false idempotently without capturing its initial value. The navigation effect includes router after verifying installed useRouter returns a stable module object for ordinary routes. No listener dependency was added.

## Original Phase 2B plan · physical checks pending

1. Capture a reference on compact and large Android devices. Measure scroll performance and subscription counts with synthetic users.
2. Move the greeting, search and balance summary into a single FlashList header. Keep UID filtering, current limit, ordering, existing aggregate logic and edit/create destinations. Preserve the add action above safe insets.
3. Map confirmed monetary records to the new components. Show separate labels for unavailable, unconfirmed and mixed currencies. Keep dates in UTC. Handle loading, failure, retry and genuine emptiness distinctly.
4. Validate both palettes, TalkBack, 200% text, rotation, offline retry, account changes and modal return. Compare frame timing and listener counts against the reference. Run the full suite before expanding beyond Home.

## Phase 2F.3 accepted motion

[Phase 2F.3](phase-2f3-visual-motion-refinement.md) is implemented locally on ee2f473. [Phase 2F.3-R](phase-2f3-motion-performance-remediation.md) and Phase 2F.3 are closed locally upon verification of the authorized checkpoint. OnePlus 15R functional 13/13 and remediation 8/8 passed. Performance v2 earned 8/8 Excellent in minified Expo Go. Expanded gesture checks G1-G8 passed 8/8 with overall quality Good. These records overlap. Preserve the v2 default and accepted geometry. Require explicit authorization for demonstrated motion regression fixes. Production NO-GO. Only the synthetic lab mounts Comparison above the shared providers. RefinedMotion defaults to true and holds no account data. Change the profile from More > Feedback examples between trials. Use the real routes and charts for comparison. Feedback decisions execute on explicit input. Retirement only clears the claimed surface. Keep the toast host stable and scope its timers to identity and owner. Keep focus decoration separate from SVG data coordinates. Use amountText for unsigned zero and balanceType for responsive financial cards. Native text can wrap and the full accessible value follows privacy masking.

### Lab benchmark boundary

Benchmark lives above route and modal content under Comparison. The sampler and JS timer are session-scoped. Results are ephemeral numeric summaries. Standard exports exclude the entire diagnostics graph. The isolated Metro transformer is only for the explicit minified start command. Recheck the emulator, rate and upload boundaries if changing any local guard.

The nested Android gesture detector uses initial native hit testing in the measured panel from max(28 dp, safe left inset) through 50% width. Native input handlers block the parent pan on text fields. The tab roots and chart controls remain outside that detector. G1-G8 confirmed arbitration and quality on device.

## Phase 2F.4 | Account and credentials

[Account handover](phase-2f4-profile-account-security.md). More opens the existing Profile route. Account, Security, Privacy and data sections reuse Page, Field, Button and the existing feedback host. Settings separates account privacy from device preferences. Account credentials forms keep secrets in transient component state. Profile, password, sign-out and export reuse useDraftExit. Native input ownership, sheet arbitration and the UID-keyed stack are unchanged.

One Auth observer owns redirects. Profile loading, retry and name acknowledgement do not create another listener. Registration binds the initial name to the exact new Auth user even when the observer runs first. Never trust a stored profile for provider linkage or verification. Recovery stays on a neutral confirmation screen.
