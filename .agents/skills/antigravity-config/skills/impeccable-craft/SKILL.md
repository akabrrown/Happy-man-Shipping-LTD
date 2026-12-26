---
name: impeccable-craft
description: Design-director UI engineering synthesizing Impeccable v4.13.1, Astryx React/StyleX architecture invariants, and Awesome DESIGN.md 9-section tokens. Enforces visitor surface modes (Persuade, Operate, Read, Experience), craft-floor bans, browser-surface theming, Cowan <=4 working-memory rule, React anti-Effect INV2/INV3a invariants, canonical IME composition guards, elevation/focus separation, and native iOS/Android platform conformance.
tags: [design-system, impeccable, astryx, design-md, craft-floor, react, accessibility, mobile]
version: 1.0.0
---

# Impeccable Craft & Component Architecture

Distilled engineering doctrine from `impeccable` (v4.13.1), `astryx` design system invariants, and `awesome-design-md` canonical `DESIGN.md` specifications.

---

## 1. Surface Visitor Modes (Match Ambition to Context)

Choose the mode from the surface being built, never from the company brand alone:
- **Persuade** (landing, pricing, marketing): Bold POV; first viewport must demonstrate the real mechanism and primary action (not an abstract hero shell).
- **Operate** (dashboards, admin, settings, forms, tables): Familiarity and clarity win; fixed rem scale (1.125–1.2 ratio), restrained accent usage, 150–250ms transitions, zero page-load choreography, full states (`default`, `hover`, `focus`, `active`, `disabled`, `loading`, `error`). Avoid modals unless interruption or protected focus is truly required.
- **Read** (docs, articles, guides): Calm reading column (`45–75ch` measure), clear hierarchy and wayfinding; brand personality lives in the frame/rail, never fighting the prose.
- **Experience** (portfolios, showcases): The artifact leads immediately; interface chrome recedes.

---

## 2. Craft Floor & Hard Visual Bans

### Always Verify Before Shipping
- **Browser Surfaces Styled:** Theme text selection (`::selection`), caret (`caret-color`), custom scrollbars (`scrollbar-color` / `scrollbar-width`), `:focus-visible` ring, `text-underline-offset`, and `tabular-nums` from the palette. Leaving OS defaults is a prime AI-assembly tell.
- **Shadows & Elevation:** Use one primary boundary cue per surface (soft offset blur shadow OR crisp border — never both competing at full strength). Keep focus/validation rings visually distinct from elevation shadows (`design:elevation-hierarchy`).
- **Light-on-Dark Type Compensation:** When setting light text on dark grounds, adjust all 3 axes slightly: `+line-height`, `+letter-spacing`, and `+1 weight step` where thin weights clip.
- **Optical Trim (`text-box`):** Apply `text-box: trim-both cap alphabetic` directly on the label `<span>` (never on an `inline-flex` button wrapper, which fails to trim anonymous flex text items). Match `@font-face` fallback `size-adjust` to cap-height ratios.
- **Cowan Working Memory Ceiling:** Never present more than `4` peer options at a single decision point without grouping or progressive disclosure; nav menus `<= 5` top-level items.

### Unconditional Refusals
- **No eyebrow/kicker labels above headings** — delete the small tracked uppercase label and let the heading carry itself.
- **No equal-size `[icon + heading + text]` card grids** or nested cards inside cards.
- **No hero-metric boilerplate** (`big number + small label + accent`).
- **No one-sided accent stripe on rounded boxes** (`border-left: 4px solid` inside a rounded card).
- **No hard-offset shadows (`4px 4px 0`)** outside a deliberate neo-brutalist brief.
- **No gradient text fills, decorative glass/blur, emoji icons, or monospace costumes** outside code/data/measurements.
- **No unpinned training-data font defaults** (`Fraunces`, `Playfair Display`, `Cormorant`, `Space Grotesk`, `Plus Jakarta Sans`, `Outfit`, `DM Sans`, `Inter`-as-display) unless explicitly pinned by brief/brand.

