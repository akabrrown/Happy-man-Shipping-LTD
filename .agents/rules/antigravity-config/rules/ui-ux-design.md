---
trigger: glob
globs: "**/*.{tsx,jsx,vue,svelte,html,css,scss}"
description: UI/UX design intelligence, design tokens, anti-slop rules, Web Interface Guidelines (MUST/SHOULD/NEVER), and 7-phase design review
---
# UI/UX Design System & Anti-Slop Directive

## 1. Design System Enforcement (`/design-plan`)
- No UI component or page markup may be generated without first defining a concrete design system (Tokens, Style, Typography, Spacing, Signature Element).
- Use `python .agents/skills/ui-ux-pro-max/scripts/search.py "<product/industry> <keywords>" --design-system -p "<Project>"` to derive:
  - Appropriate landing pattern (from 34 patterns)
  - Cohesive visual style (from 80 searchable styles / 51 active)
  - Color palette (from 194 industry profiles)
  - Typography pairing (from 74 font combinations with Google Fonts imports)
  - Specific anti-patterns for that industry

## 2. Anti-Slop Visual Checklist
- [ ] No generic purple/pink gradients or AI-template color schemes.
- [ ] No default untuned glassmorphism.
- [ ] No emojis used as functional icons; use vector SVGs (Lucide, Heroicons, Phosphor).
- [ ] `cursor: pointer` applied to all clickable controls.
- [ ] Transition durations calibrated (150–300ms) with ease-out or spring curves.
- [ ] All 5 UI states handled: Loading, Empty, Error, Success, Offline.

## 3. Resilient Text & Compact UI Layout
- **Heading Line Balance**: Use `text-wrap: balance` as a progressive enhancement. Layouts must never depend on a specific word remaining on the last line.
- **Non-Clipping Reflow**: Text must reflow cleanly without truncation or clipping at narrow viewports (375px) and 200% zoom.
- **Chips & Badges**: Overflowing chip collections must wrap or provide an operable `+n` disclosure. Truncated labels must provide an accessible full-value path for keyboard and touch.
- **Status Badges**: Meaning cannot rely on color alone. Include visible text/icon and ARIA context.
- **Cancellable Interactions**: Rapid clicks or route switches may cancel animation, but final semantic state, focus, and content must remain correct.

## 4. IME Composition Safety
- In search bars, chat inputs, and form fields, never trigger submit on Enter while CJK/IME composition is active (`if (e.isComposing || e.keyCode === 229) return;`).

## 5. Web Interface Guidelines (MUST / SHOULD / NEVER)

