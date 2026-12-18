# Finote glass materials

## Phase 2F.4 closed locally | Production NO-GO

Read the [final acceptance and release gates](phase-2f4-r5-motion.md). Glide is the default root-tab motion with 245ms opaque directional travel. Keep the persistent capsule, live icons, retained Statistics and Performance v2 modal gestures. Standard Expo Go acceptance passed 7/7, with Excellent smoothness and the previous freezing sensation reported completely eliminated. The cause remains unconfirmed. Minified physical comparison, signed Android verification and native measurements remain open. PIN stays deferred. Wait for explicit Phase 2F.5 authorization.

Earlier phase notes below describe their original scope and approval state.

## Phase 2F.4-R4 | Accepted before R5

Read [R4 findings and phone checklist](phase-2f4-r4-visual-hierarchy.md). R3 passed 14/14 executable checks with PIN deferred. Use an opaque dock over lists and one measured indicator per radio group. In light mode keep gradients near white, panels plain and elevation limited to floating controls. Use Inter screenTitle, section, subsection, primary, supporting and metadata roles. Reserve tabular financial text for values. Use security disclosure for limitations and Lab Tools for diagnostics.

## Phase 2F.4-R3

Keep the selection capsule behind stable icon nodes. Use one spring target, measured positions, subtle highlighted edges and the existing tinted Android fallback. Center the lock identity, security glyph, online fallback and retry. Group More actions into contiguous rows. See [R3 findings](phase-2f4-r3-auth-navigation.md).

## Phase 2F.4-R2

The current hierarchy uses the root canvas, quiet borderless panel, elevated financial gradient, interactive glass with a selected capsule and high-opacity floating overlays. The previous uniform thin-border treatment below is retained for synthetic comparison. The tab bar now floats over scrolling content. Use the measured safe-area-inclusive TabHeight and 12 dp additional clearance. Keep a stable Android tint, a single floating shadow, directional top edges and high-contrast tabular numbers. No list blur. The lab Material comparison changes roles and density without changing data or Performance v2. See [R2 investigation and physical checklist](phase-2f4-r2-material-privacy-refinement.md).

Read [.agents/skills/finote-liquid-glass/SKILL.md](../.agents/skills/finote-liquid-glass/SKILL.md) before UI changes. Codex listed the supplied repository skill. The MockFlow design principles were adapted directly to React Native. No external wireframing, WireframePro, Claude, MCP or proprietary rendering dependency.

components/ui/tokens.ts defines glass roles for panels, controls, selections and floating surfaces. High opacity, a thin brighter top edge, violet selection, Inter and existing radii keep charts and values legible. Only floating surfaces add elevation. Controls, segmented choices, headers, fields, auth, financial cards, charts, tiles, grouped settings, feedback and sheets reuse the tokens. Keep real blur static and limited to existing iOS navigation. Android draws a stable tinted surface. Preserve measured tabs and bottom inset outside the scrolling list, final-row reachability, existing virtualization and Performance v2.

PreferenceRoot resolves System, Light and Dark from the shared device preference. Settings is the sole app theme editor. Removed Home, Wallet and Statistics controls and route-local overrides. The former transaction wrapper used fixed dark colors and forced a dark date picker while tiles inherited the root. Date picker now receives the active variant where supported. Android system-owned picker, permissions, autofill and keyboard appearance and indicators can differ. Application ScrollView and FlashList hide both indicators without disabling scroll. Check large text, TalkBack labels, focus return, contrast, keyboard, light/dark and reduced motion on device.
