# GODMODE Autonomous Design Workflow (`/godmode-design`)

> **Goal:** Create professional, anti-slop UI/UX design systems and implement stunning, responsive web interfaces.

---

## Stage 1: Brand, Visitor Mode & Canonical `DESIGN.md`
- Classify the surface **Visitor Mode** (`Persuade`, `Operate`, `Read`, `Experience`) via `impeccable-craft` and lock aesthetic intensity via `taste-skill` `business-kind` (`software`, `gaming`, `tech`, `product`, `service`, `place` — zero unsolicited WebGL/shaders on non-tech places/services).
- Select deliberate non-cliché Google Fonts pairing and generate a calibrated OKLCH / APCA-safe palette.
- Author or update the canonical 9-section `DESIGN.md` token specification before component styling.

## Stage 2: Layout & Zero-Effect Component Architecture
- Define responsive 5-tier layout (375px, 768px, 1024px, 1440px, 1920px / 50% zoom) enforcing Cowan `<= 4` simultaneous decision groups.
- Enforce `INV2`/`INV3a`: zero unnecessary `useEffect` in React components; fire discrete callbacks in handlers; prefer CSS `@starting-style`, CSS Anchor Positioning (`INV21`/`22` popovers outside trigger scale), `@container`, `:has()`, and `@media (hover: hover)` animating inner child nodes.
- Enforce `isImeKeyEvent` (`isComposing || keyCode === 229`) on inputs, `:user-invalid` <-> `aria-invalid` bridging, Lucide/vector SVGs (zero emojis), and hard craft-floor bans (no eyebrows/kickers, no nested cards, no 1-sided colored bars on rounded boxes).

## Stage 3: High-Aesthetic Implementation & Humanized Copy
- Theme native browser surfaces (`::selection`, `caret-color`, `scrollbar-color`, `text-underline-offset`, `tabular-nums`, Windows `<select>`, `color-scheme: dark`, `text-box: trim-both` on child `<span>`).
- Build responsive UI components handling all 5 states (Loading with `150-300ms` delay / `300-500ms` min hold, Empty, Error, Success, Offline).
- Run `humanizer` sweep across every headline, microcopy string, empty state, and tooltip to eliminate all 26 AI prose tells.

## Stage 4: Craft, Foundations & Accessibility Gate
- Audit APCA + WCAG 2.2 AA contrast (including WCAG 1.4.11 3:1 non-text suppression check) and `DEC-2` instant focus paint (`transition: none` on `:focus-visible`).
- Verify `impeccable-craft` 23 product foundations (custom 404, 1200x630 OG image, `/privacy` + `/terms`, reversible migrations, security headers).
- Run `taste-skill/scripts/gate.mjs` (or Playwright/DevTools MCP `--isolated` check) across desktop and mobile before delivery.
