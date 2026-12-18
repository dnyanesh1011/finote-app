# Phase 2F.4 | Profile, security and privacy

Phase 2F.4 closed locally. See [final R5 acceptance and outstanding gates](phase-2f4-r5-motion.md) for the current decision. Earlier acceptance and authorization notes below are historical. Production NO-GO.

## Phase 2F.4-R | Historical remediation record

Original physical result 9/10. P5 remains open. The previous six-character policy and original acceptance plan below are historical. See [credential policy](authentication-security-architecture.md). Follow [remediation and physical checklist](phase-2f4-remediation.md).

## A. Audit before implementation

Clean main 6c1c416, ten ahead, 235 tests across 33 files at handover. Expo 54.0.38, Reanimated 4.1.5 and Gesture Handler 2.28.0. No dependency change. Source findings below describe the starting point, not observed production incidents.

| Severity | Evidence and risk |
| --- | --- |
| High | context/auth-context.tsx reauthenticated then updated the captured user without checking the current session again. services/user-service.ts awaited profile recovery before a write with no second check. Switching could leave stale work in flight. |
| High | services/user-profile.ts returned existing document email and arbitrary fields. Firestore users documents allow owner-written fields. They cannot attest identity, verification or provider. No evidence of a rules bypass. A trusted profile schema and stronger rule validation require separate review. |
| Medium | Profile and password editors lacked draft and pending exit protection. Generic provider errors could include raw SDK messages. Sign-out cleared state independently of the Auth listener. Login and registration also redirected independently. Recovery relied on React state for duplicate protection and suggested delivery. |
| Medium | Signed-in profile had no provider or verification status. Change password was offered without checking linkage. Old profile images could initiate remote requests. No safe private upload or full deletion service exists. |
| Low | Settings mixed device and per-account preferences. Export already scopes reads, checks folder ownership boundaries and limits dated rows, but owner and backup limitations need prominent guidance. |
| Retain | One root Auth observer, UID-keyed stack, feedback disposal, account visibility storage and masked chart/row paths. No need for a second provider, financial subscription or motion changes. |

## B. Information architecture

More opens Profile for identity, name editing, Security, Settings, Data and sign-out. Reuse the existing editor, password, signed-out recovery and export routes. Settings separates device preferences from the account mask. Keep destructive lifecycle operations unavailable.

C. Profile uses initials, Auth identity and saved vs draft name. Display names accept up to 80 trimmed characters with a letter or digit and reject controls. Firestore transaction acknowledgement precedes success. Existing exit gate protects dirty and pending forms. No profile image fetch or upload.

D. Password changes require a linked password provider, current email and fresh credential verification. Check the same session before submission and after acknowledgement. Six characters is the existing client floor. Firebase decides additional policy. Drafts are local, hidden by default and cleared at submission, background or unmount. A submitted operation may finish despite a lost response. Do not retry automatically.

E. Recovery validates email and reports the same neutral outcome for unknown or disabled identities as for accepted requests. Never promise delivery. Rate limits and interruptions have safe messages. Auth state observer owns redirects. No SDK error text or credential persistence.

F. Account visibility stays keyed by UID, hidden while unresolved. Appearance, locale, motion and haptics are device settings. Masking covers rendered amounts, chart summaries and accessible financial values. It does not hide free-text notes, form input or CSV contents. The export identifies the signed-in account, warns about sensitive fields and requires a selected local Android folder. Dated transaction CSV only, inclusive UTC dates and existing 10,000 row limit. No backup, deletion, external sharing or upload by Finote. A file write already handed to Android cannot be recalled if ownership changes.

G. One Auth listener owns identity and sign-out state. Auth metadata overrides any stored profile claim. Session generation and actual Firebase user object fence operations. A provider lock and synchronous form locks block repeated execution. The UID-keyed stack and feedback scope clear old UI. Critical writes require acknowledgement. No new financial subscription, financial service, security rule or monetary change. Keep H2 and H4 containment.

## H. Synthetic evidence

The existing seven demo-finote-lab scenarios remain isolated. Extended scripts/verify-lab.mjs checks password linkage, wrong credential rejection, correct reauthentication, password update, sign-out, fresh sign-in and a signed-out reset request on the connected loopback Auth emulator. No live messages, OOB links or codes are used for acceptance. No new client-side lab controls. Benchmarks remain opt-in. Mocked deferred requests exercise interruption and switching deterministically.

### Capabilities and limits

