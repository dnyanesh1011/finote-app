# Phase 2F.4-R | Historical remediation record

Phase 2F.4 closed locally. See [final R5 acceptance and outstanding gates](phase-2f4-r5-motion.md) for the current decision. Earlier acceptance and authorization notes below are historical. Production NO-GO.

## Phase 2F.4-R2

The original P5 acceptance passed as R1. Phase 2F.4-R physical result 12/13. R9 failed in Standard with the review policy displayed. Native enforcement remains unverified. The original evidence and earlier plan below are historical. See [R2 investigation and physical checklist](phase-2f4-r2-material-privacy-refinement.md).

A. Verified main 6c1c416, 10 ahead, 30 inherited uncommitted files plus supplied skill. 262 tests in 35 files at handover. Expo 54.0.38, Reanimated 4.1.5, Gesture Handler 2.28.0. Codex listed finote-liquid-glass at .agents/skills/finote-liquid-glass/SKILL.md. Read and validated the supplied frontmatter with YAML. Python quick_validate lacks PyYAML. Use direct React Native materials without MockFlow, MCP, WireframePro or Claude tooling.

Developer-reported OnePlus 15R acceptance 9/10. P1 profile identity PASS, P2 profile editing and drafts PASS, P3 save and interruption PASS, P4 password validation and privacy PASS, P5 successful password change FAIL, P6 sign-out and recovery PASS, P7 privacy and preferences PASS, P8 export and lifecycle PASS, P9 account switching PASS, P10 accessibility and motion PASS. Profile, security, privacy and overall interaction all Good. Closure not authorized.

P5 report was "The Change password button did not respond." No further error detail. Profile routes to the form. Update password uses a Pressable inside an animated wrapper with a disabled/loading gate and 330 ms repeat guard. Keyboard taps are handled. The panel blocks touches during pending submission or departure. Native input handlers own text edits. The original tests invoked component callbacks and mocked Firebase. All 27 account UI and session tests passed before remediation. A rejected exit.begin silently returned and progress or errors could fall below visible content. No evidence establishes the physical cause. Check both entry and submit separately on device.

The developer saw an Auth emulator reset action on loopback port 9099 with resetPassword mode and a temporary authorization code. This confirms action generation only. No evidence of delivery or completion in that run. P5 concerns a separate authenticated operation.

## Milestones and evidence

A. Native-host renderer presses reached Profile navigation and the update handler. Failed verification returned an error, released the gate and permitted keyboard retry. The separate provider tests cover replacement, duplicate requests, reauthentication and acknowledgement. Fixed silent draft-gate denial, added a visible submission footer with busy/error feedback and keyboard submission, compacted visibility controls and retained credential clearing. The repeat guard, valid pending lock, unmounted callback suppression and native gesture ownership remain deliberate. Physical P5 cause unresolved. No proof of incorrect input, overlay interception or backend failure.

B-C. [Authentication and security](authentication-security-architecture.md) records enforcement gaps, Google admission and the recovery protocol. 41 focused tests passed after correcting policy placement, then 47 with additional cases. Synthetic explicit sign-in after the change and again after recovery succeeded. An outdated lab shortcut password is separate from P5. Reset URL observation is separate from both. No actual email delivery, real expired link or human login inferred.

D-G. Themed welcome, email forms, password manager hints, outstanding requirements and alerts. [Glass](glass-design-system.md) applied to shared surfaces. Dashboard, wallet, feedback and account renderer pass 21/21. Root preference owns appearance. Controls retain accessible names and 48 dp minimum actions. No motion tuning or native text-input takeover.

H. [Transaction comparison](transaction-experience.md) records controlled counts. Old comparison 2/2 and new renderer flows passed. Test automatic selection, exact entry and protected dismissal. Real scroll counts pending.

I-L. Root capture request persists across accounts. Only lab tools enable synthetic screenshot review. UID gate covers unresolved and locked content, protects dialog visibility and discards stale callbacks. Grouped Settings and 23 offline help articles. Device gate and account renderers passed 15/15 before final expansion. Native behavior pending.

## M. Final automated results

