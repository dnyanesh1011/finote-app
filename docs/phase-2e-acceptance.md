# Finote | OnePlus 15R testing

## Final functional acceptance | 22/22 PASS

The user confirmed completion on OnePlus 15R with Expo Go over LAN using the unified local lab. Original checks passed 15/15, graphical Statistics 6/6 and corrected yearly reporting 1/1. The last five results close the original four gaps and the separate year correction.

| Scenario | Final physical result |
| --- | --- |
| Empty | PASS. First-wallet creation guidance visible. |
| 1,000 transactions | PASS. Final Wallet history entry fully visible. |
| 1,000 transactions | PASS. Final Statistics transaction fully visible. |
| Standard | PASS. All More and Settings options accessible. |
| Standard | PASS. Report year updates charts, totals and history consistently. |

The automated baseline is separately recorded as 137/137. Native dark-mode dialog mismatch is a deferred visual defect. Production remains NO-GO pending historical currency reconciliation and correction of decimal projection incompatibility.

## Start once

From PowerShell in X:\finote-app run

~~~powershell
pnpm.cmd lab
~~~

1. Use a trusted private Wi-Fi network shared with the laptop. The project targets Expo SDK 54.0.38. Use [SDK 54 compatible Expo Go for Android](https://expo.dev/go?device=true&platform=android&sdkVersion=54). No USB setup is needed.
2. Wait for the standard account and Metro to be ready. Scan the terminal QR in Expo Go. Confirm **LOCAL LAB / Signed out / Tools** at the top. If the banner is absent, stop. Never enter a real email, password, wallet, receipt or other personal information.
3. Tap **Tools**, then **Standard**. This signs in to the Auth Emulator. Use the real Home, Wallet, Statistics and More tabs. Tap **More > Developer Tools** or the top banner to change scenarios. No shell variables or Metro restarts between checks.
4. Finish or cancel edits before switching. Open a scenario again to resume it. Confirm **Reset** to replace its shortcut with a fresh seeded identity. The previous local account remains in memory until shutdown. Theme and device settings persist separately under lab storage keys. Visibility follows the account.
5. Stop with Ctrl+C in the original window. Emulator data is temporary. Restarting Metro through the command creates a new session. Reloading the app clears in-memory login. Select a scenario again.

## Graphical Statistics | 6/6 physical PASS

The user verified the income and expense bars, net cash flow line, expense category donut, interactive selection, reporting period switching, and scrolling with perceived animation smoothness in Expo Go over LAN on OnePlus 15R. Weekly values were manually checked for mathematical consistency. No measured FPS. This evidence predates the multi-year scope correction.

## Reusable regression checks

1. In Standard, compare the same UTC period, currency and wallet with Home. On the previously tested seed after one 20,000 income, expect 23,000 income, 300 expenses, 22,700 net and 98.7% savings. Avoid a duplicate submission if resuming.
2. Tap bars, points and previous/next. Check both plots select the same date and show exact amounts. Switch periods, wallet and currency. With confirmed activity spanning two years, change Report year. Check the UTC dates, plots, totals, donut, savings and history all follow the selected year. Monthly spans the current UTC month and preceding eleven. Select donut categories and compare the legend to history.
3. Check hidden amounts with TalkBack, larger text, both themes, reduced motion and disabled haptics. Verify Empty and scroll through the 1,000 transaction case past the charts to history. Check the final row clears the tabs.

## One acceptance pass

The following scenarios are reference instructions for future testing. The final physical results above supersede the earlier partial score.

| Scenario | Check |
| --- | --- |
| Empty | Home explains why balance is unavailable. Review wallets opens Wallet. Confirm first-wallet guidance and New wallet are visible. Create an INR wallet without an image. Rename it. |
| 1,000 transactions | Select the wallet and scroll its full history to the final row. Open the last row and return. Home intentionally shows only the latest 30. |
| 1,000 transactions | Open Statistics, choose yearly, scroll past chart and categories to the last activity. Select bars and change periods. Check for jumps or unreachable rows. |
| Standard | Scroll More and Settings to their final controls, including after enlarging text. Check TalkBack, Android Back and keyboard dismissal. The tab bar should reserve its own space. |
| Empty after creation | Add income 10, then expense 2. Double tap submit. Expect balance 8 and one row per action. Edit expense to 3, expect 7. Try an overdraft. Cancel then confirm deletion, verify reversal, and remove the wallet only after verified empty history. |
| Historical | The new INR wallet has a real zero. Phone pay has legacy amounts with no confirmed currency. Home should label the INR figure as partial and exclude Phone pay. Check unconfirmed activity. Only here, on synthetic data, submit income 20000 to Phone pay. Current compatibility code may label it USD. Reset afterward. This is a known release risk. |
| Mixed currencies | Check independent INR, USD and EUR balances. Change period, currency and wallet filters. Verify accessible labels and no cross-currency total. |
| Standard | Open Profile, change a sample name, cancel logout and then sign out. Check search by Lab entry, pagination on the large scenario, calculators, local-only CSV using recent UTC dates, settings persistence and masking. Cancel file selection once. Use a private local folder for sample CSV. External rates and image uploads are disabled. |
| Loading / Error and retry | Home shows simulated loading for about 4.5 seconds or an error until Try again. Both then use the real account feed. Other screens use real emulator queries throughout. |
| Any | Rapidly change tabs, interrupt presses, change theme, toggle haptics, app and system motion and privacy. Check focus restoration and Back after opening a picker. Switch accounts and check that previous rows and privacy state disappear. |

## Authentication and reset

Tools shows the active synthetic email. For manual login or a password-change test use the disposable fixture password `FinoteDemo1!`. Use only invented values. The real change-password flow reauthenticates before updating. After changing the password, use the login screen with your new test password or reset that scenario. Automatic scenario selection uses the original fixture password. Password recovery in the emulator does not deliver real email. Never share reset links, tokens or logs containing them.

## Troubleshooting

- The launcher selects an attached private Wi-Fi IPv4 address. If multiple adapters are ambiguous, use the reported private Wi-Fi address as a session-only FINOTE_LAN_IP override and run the same command. Do not use localhost on the phone.
- The phone must reach the laptop on TCP 8081 (Metro), 9199 (Auth), 8180 (Firestore) and 9188 (scenario selection). If blocked, check that both devices share the same trusted subnet without guest isolation. Do not forward ports or expose the emulators publicly. Stop instead of switching to a real Firebase project.
- Close other Metro and emulator sessions before launching. Use the current QR after every server restart. A cached QR can point to an expired session. If an emulator fails, the lab stays on the demo client. Offline SDK behavior can include stale data or waiting requests.
- On the laptop only, after stopping the lab, `pnpm.cmd lab:check` verifies both emulators, local relays, fixture counts, profile and password changes, scenario reset and authorization. It does not require the phone.
- Report the scenario, step, expected and observed result, Expo Go and OS versions, accessibility settings and sanitized error code. Use synthetic examples only. Subjective smoothness in Expo Go cannot establish signed-build performance.

See [engineering evidence](development-status.md) and [Phase 2F planning](phase-2f-roadmap.md). The previous standalone demonstrations remain available as internal fixtures. They are not required for this acceptance pass.
