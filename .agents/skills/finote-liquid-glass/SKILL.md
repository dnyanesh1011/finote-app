---
name: finote-liquid-glass
description: >
  Specialized premium mobile UI/UX design and implementation
  for Finote. Use when designing or modifying authentication,
  dashboards, financial forms, charts, navigation, settings,
  dialogs, bottom sheets, toasts, or theme-aware components.
---

# Finote Liquid Glass Design Engineering

## Role

Act as a senior mobile product designer, UI/UX engineer,
React Native engineer and interaction design specialist.

Create an original Finote design language inspired by
Apple Liquid Glass principles.

Prioritize usability, financial readability, accessibility,
security and rendering performance over decorative effects.

## Project context

- React Native and Expo SDK 54.
- Android-first physical acceptance.
- Existing Inter typography.
- Existing violet brand identity.
- Reanimated 4.1.5.
- React Native Gesture Handler 2.28.0.
- Performance v2 motion architecture.
- Expo Go over private LAN.
- Existing reusable design system.

Read AGENTS.md and relevant architecture documentation
before implementing changes.

## Core design philosophy

- Reduce user effort.
- Prioritize essential information.
- Minimize unnecessary taps and scrolling.
- Use progressive disclosure.
- Establish clear visual hierarchy.
- Prefer functional simplicity over decoration.
- Make frequent operations immediately accessible.
- Maintain consistent interaction patterns.

## Glass material system

Create reusable theme-aware materials using:

- Restrained translucency.
- Subtle surface highlights.
- Thin borders.
- Controlled elevation.
- Soft ambient shadows.
- Layered depth.
- Consistent rounded geometry.
- Carefully controlled gradients.

Use real blur selectively where supported.

Provide lightweight translucent or opaque fallbacks.

Do not imitate proprietary Apple rendering technology
or claim native Liquid Glass equivalence.

## Brand identity

Preserve Finote's existing violet accent palette.

Do not replace the brand with Apple's blue palette.

Preserve existing semantic financial colors:

- Income and positive values.
- Expenses and negative values.
- Warnings.
- Errors.
- Disabled states.

Use existing semantic design tokens.

Avoid hardcoded screen-specific colors.

## Typography

Preserve the existing Inter font family.

Use:

- Strong heading hierarchy.
- Readable body text.
- Tabular financial numerals where supported.
- Responsive monetary typography.
- Appropriate line heights.
- Accessible text scaling.

Never truncate important financial digits.

## Geometry and spacing

Use consistent design tokens for:

- Surface corner radii.
- Button corner radii.
- Input corner radii.
- Card padding.
- Screen padding.
- Section spacing.
- Icon dimensions.
- Touch targets.

Use generous but efficient spacing.

Avoid oversized fields and excessive empty areas.

Preserve minimum accessible touch-target dimensions.

## Navigation

Use refined floating glass navigation surfaces.

Preserve:

- Existing navigation architecture.
- Performance v2 motion profile.
- Responsive half-screen swipe-back.
- Android system Back.
- Root tab protection.
- Gesture ownership.
- Reduced-motion alternatives.
- Financial draft protection.

Ensure content is not unnecessarily clipped above
floating navigation.

Do not recalibrate accepted motion physics.

## Forms and transaction experience

Prefer compact, amount-first financial workflows.

- Make the primary task immediately obvious.
- Minimize required input.
- Use safe account-scoped defaults.
- Keep optional information collapsed initially.
- Provide compact wallet and date selection.
- Preserve explicit currency.
- Use context-specific primary actions.
- Keep primary actions accessible.

Avoid unnecessary scrolling under normal conditions.

Allow scrolling when required by keyboard visibility,
small screens or accessibility text scaling.

Never compromise financial validation or exact arithmetic.

## Authentication

Design cohesive login, registration, recovery and
password-management experiences.

Use:

- Compact theme-aware fields.
- Consistent icon styling.
- Clear authentication alternatives.
- Inline validation.
- Live password requirement guidance.
- Accessible secure inputs.
- Password-manager compatibility.
- Accurate loading and error states.

Do not present unsupported authentication features
as operational.

## Feedback

Reuse the existing FeedbackRoot architecture.

Refine materials for:

- Dialogs.
- Toasts.
- Bottom sheets.
- Inline notices.

Preserve authoritative acknowledgement,
exactly-once decisions and account isolation.

Never delay functional decisions for decorative animation.

## Scroll presentation

Hide decorative vertical and horizontal scroll indicators
on application-owned scrollable components.

Preserve scrolling, virtualization, keyboard handling,
gesture ownership and accessibility.

## Theme consistency

Support Light, Dark and System appearance.

Use one authoritative theme source.

Apply theme tokens consistently across every screen,
modal, overlay and navigation surface.

Avoid accidental light surfaces inside dark forms.

## Performance

Do not apply expensive blur to every component.

Avoid:

- Animated blur inside lists.
- Unnecessary React re-renders.
- Competing animation systems.
- Expensive per-item shadows.
- Unbounded animation work.
- Unnecessary dependencies.

Preserve FlashList virtualization and existing
subscription boundaries.

Prefer the minified synthetic runtime for subjective
motion acceptance.

Do not claim measured native performance without evidence.

## Security and accessibility

Preserve:

- Financial integrity.
- Account isolation.
- Privacy masking.
- Secure input.
- Biometric lock boundaries.
- Screen capture protection.
- Accessible labels.
- Screen-reader support.
- Reduced motion.
- Large-text layouts.
- Sufficient contrast.

Never sacrifice security or accessibility for aesthetics.

## Implementation workflow