Use Firebase Auth snapshot fields from the latest session load. Verification can be stale until sign-in again. A password provider entry indicates linkage, not proof that a current password is known. The server must accept the credential and new password. No additional production policy was queried. See [Firebase account management](https://firebase.google.com/docs/auth/web/manage-users) and [password policy](https://firebase.google.com/docs/auth/web/password-auth). No verification email action, email change, linked-provider management, MFA assessment, device trust, session list, PIN, biometrics, screenshot protection, encryption claim, public photo upload, trusted deletion or full-account backup.

An in-flight server request cannot be recalled by a session switch. Guards suppress later steps and stale UI. Clearing React state is not guaranteed memory erasure. Device autofill, TalkBack, native focus and visual quality require phone testing. Never share emulator action links, export contents or credentials. Prefer a fresh lab scenario after sensitive tests.

## I. Verification | 2026-12-18

- Isolated demo-finote Firestore suite passed 262/262 across 35 files including the 235-test baseline. New coverage includes 17 Auth provider and policy cases, six account renderer cases and four export cases. Injected failures and deferred promises verify guarded callbacks. The provider tests mock Firebase and the profile write service. The emulator integration separately exercises real emulator APIs.
- Financial-operation emulator 56/56, migration planner 13/13, reconciliation 10/10, navigation 22/22, feedback 19/19, motion presentation 9/9, comparison 7/7, sampling 8/8 and benchmark isolation 4/4. Unified lab 7/7 with added wrong-password rejection and Auth emulator reset request. Used separate ports to leave the running lab undisturbed.
- TypeScript and strict ESLint passed with zero errors and warnings. Expo install --check compatible. Doctor 18/18. Android development JS and production Hermes exports passed. Original 37 lab, six feedback, seven comparison and five diagnostic controls were present in development and absent from production. Five account UI strings appeared in both builds. New verification script output appeared in neither. No new client fixtures. Loopback minified benchmark bundle passed synthetic client, rate and upload guard checks. Git diff and new-file whitespace checks passed.
- Frozen v2 profile, left-edge exclusion through midpoint, 45% full-width completion, native input priority and existing feedback remain unchanged. The previous eight Excellent motion ratings and separate Good expanded gesture rating are historical. No new device or performance claims.

## J. OnePlus 15R acceptance | pending

Use pnpm.cmd lab for diagnosis or pnpm.cmd lab:benchmark for final subjective checks. Stop your previous lab before switching. Scan its QR over trusted LAN in Expo Go. Require LOCAL LAB. Select Standard. Leave diagnostics off. Use only synthetic accounts. Note the generated Standard email from Tools. The synthetic initial password is the sign-in fixture in scripts/verify-lab.mjs. Reset Standard > Reseed creates a fresh account with a different address and UID. Do not reseed during persistence checks. Do not use real email or passwords.

1. More > Profile. Check initials, correct registered address, verification status, password linkage and unavailable deletion guidance. No internal ID, account score or upload control.
2. Edit profile. Blank and control-only names cannot save. Edit a valid name. Dismiss keyboard with Back and swipe from 40% on ordinary content. Keep editing retains it. Repeat and discard. Saved name stays unchanged.
3. Save a new valid name with rapid repeated taps. Expect one confirmed success, one return and updated identity. Reopen after switching away and back. Interrupt Wi-Fi before submitting a different edit, reconnect and retry only if still unsaved.
4. Profile > Change password. Check masked fields, independent Show/Hide, select text, background and reopen. Check incomplete fields, a short password and mismatched confirmation. Try an incorrect current password. No success and no change.
5. With the synthetic current password, submit matching new credentials twice rapidly. Pending Back stays guarded. After acknowledgement sign out and sign in manually with the changed password. Use Tools to reset the synthetic scenario if necessary. Do not put credentials in reports.
6. Sign out first with Cancel and then confirm once. Welcome > Login > Forgot password. Try invalid input, then a synthetic lab address. Check pending and neutral guidance. Repeat with an unknown example.invalid address. No delivery claim. Interrupt connectivity and confirm retry guidance.
7. More > Settings > Hide financial amounts. Check Home, Wallet, Statistics, Search, and spoken labels. Switch to Empty using LOCAL LAB Tools. Confirm independent visibility. Return to Standard and reload in the same lab session. Device appearance and motion settings remain shared.
8. Profile > Export transactions. Check account email, date range, sensitivity, unencrypted CSV and backup warning. Cancel once, then select a private local Android test folder with Standard dates. Confirm completion only for a successful save. No upload. Check Empty separately.
9. Using the lab switcher while an operation is pending where practical, verify no old identity, draft, feedback or record appears in the replacement account. Do not claim a transition if the request completed too quickly. Mocked interleavings cover this separately.
10. Repeat representative interactions with light and dark themes, large text, TalkBack and reduced motion. Check labels, announcements, focus return, Android Back, self-contained dialogs, protected text selection and the left-half swipe. Record motion impressions separately from previous acceptance.

Continue only on developer feedback. No physical tests claimed. No commit until physical acceptance and explicit closure authorization. Proposed checkpoint **feat(account): refine profile, authentication security and privacy experience**. Do not start 2F.5. Production NO-GO pending [production gates](production-roadmap.md), including independent review, historical evidence, reconciliation, coordinated deployment, trusted wallet lifecycle, recovery, private storage, credentials, privacy, Android release checks and pilot approval.
