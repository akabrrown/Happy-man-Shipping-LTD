---
trigger: glob
globs: "**/*.{ts,tsx,jsx,css}"
description: Frontend standards, UI/UX Pro Max v2.0 anti-slop rules, and responsive design guidelines
---
# Frontend & UI/UX Standards

## 1. Component Architecture & State
- **Components**: Small, composable, single responsibility. Server Components by default in Next.js App Router; add `"use client"` only for state, effects, browser APIs, or event handlers, pushed to the leaf.
- **State**: Server state in TanStack Query / server fetch, URL state in search params, local UI state in `useState`; global client store (Zustand) only when truly cross-tree. Derive, don't duplicate. No effect to sync state that can be computed.
- **Hooks**: Exhaustive deps honored; `useMemo`/`useCallback` only after profiling or for referential stability across memoized children; custom hooks for reusable logic; stable `key`s (never array index for reorderable lists).

## 2. Design Tokens & Anti-Slop Discipline
- **Pre-Build Planning**: Run `/design-plan` or `python .agents/skills/ui-ux-pro-max/scripts/search.py "<query>" --design-system -p "<Project>"` to establish design tokens, typography, and palette before writing UI.
- **Styling**: Tailwind with CSS variables for semantic tokens (`primary`, `secondary`, `accent`, `background`, `foreground`, `card`, `muted`, `border`, `ring`). No magic pixel numbers.
- **Anti-AI Tells**: Zero generic purple/pink gradients, zero default glassmorphism blobs, zero uniform pill buttons, zero emojis as functional icons (use SVG: Lucide/Heroicons/Phosphor).
- **Transitions**: Tuned duration (150–300ms) with ease-out or spring physics. `cursor: pointer` on all interactive elements. Always honor `prefers-reduced-motion`.

## 3. Resilient Text & Compact UI (v2.0)
- **Headings**: Use `text-wrap: balance` as a progressive enhancement; never assume a specific word stays on the last line across zoom, widths, fonts, and locales.
- **Non-Clipping Layout**: Essential text must reflow without clipping at narrow widths (375px), browser zoom (200%), and font scaling.
- **Chips & Badges**: Chip collections must wrap or provide an operable `+n` disclosure. Compact labels should remain whole; unavoidable truncation requires an accessible full-value path (tooltip/popover) for keyboard, pointer, and touch.
- **Badge Semantics**: Badge status cannot rely on color alone. Include text or icon, programmatic state, and context for screen readers.
- **Cancellable Interactions**: Rapid clicking or fast navigation may cancel animations, but final semantic state, focus, and content must remain completely accurate.

## 4. Forms, Input & IME Composition
- **Validation**: React Hook Form + Zod resolver with identical server-side schema validation.
- **Real-Time Recovery**: Clear errors as soon as the user corrects the field. Never clear valid input when other fields fail.
- **Unsaved Changes**: Warn users before navigating away from dirty forms. Keep focus inside modal dialogs.
- **IME Composition Safety**: In search fields and form textareas, never trigger submit on Enter while Japanese, Chinese, or Korean IME composition is active (`if (e.isComposing || e.keyCode === 229) return;`).

## 5. Accessibility & Web Interface Guidelines (MUST / SHOULD / NEVER)
- **Strict Enforcement**: Follow all `MUST` / `SHOULD` / `NEVER` directives in `.agents/skills/web-design-guidelines/SKILL.md`, `.agents/skills/impeccable-craft/SKILL.md`, `.agents/skills/modern-web-platform/SKILL.md`, and `.agents/rules/ui-ux-design.md` (Keyboard APG, `:focus-visible`, targets ≥24px/44px, ≥16px mobile input font, `touch-action: manipulation`, compositor-only animations, `prefers-reduced-motion`, APCA contrast, `min-w-0` flex truncation, `>50` list virtualization, `color-scheme: dark`, Windows `<select>` colors, hydration-safe inputs/dates).
- **React Anti-Effect & Native CSS First (`INV2` / `INV3a`)**: Zero unnecessary `useEffect` or `useLayoutEffect` in component files; fire discrete interaction callbacks inside event handlers instead of reactive effect watchers. Prefer CSS-native `@starting-style`, CSS Anchor Positioning (`INV21`/`INV22` popovers decoupled from trigger transform/scale), `@container`, and `@media (hover: hover)` animating inner child nodes rather than JS layout observers.
- **IME Composition & Form Validation**: Use a canonical `isImeKeyEvent(e)` guard (`e.nativeEvent.isComposing || e.keyCode === 229`) across search/chat inputs before Enter submits. Pair native `:user-invalid` styling with an `aria-invalid` bridge and a single debounced `aria-live="polite"` error announcer.
- **Contrast & Instant Focus (`DEC-2`)**: Prefer APCA over WCAG 2; minimum WCAG 2.1 AA fallback (≥ 4.5:1 normal text, ≥ 3:1 large text/controls, WCAG 1.4.11 3:1 non-text suppression check); never fade focus rings on tapped/focused inputs (`transition: none` on outline/box-shadow focus state).
- **Keyboard Path**: Unbroken logical tab index, visible focus ring (`:focus-visible` / `:focus-within`), sticky elements never obscure focus, manage focus trap/move/return per APG.
- **Screen Readers**: Descriptive `aria-label` on icon buttons, `aria-hidden` on decorative elements, native semantics before ARIA, semantic heading hierarchy (`h1`–`h6`) with `scroll-margin-top`, skip-to-content link.

## 6. Performance & Viewport Matrix
- **Images/Fonts**: `next/image` with explicit width/height, modern formats (AVIF/WebP), responsive `sizes`, lazy below fold, priority for LCP. `next/font` with WOFF2 and `font-display: swap`.
- **5-Tier Viewport Verification**: Audit layout across 375px (mobile), 768px (tablet), 1024px (laptop), 1440px (desktop), and 1920px (wide).
