---
name: modern-web-platform
description: Modern Web Platform engineering patterns distilled from GoogleChrome/modern-web-guidance (280+ features across 18 categories). Covers CSS Anchor Positioning & Popover fallbacks, Interest Invokers ARIA rules, :user-invalid to aria-invalid accessibility sync, Customizable <select>, Sanitizer/DOMPurify parity, Privacy Engineering (Clear-Site-Data, CHIPS Partitioned, Embed Facades, FedCM), scheduler.yield()/postTask(), Client-Side WebCrypto, WebGPU fallbacks, Built-in AI, and Declarative/Imperative WebMCP.
tags: [web-platform, anchor-positioning, popover, aria, sanitizer, privacy, webmcp, built-in-ai, webgpu, scheduler, css]
version: 1.0.0
---

# Modern Web Platform Engineering (`modern-web-guidance`)

High-signal modern browser APIs, accessibility bridges, fallback caveats, and privacy-first platform defaults replacing bloated legacy JavaScript workarounds.

---

## 1. Modern HTML, CSS & Top-Layer UI

- **Popover & Light Dismiss (`[popover]`):**
  - Prefer native `[popover]` and `<dialog>` top-layer promotion over custom z-index portal managers.
  - If supporting older browsers with `@oddbird/popover-polyfill`, feature-detect `!Object.hasOwn(HTMLElement.prototype, "popover")`, use `setAttribute`/`removeAttribute` instead of pre-load IDL properties, and combine `:is(:popover-open, .\:popover-open)`.
- **CSS Anchor Positioning (`anchor-name` / `position-anchor`):**
  - Never ship unconditional `inset: auto; margin: 0;` without wrapping inside `@supports (position-area: block-end)` (or `@oddbird/css-anchor-positioning` feature detection via `CSS.supports("anchor-name: --a")`) — otherwise non-supporting browsers strand centered popovers at `(0, 0)`.
  - When polyfilling with `position-try-fallbacks`, use `anchor()` insets instead of `position-area` and avoid wrapping polyfilled rules inside `@supports`.
- **Customizable `<select>`:**
  - Use `appearance: base-select`, `::picker(select)` with `transition-behavior: allow-discrete` + `@starting-style`, `:open::picker-icon`, and `<button><selectedcontent></selectedcontent></button>` (never deprecated `<selectedoption>`). Always pair `<select>` with `name` + `<label>`.
- **Discrete `display` Transitions Quirk:**
  - Never rely solely on `CSS.supports('transition-behavior', 'allow-discrete')` (Firefox 129 parses true without animating `display`); probe a temporary element's computed `display` transition if JS behavior depends on it.
- **Autofill Styling:** Combine `:is(:autofill, :-webkit-autofill)` and style background via inset `box-shadow` (never `background-color` or layout-shifting padding/border changes), preserving accessible focus outlines.
- **Modern Color & Text:** Use `light-dark()` with `prefers-color-scheme` custom property fallbacks + `color-scheme: light dark`; use `font-size-adjust`, `text-wrap: balance` (headings), `text-wrap: pretty` (prose), `font-variant-numeric: tabular-nums`, and `:has()` for child-state container styling.
- **Multi-Tab Cross-Origin Font Cache:** Pair `cross-origin-storage(...)` with `integrity()` inside `@font-face src: url(...)` when reusing shared CDN fonts safely.

---

## 2. Accessibility & ARIA Synchronization

- **`:user-invalid` $\leftrightarrow$ `aria-invalid` Bridge:**
  - Native `:user-invalid` does not toggle ARIA validity automatically across browsers. Initialize fields to `aria-invalid="false"`, sync to `"true"` on `blur` / `change` / `invalid` (clear on `input`), and dynamically add/remove error IDs in `aria-describedby` **only while the error is visible**.
  - Route blur/change error announcements through a single debounced (`~500ms`) page-level polite `aria-live` region rather than turning every error element into a live region; focus the first invalid field on failed submit.
- **Interest Invokers (`interestfor` / `popover="hint"`):**
  - Never move focus into hover/interest previews (`WCAG 3.2.1`), never wire `aria-describedby` when hint text duplicates the trigger's `aria-label`, and sync `aria-expanded` from the non-bubbling `toggle` event via capture listener on toggletips.
- **`focusgroup`:** Place `focusgroup` inside `[popover]`, never on the `[popover]` root itself; add `focusgroup="none"` while items are hidden if polyfilling.
- **Forms & Validation Patterns:** Put `<input>`/`<select>`/`<textarea>` inside `<form>` with `<label for>`, single card-number `<input autocomplete="cc-number" inputmode="numeric">`, `autocomplete="street-address"` or `address-line1` + `postal-code`, and never enforce Latin-only regex patterns on names/addresses!

---

## 3. Privacy, Sanitization & Client Crypto

- **Privacy-by-Design Defaults:**
  - Collect lowest granularity (age bracket `<select>` vs full DOB); offer anonymous/guest flows before forced signup; scrub PII before telemetry.
  - Never store auth tokens or unencrypted PII in `localStorage`/`sessionStorage`; set `HttpOnly; Secure; SameSite=Lax` on first-party cookies and `Partitioned` (`SameSite=None; Secure; Partitioned`, CHIPS) for cross-site embeds.
  - Send `Clear-Site-Data: "cookies", "storage", "cache"` on logout endpoints.
  - Apply the **Façade Pattern** for third-party embeds (render lightweight placeholder until user click mounts the `<iframe>`); use `Permissions-Policy` header and `navigator.userAgentData` over sniffing `navigator.userAgent`; zero canvas/WebGL fingerprinting.
  - Use **FedCM** (`navigator.credentials.get` with `identity` provider) for federated logins where supported.
- **Sanitizer API (`el.setHTML`) Parity:**
  - Feature-detect `'setHTML' in Element.prototype`. When dynamically lazy-loading `DOMPurify` fallback, pass `{ ALLOW_ARIA_ATTR: false, ALLOW_DATA_ATTR: false, KEEP_CONTENT: false, RETURN_TRUSTED_TYPE: true }` so disallowed tags and attributes are stripped identically to native `Sanitizer`.

---

## 4. Performance, Workers, WebGPU, WebMCP & Built-In AI

- **Main-Thread Yielding & Scheduling:** Break up tasks `>50ms` via `scheduler.yield()` (fallback `setTimeout(..., 0)`), use `scheduler.postTask()` (`user-blocking`, `user-visible`, `background`) for prioritized work, and load heavy polyfills (e.g., `Temporal`) strictly dynamically after feature detection.
- **Hardware-Capable WebGPU:** Request a fresh adapter per device, request only needed features/limits, wrap buffer/command submissions in `validation` and `out-of-memory` error scopes, listen to `device.lost`, and always fall back gracefully to WebGL2/CPU.
- **Client-Side Built-in AI:** Use browser `Translator`, `Summarizer`, and `LanguageModel` APIs behind availability checks when offline/low-latency local inference suffices.
- **WebMCP Agentic Exposure:** Expose page actions to client-side browser agents via `document.modelContext.registerTool()` (cleaned up with `AbortController`) or declarative form attributes (avoiding duplicate registration on signal forms).