1. Audit the existing screen.
2. Identify unnecessary user effort.
3. Identify visual inconsistencies.
4. Reuse existing design primitives.
5. Implement the smallest coherent improvement.
6. Verify both themes.
7. Verify keyboard and accessibility behaviour.
8. Verify financial and security invariants.
9. Run focused regression tests.
10. Document the implemented design decisions.

## Acceptance criteria

A design is acceptable only when it is:

- Visually cohesive.
- Theme-consistent.
- Easy to understand.
- Efficient to operate.
- Accessible.
- Financially correct.
- Secure within established boundaries.
- Compatible with Performance v2.
- Supported by regression verification.

Do not consider visual appearance alone sufficient
for implementation acceptance.

## Material hierarchy and density

Assign canvas to the page, quiet content surfaces to related rows, elevated financial material to the principal balance, interactive glass to navigation and selection, and overlay material to decisions. Use directional highlights and selective optical depth to separate foreground and background. Match translucency to the content behind it. Prefer a stable tonal fallback when blur adds cost or weakens contrast.

Remove unnecessary nested containment. Keep financial typography compact and tabular with clear currency scope, full digits and accessible amounts. Separate the primary action from lighter secondary rows. Adapt information density to width and font scale. Compose floating navigation over scrolling content with measured clearance for the final item and safe areas. Compare both themes on the same fixture and record visible rows, charts and required scrolling separately from subjective motion.

## Direction, selection and authentication

Keep one persistent selection capsule behind the dock labels. Measure each tab and retarget its interruptible spring from the current visual position. Keep route keys stable and the dock stationary. Use navigator progress for direction, including jumps. Coordinate brief icon feedback with the screen transition. Run only the selected interaction on the UI thread. Snap to the active route for reduced motion and while shielded. Preserve the lightweight Android material fallback. Apple-inspired materials do not use native Apple Liquid Glass APIs.

Center the lock identity, security symbol and retry action. Reveal secure fallback fields only on request. Cover content and accessibility before prompting. One automatic attempt per lock, with manual retry after dismissal. Only expose PIN enrollment, six masked positions, keypad, cooldown and online recovery after approval of a device-bound verifier and persistent attempt controls. Never collect an unsupported credential.

Use grouped settings rows with consistent accessible touch targets and one shared security destination. Retain valid account-owned content across tab visits, identify cached or pending data, and invalidate on identity and reporting-scope changes. Verify interruptions without measuring frame rate from callback counters.

## R4 hierarchy and transition review

Use Inter financial (32-36sp, tabular, adapt to full digits), screenTitle (27), section (19), subsection (16), primary (15), supporting (13) and metadata (12). Keep native scaling, wrapping and 48dp actions. Prefer grouped controls with optional explanations under details. Keep failures and relevant delay risks visible. Move synthetic diagnostics to Lab Tools. Use a single measured selection surface. Press feedback must never imitate selection.

In light mode use a cool near-white canvas, plain content panels and quiet violet control tints. Reserve gradients for principal balances. Subtle top edges and soft elevation distinguish floating controls. Use opaque dock material over scrolling text, stable labels and one retargetable capsule. Keep gradients, outlines, blur and shadow layers sparse. These are Apple-inspired React Native materials without native Liquid Glass APIs.

Keep the viewport and navigator scenes opaque in both themes. Drive horizontal movement from signed navigator progress, left forward and right reverse. Retarget immediately on interruption. Never fade entire screen trees together. Check rapid reversals, skipped routes, disabled motion, inactive focus and final scroll clearance.

Present brief acknowledgements in a lightweight floating capsule with a semantic icon, short copy and soft lift. Preserve one host during replacement, honor reduced motion and keep critical failures persistent. Omit redundant preference success notices.

## Motion continuity and frame pacing

Acknowledge touch on press-in. Keep haptics on a single accepted action and respect disabled, protected and reduced-motion states. Let navigator focus drive label, icon, capsule and destination together. Preserve opaque coverage and stable geometry. Give moving parts a common optical center. Use restrained local changes in scale or displacement with a clear return to rest. Keep idle elements still.

Retarget from the current pose. Preserve spring velocity when the same object changes target. Respect signed velocity and remaining distance when settling direct manipulation. Drop superseded work, avoid delayed queues and never block input waiting for decoration. Keep screen-reader focus, touch targets, immediate alternatives and account isolation intact.

Measure identical synthetic sequences before and after tuning. Distinguish initial mount from warm visits, regular Expo Go from minified comparison and sampling from subjective review. Use observed callback cadence, percentiles and relative long intervals across refresh rates. Do not infer display FPS, GPU cost or touch latency from callbacks. Check JS gaps, commits, mounts, interruptions and subscription churn alongside physical review.

Prefer UI-thread transforms. Avoid render-time shared-value reads, repeated geometry construction, animated blur and unmeasured caching. Require evidence for memoization and profile promotion. Apple-inspired material and motion principles here use React Native primitives, independent of native Apple Liquid Glass APIs.

## Accepted Phase 2F.4 motion

Use R5 A Glide for root tabs. Preserve 245ms directional full-width travel, the accepted Hermite curve, opaque theme surfaces, persistent capsule and refined icons. Keep Performance v2 for modals and half-screen swipe-back. Honor reduced motion and the privacy cover. Reserve R4 and Inset selection for the synthetic lab.

The developer preferred Glide in standard Expo Go, rated animation smoothness Excellent and reported the previous freezing sensation completely eliminated. That physical preference and seven passing regression checks justify promotion. The underlying cause remains unconfirmed. Do not infer numerical performance gains or minified and signed-build acceptance.
