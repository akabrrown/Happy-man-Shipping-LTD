---
description: Run the 7-phase design review (Web Interface Guidelines MUST/SHOULD/NEVER, APCA & WCAG 2.2, 5 viewports, interaction flows, performance, console health) on a page or URL
argument-hint: [url-or-file] [optional focus, e.g. "mobile nav" or "checkout flow"]
---

# /design-review

Perform an evidence-based, 7-phase design review on the target UI before calling work complete, enforcing all rules in `web-design-guidelines`, `impeccable-craft`, `modern-web-platform`, `humanizer`, `taste-skill` (`2.5.1`), and `ui-ux-design.md`.

## Inputs
- **Target URL or File:** `$1` (e.g. `http://localhost:3000/pricing` or `src/app/page.tsx`)
- **Optional Focus:** `$2` (e.g. "mobile navigation", "checkout modal", "dark mode contrast")

If no target is given, ask for the dev-server URL or file path, or run `node .agents/skills/taste-skill/scripts/gate.mjs` / `node scripts/design-audit.mjs` against the build output. Use `npx chrome-devtools-mcp@latest` (`--isolated` via `browser-testing-with-devtools`) for live browser, console, network, accessibility-tree, and performance trace verification.

---

## The 7-Phase Execution Protocol

### Phase 0: Baseline Setup & Hydration
- Render at 1440×900 in a browser or test runner (disable browser extensions that skew runtime).
- Check immediate console output: 0 errors, 0 hydration mismatches (guard date/time rendering; inputs with `value` have `onChange` or use `defaultValue`), 0 failed assets.
- Verify `<title>` matches current context, `<meta name="theme-color">` matches background, and `color-scheme: dark` on `<html>` for dark themes.

### Phase 1: Interactions, React Runtime & Touch/Drag
- **Keyboard & Instant Focus (`DEC-2` / WAI-ARIA APG):** Full keyboard support; visible, unobscured `:focus-visible`/`:focus-within` rings with **zero transition fade** on focus paint (sticky/fixed elements never cover focus); trap/move/return focus properly; NEVER `outline: none` without visible focus replacement.
- **React & CSS Platform Invariants (`INV2` / `INV3a` / `INV21`):** Zero unnecessary `useEffect`/`useLayoutEffect` in component files; callbacks fire inside handlers; CSS Anchor Positioning / `[popover]` decoupled from trigger transform/scale; `:user-invalid` <-> `aria-invalid` bridge + debounced `aria-live="polite"`; canonical `isImeKeyEvent` guard on Enter submit.
- **Targets & Input:** Hit target ≥24px (mobile ≥44px); mobile `<input>` font-size ≥16px; `touch-action: manipulation`; NEVER disable zoom (`user-scalable=no`, `maximum-scale=1`).
- **Forms & State:** Never block paste; loading buttons keep original label + spinner (`150-300ms` delay, `300-500ms` min visible); errors inline next to fields & submit focuses first error; `autocomplete`, meaningful `name`, correct `type`/`inputmode`; label+control share hit target; warn on unsaved changes; URL reflects filters/tabs/pagination; Back/Forward restores scroll; links use `<a>`/`<Link>` (NEVER `<div onClick>`).
- **Feedback & Touch/Drag:** Confirm destructive actions or provide Undo window; `overscroll-behavior: contain` in modals/drawers; `@media (pointer: fine)` for `overscroll-behavior: none`; during drag disable selection and set `inert`; keyboard/click alternative for gestures.

### Phase 2: Responsive Viewport Matrix & Layout
- Audit across viewports: **375px (Mobile)**, **768px (Tablet)**, **1024px (Laptop)**, **1440px (Desktop)**, and **1920px / 50% zoom (Ultra-Wide)**.
- Respect `env(safe-area-inset-*)`; avoid unwanted horizontal/vertical scrollbars; enforce Cowan `<=4` decision groups; `text-box: trim-both` on child `<span>` (never directly on flex/inline-flex containers); flex/grid over JS layout measurement.

### Phase 3: Visual Craft Floor, Animation & Dark Mode
- **Craft Floor & Design:** Theme browser surfaces (`::selection`, `caret-color`, `scrollbar-color`, `text-underline-offset`); verify zero banned patterns (kickers/eyebrows, nested cards, equal 3-card uniform grids, 1-sided rounded bars, unrequested neo-brutalist shadows, gradient text, decorative blur, AI-cliché fonts); validate `business-kind` discipline (`taste-skill`); accessible color-blind-friendly charts; native `<select>` explicit `background-color`/`color` (Windows fix); avoid dark gradient banding.
- **Animation:** Honor `prefers-reduced-motion`; animate compositor-friendly props (`transform`, `opacity`) only; stabilize text scale with `translateZ(0)` wrapper; NEVER animate layout props (`top`, `left`, `width`, `height`) or use `transition: all`; SVG transforms on `<g>` with `transform-box: fill-box`; pause/stop/hide controls for autoplay motion >5s; account for Firefox 129 `allow-discrete` probe quirks.

### Phase 4: Content, Copy Humanization & Accessibility
- **Contrast:** Prefer [APCA](https://apcacontrast.com/) over WCAG 2 (plus WCAG 1.4.11 3:1 non-text suppression check); increase contrast on `:hover`/`:active`/`:focus`.
- **Humanizer Copy & Foundations Audit:** Purge all 26 `humanizer` AI prose tells from visible UI text, empty states, and docs; confirm `impeccable-craft` foundations (custom 404, favicon/app icons, 1200x630 OG tags, `/privacy` + `/terms` links).
- **Semantics & Formatting:** Skip-to-content link, `scroll-margin-top` on headings, hierarchical `<h1>`–`<h6>`, native semantics before ARIA, descriptive `aria-label` on icon-only buttons, `aria-hidden` on decorative elements, non-color-only status cues, curly quotes (`“ ”`), `…` character, `tabular-nums`, `Intl.*`, `translate="no"` on brand/code tokens, non-breaking spaces (`10&nbsp;MB`, `⌘&nbsp;K`).

### Phase 5: Content Handling & Boundary Stress
- Text containers handle overflow (`truncate`, `line-clamp-*`, `break-words`); flex children use `min-w-0` to allow truncation.
- Skeletons mirror final content; empty/sparse/dense/error states handled with no dead ends or broken UI for empty strings/arrays.

### Phase 6: Performance & Health
- Profile with CPU/network throttling; verify re-render discipline (React DevTools/React Scan) and batched DOM reads/writes; mutations target `<500ms`.
- Virtualize lists `>50` items; preload above-fold images & critical fonts (`font-display: swap`); `<link rel="preconnect">` for CDNs; explicit dimensions (`CLS < 0.1`); `<video autoplay muted loop playsinline>` (with Safari H.264 `<picture>`/`prefers-reduced-motion` fallback) over animated GIFs.

---

## Output Report Structure

Rank all findings in terse `file:line` format strictly by severity:
```markdown
## Design Review — [Page/URL]
**Verdict:** [Ship / Ship with fixes / Needs work] | Viewports: 375, 768, 1024, 1440, 1920 (50% zoom)

### Blockers (Must fix before merge — violates MUST/NEVER or fails APCA/WCAG)
- `file:line` — [Observation] → [Rule violated] → [Fix] · Evidence: [Console/Screenshot]

### High (SHOULD violations / Significant polish defect)
- ...

### Medium (Noticeable improvement)
- ...

### Nitpicks (Minor styling touches)
- ...

### What's Working (Positive design choices to keep)
- ...
```