---

## 3. Canonical `DESIGN.md` Schema (`awesome-design-md`)

When establishing or documenting a visual system, produce `DESIGN.md` in canonical order (with machine-readable YAML frontmatter for tokens):
1. `Overview` (Creative North Star, mood, density, target mode)
2. `Color Palette & Roles` (Semantic token name + `oklch`/`hex` + role; derive secondary text on colored surfaces from surface/foreground hue, never generic gray)
3. `Typography Rules` (Families, scale hierarchy, line-height, tracking, `text-wrap: balance` / `pretty`)
4. `Component Stylings` (Buttons, inputs, cards, nav across all interactive states)
5. `Layout Principles` (Spacing scale, container max-widths, `4px` base step rhythm)
6. `Elevation & Depth` (Shadow vs tonal boundary system)
7. `Do's and Don'ts` (Named project rules + hard bans)
8. `Responsive Behavior` (Breakpoints, pointer/hover rules, collapse logic)
9. `Agent Prompt Guide` (Quick token sheet for downstream builders)

---

## 4. Astryx React, CSS-Native & IME Invariants

- **Zero Unnecessary Effects (`INV2`, `INV3`, `INV3a`):** Component files hold zero `useEffect`/`useLayoutEffect`/`useInsertionEffect`. Fire `onChange`/`onSave`/`onOpenChange` synchronously in event handlers (never from an Effect reacting to state). Isolate external-system Effects inside purpose-built hooks preceded by `// Effect: synchronizes <external>. Not a callback, ref callback or CSS because <reason>.`
- **CSS-Native First:** Use `@starting-style` for dialog entry (never `useState + rAF`), CSS Anchor Positioning for overlays (render popovers outside triggers so trigger press-scale doesn't scale the popover), `@container` queries over `ResizeObserver`, `:has()` over JS state syncing, `@media (hover: hover)` guards (animate inner `.card-surface` child on hover so hit box never shifts and flickers), and `animation-timeline: scroll()` over scroll state listeners.
- **Focus Paint Performance (`DEC-2`):** Tapped text inputs show their focus ring immediately without fade transitions (cuts repaints from ~18 to 2 in Chromium).
- **Canonical IME Guard:** Guard Escape/Enter/navigation key handlers with `if (e.isComposing || e.keyCode === 229) return;` via `e.nativeEvent` (retaining `keyCode === 229` for Safari/legacy IMEs). Track `compositionstart`/`compositionend` refs separately for `onInput` editors.
- **Non-Text Contrast Suppression Test (`WCAG 1.4.11`):** Mentally suppress a decorative border/fill; if control identity or state becomes unclear, at least one identifying cue must reach `3:1` against adjacent colors.
- **Physical vs Logical CSS (`RTL`):** Use `margin-inline-start`, `padding-inline`, `inset-inline-start` in RTL-capable UIs, keeping centering transforms (`left: 50%; transform: translateX(-50%)`) physical.

---

## 5. Product Foundations & Native Platform Conformance

- **23 Foundations Gates (`foundations.md`):** Ensure tracked files have zero secrets, contrast passes, custom framework 404 exists, full icon/favicon + `1200x630` OG image assets exist, live `/privacy` + `/terms` routes exist, all dependencies resolve to real packages without unused majors behind, Dependabot/Renovate + error tracking initialized, reversible `down` DB migrations, no hand-written files `>1,000` lines, HTTPS/HSTS/security headers, SPF+DMARC DNS, and `/.well-known/security.txt`.
- **Native iOS / Android Parity:** iOS (`44x44pt` targets, Dynamic Type, `17pt` body / `11pt` floor, SF Symbols, edge-swipe back, safe-area insets); Android (`48x48dp` targets w/ `8dp` gap, Material 3 color roles, `sp` units, predictive back, window + IME insets).