Local verification on main 6c1c416, 2026-12-18. The full isolated demo-finote Firestore run passed 277/277 across 37 files, up from 262 across 35. Includes 56 financial operations, 13 migration planner, 10 reconciliation, 19 account session, 15 account UI, 4 account export, 7 security remediation and 1 device gate. Also includes navigation, feedback, motion presentation and comparison, benchmark sampling and isolation. Earlier 275/275 run preceded two final regression additions. No skipped cases in the final run.

Unified Auth and Firestore lab integration passed all seven scenarios on separate loopback ports. Real recovery request, code generation, completion, invalid and consumed actions, password replacement and explicit re-login exercised only on emulator identities. Expiry injected. TypeScript and strict ESLint passed, Expo dependency check passed and Doctor passed 18/18. Existing Firebase compatibility peer warning for AsyncStorage remains for release review. Expo SDK unchanged. Only new modules are expo-local-authentication 17.0.9 and expo-screen-capture 8.0.10.

Android dev JS 14,006,612 bytes and production Hermes 13,188,597 bytes exported locally with dotenv disabled. Verified 37 lab and preview, 5 benchmark, 7 motion and 9 feedback and privacy markers. Development 58/58, production 0/58. Positive live-path controls present. Minified synthetic benchmark passed all six controls. No device or FPS measurement. Git worktree and index whitespace checks and individual untracked checks passed. 53 tracked changes, 23 untracked files including the supplied skill and prior work. Index empty. Financial services for transactions and wallet operations, monetary utilities, rules, indexes, navigation policy and navigation layer unchanged.

## N. OnePlus 15R targeted acceptance

Restart the unified launcher to load action redaction. Run pnpm.cmd lab on trusted private Wi-Fi with Expo Go. Require LOCAL LAB and synthetic example.invalid accounts. Stop the functional launcher before pnpm.cmd lab:benchmark for visual checks, with diagnostics off. No ADB. Record PASS, FAIL or unsupported separately. Do not capture credentials, links, financial data or codes.

1. Standard, More, Profile. Record whether Change password opens the form. Tap Update password with missing fields, mismatch, wrong current credential, then valid matching synthetic inputs. Observe keyboard open and closed, tap location, visible busy state, Back and duplicate behavior, acknowledgement and single return. Record the last observable stage only. Sign out and manually enter the new password. Verify the prior one fails. Reset the lab scenario before relying on fixture autologin.
2. Welcome, Sign in, Create account, Forgot password. Check small screen, paste, autofill, Show/Hide, live checklist, optional symbols, weak and mismatched choices, legacy login, neutral recovery receipt and generic errors offline. Verify unavailable Google is absent. Do not treat emulator actions as delivered mail.
3. More, Settings, Theme. Test System, Light and Dark through restart and OS change. Check welcome, auth, search, wallets, charts, transactions, settings, help, dialogs, toasts, sheets and floating tabs. Verify contrast, final rows on Large, no app indicators and stable scrolling.
4. Run both transaction cases from the linked protocol. Check mandatory wallet choice with multiple eligible wallets, remembered choice, switch accounts, historical rejection, change type, clear category, UTC date, notes and edits, exact decimals, rejected excess precision and overdraft, offline failure and draft Back. Compare final balance with acknowledged operations only.
5. Tools, Test capture restrictions. Check screenshots, recording and recent-task preview on auth, settings, sheets, dialogs, lock, navigation and account switch. Return to Allow synthetic screenshots for review. Record each unsupported native surface separately.
6. Settings, Security. Check no hardware and no enrollment where available. Cancel enable, then enable with strong biometrics. Background and return immediately, before and after one and five minute limits, reopen after process restart, cancel, fail, retry, verify online password fallback and confirm secure disable. Check no visible content before resolution, deep links, pending drafts and a second account. Test native prompts only on supported hardware.
7. Search Get Help by title and body offline, expand and collapse, test empty results and swipe back. Use TalkBack, large text, landscape, reduced motion, keyboard, interrupted gestures, Android Back and selected tabs. Verify Performance v2, no delayed outcomes, no stale dialog and exactly one navigation. Record subjective quality separately from any timing.
8. Carry signed-build capture, task windows, Google OAuth, enrolled biometric hardware, hosted email and expiry tests forward when unavailable. No physical result inferred from mocks or builds.

Stop pending physical feedback and explicit checkpoint authorization. Proposed future checkpoint `feat(account): refine premium authentication, privacy and transaction experience`. No Phase 2F.5. Production NO-GO.