### Interactions — Keyboard
- MUST: Full keyboard support per [WAI-ARIA APG](https://www.w3.org/WAI/ARIA/apg/patterns/)
- MUST: Visible, unobscured focus rings (`:focus-visible`; group with `:focus-within`); sticky/fixed elements never cover focus
- MUST: Manage focus (trap, move, return) per APG patterns
- NEVER: `outline: none` without visible focus replacement

### Interactions — Targets & Input
- MUST: Hit target ≥24px (mobile ≥44px); if visual <24px, expand hit area
- MUST: Mobile `<input>` font-size ≥16px to prevent iOS zoom
- NEVER: Disable browser zoom (`user-scalable=no`, `maximum-scale=1`)
- MUST: `touch-action: manipulation` to prevent double-tap zoom
- SHOULD: Set `-webkit-tap-highlight-color` to match design

### Interactions — Forms
- MUST: Hydration-safe inputs (no lost focus/value)
- NEVER: Block paste in `<input>`/`<textarea>`
- MUST: Loading buttons show spinner and keep original label
- MUST: Enter submits focused input; in `<textarea>`, ⌘/Ctrl+Enter submits
- MUST: Keep submit enabled until request starts; then disable with spinner
- MUST: Accept free text, validate after—don't block typing
- MUST: Allow incomplete form submission to surface validation
- MUST: Errors inline next to fields; on submit, focus first error
- MUST: `autocomplete` + meaningful `name`; correct `type` and `inputmode`
- SHOULD: Disable spellcheck for emails/codes/usernames
- SHOULD: Placeholders end with `…` and show example pattern
- MUST: Warn on unsaved changes before navigation
- MUST: Compatible with password managers & 2FA; allow pasting codes
- MUST: Trim values to handle text expansion trailing spaces
- MUST: No dead zones on checkboxes/radios; label+control share one hit target

### Interactions — State & Navigation
- MUST: URL reflects state (deep-link filters/tabs/pagination/expanded panels)
- MUST: Back/Forward restores scroll position
- MUST: Links use `<a>`/`<Link>` for navigation (support Cmd/Ctrl/middle-click)
- NEVER: Use `<div onClick>` for navigation

### Interactions — Feedback
- SHOULD: Optimistic UI; reconcile on response; on failure rollback or offer Undo
- MUST: Confirm destructive actions or provide Undo window
- MUST: Use polite `aria-live` for toasts/inline validation
- SHOULD: Ellipsis (`…`) for options opening follow-ups ("Rename…") and loading states ("Loading…")

### Interactions — Touch & Drag
- MUST: Generous targets, clear affordances; avoid finicky interactions
- MUST: Delay first tooltip; subsequent peers instant
- MUST: `overscroll-behavior: contain` in modals/drawers
- SHOULD: When suppressing page rubber-band bounce, set `overscroll-behavior: none` on `<html>` inside `@media (pointer: fine)`; keep coarse-pointer page defaults for pull-to-refresh. Test hybrid touch devices: `pointer` describes the primary input, and `none` also disables scroll chaining and native swipe navigation
- MUST: During drag, disable text selection and set `inert` on dragged elements
- MUST: Drag/swipe/pinch/path gestures have a tap/click and keyboard alternative unless essential
- MUST: If it looks clickable, it must be clickable

### Interactions — Autofocus
- SHOULD: Autofocus on desktop with single primary input; rarely on mobile

### Animation
- MUST: Honor `prefers-reduced-motion` (provide reduced variant or disable)
- SHOULD: Prefer CSS > Web Animations API > JS libraries
- MUST: Animate compositor-friendly props (`transform`, `opacity`) only
- NEVER: Animate layout props (`top`, `left`, `width`, `height`)
- NEVER: `transition: all`—list properties explicitly
- SHOULD: Animate only to clarify cause/effect or add deliberate delight
- SHOULD: Choose easing to match the change (size/distance/trigger)
- MUST: Animations interruptible and input-driven; autoplay only for muted, non-essential loops
- MUST: Autoplay motion >5s alongside other content has pause, stop, or hide controls
- MUST: Correct `transform-origin` (motion starts where it "physically" should)
- MUST: SVG transforms on `<g>` wrapper with `transform-box: fill-box`

### Layout
- SHOULD: Optical alignment; adjust ±1px when perception beats geometry
- MUST: Deliberate alignment to grid/baseline/edges—no accidental placement
- SHOULD: Balance icon/text lockups (weight/size/spacing/color)
- MUST: Verify mobile, laptop, ultra-wide (simulate ultra-wide at 50% zoom)
- MUST: Respect safe areas (`env(safe-area-inset-*)`)
- MUST: Avoid unwanted scrollbars; fix overflows
- SHOULD: Flex/grid over JS measurement for layout

### Content & Accessibility
- SHOULD: Inline help first; tooltips last resort
- MUST: Skeletons mirror final content to avoid layout shift
- MUST: `<title>` matches current context
- MUST: No dead ends; always offer next step/recovery
- MUST: Design empty/sparse/dense/error states
- SHOULD: Curly quotes (“ ”); avoid widows/orphans (`text-wrap: balance`)
- MUST: `font-variant-numeric: tabular-nums` for number comparisons
- MUST: Redundant status cues (not color-only); icons have text labels
- MUST: Accessible names exist even when visuals omit labels
- MUST: Use `…` character (not `...`)
- MUST: `scroll-margin-top` on headings; "Skip to content" link; hierarchical `<h1>`–`<h6>`
- MUST: Resilient to user-generated content (short/avg/very long)
- MUST: Locale-aware dates/times/numbers (`Intl.DateTimeFormat`, `Intl.NumberFormat`)
- SHOULD: `translate="no"` on brand names, code tokens, & identifiers to prevent garbled auto-translation
- MUST: Accurate `aria-label`; decorative elements `aria-hidden`
- MUST: Icon-only buttons have descriptive `aria-label`
- MUST: Prefer native semantics (`button`, `a`, `label`, `table`) before ARIA
- MUST: Media has captions/transcripts/descriptions as applicable; controls are keyboard-operable; decorative media hidden from assistive tech
- MUST: Non-breaking spaces: `10&nbsp;MB`, `⌘&nbsp;K`, brand names

### Content Handling
- MUST: Text containers handle long content (`truncate`, `line-clamp-*`, `break-words`)
- MUST: Flex children need `min-w-0` to allow truncation
- MUST: Handle empty states—no broken UI for empty strings/arrays

### Performance
- SHOULD: Test iOS Low Power Mode and macOS Safari
- MUST: Measure reliably (disable extensions that skew runtime)
- MUST: Track and minimize re-renders (React DevTools/React Scan)
- MUST: Profile with CPU/network throttling
- MUST: Batch layout reads/writes; avoid reflows/repaints
- MUST: Mutations (`POST`/`PATCH`/`DELETE`) target <500ms
- SHOULD: Prefer uncontrolled inputs; controlled inputs cheap per keystroke
- MUST: Virtualize large lists (>50 items)
- MUST: Preload above-fold images; lazy-load the rest
- MUST: Prevent CLS (explicit image dimensions)
- SHOULD: `<link rel="preconnect">` for CDN domains
- SHOULD: Critical fonts: `<link rel="preload" as="font">` with `font-display: swap`
- SHOULD: `<video autoplay muted loop playsinline>` over animated GIF; provide still/reduced-motion alternative
- SHOULD: Short non-essential loops include a Safari H.264 MP4 `<picture>` source, `prefers-reduced-motion` media condition, and still fallback

### Dark Mode & Theming
- MUST: `color-scheme: dark` on `<html>` for dark themes
- SHOULD: `<meta name="theme-color">` matches page background
- MUST: Native `<select>`: explicit `background-color` and `color` (Windows fix)

### Hydration
- MUST: Inputs with `value` need `onChange` (or use `defaultValue`)
- SHOULD: Guard date/time rendering against hydration mismatch

### Design
- SHOULD: Layered shadows (ambient + direct)
- SHOULD: Crisp edges via semi-transparent borders + shadows
- SHOULD: Nested radii: child ≤ parent; concentric
- SHOULD: Hue consistency: tint borders/shadows/text toward bg hue
- MUST: Accessible charts (color-blind-friendly palettes)
- MUST: Meet contrast—prefer [APCA](https://apcacontrast.com/) over WCAG 2
- MUST: Increase contrast on `:hover`/`:active`/`:focus`
- SHOULD: Match browser UI to bg
- SHOULD: Avoid dark color gradient banding (use background images when needed)

## 6. 7-Phase Pre-Delivery Verification (`/design-review`)
Before concluding UI feature work, audit the live interface across 5 viewports:
- **375px (Mobile)**: Tap targets ≥ 44×44px, `<input>` font-size ≥ 16px, no horizontal scroll, collapsible navigation.
- **768px (Tablet)**: Balanced grid reflow and margins.
- **1024px (Laptop)**: Consistent typography scale and rhythm.
- **1440px (Desktop)**: Baseline desktop composition.
- **1920px / 50% zoom (Ultra-Wide)**: Max-width content containers prevent overstretched lines.
- **WCAG 2.2 AA & APCA**: Contrast preferred per APCA, visible `:focus-visible` rings, logical keyboard order, zero console/hydration errors.
- **Compliance & Billing UX**: Link Privacy Policy & Terms on both Sign-Up and Settings (listing all third-party services); NEVER load analytics/pixels/session replay before clicking **Accept** and provide an equal-prominence **Reject** button; display price, renewal date, and cancellation method next to Subscribe buttons plus a one-tap **Cancel** in Settings.

## 7. Impeccable Craft Floor, Visitor Modes & Humanized Copy (`impeccable-craft`, `taste-skill`, `humanizer`)
- **Visitor Surface Modes**: Classify each primary surface (`Persuade`, `Operate`, `Read`, `Experience`) and route aesthetic energy via `business-kind` (`software`, `gaming`, `tech`, `product`, `service`, `place` — zero unsolicited WebGL/shaders on non-tech places/services).
- **Hard Craft Bans**: Ban kickers/eyebrows above headlines, nested bordered cards inside cards, equal-size 3-card uniform grids, unrequested hero-metric templates, one-sided color bars on rounded boxes, unrequested neo-brutalist hard shadows, decorative gradient text, ambient decorative blur blobs, emojis as UI icons, and unpinned cliché AI fonts.
- **Native Surface & Typography Polish**: Theme browser surfaces (`::selection`, `caret-color`, `scrollbar-color`, `text-underline-offset`, `font-variant-numeric: tabular-nums`); enforce Cowan `<= 4` simultaneous decision groups; apply `text-box: trim-both` on child `<span>` (never directly on flex/inline-flex containers); adjust weight/tracking for light-on-dark typography.
- **Canonical 9-Section `DESIGN.md` & Humanized Copy**: Record visual tokens in the canonical 9-section `DESIGN.md` specification and run a `humanizer` sweep across all UI copy, empty states, and docs to purge the 26 AI prose tells (`Not X, but Y`, forced triads, inflated buzzwords, one-line dramatic closers, bold-colon lists).
