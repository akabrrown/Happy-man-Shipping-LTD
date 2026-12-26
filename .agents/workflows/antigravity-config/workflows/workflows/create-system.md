---
description: Master shortcut to activate all GODMODE OS rules, skills, and staged pipelines when creating a new system from scratch or uploaded docs
argument-hint: [goal-or-spec-path] [optional domain/stack, e.g. "Next.js + Postgres SaaS"]
---

# /create-system — Master System Build Activator

Single shortcut command to load and enforce the full **GODMODE OS** stack (architecture, security, Universal RLS, Zero-Cost CPU, anti-slop UI/UX craft, modern web APIs, humanizer copy, Red/Green TDD, and DevTools verification) across every stage of building a system.

## Inputs
- **Goal or Spec Doc:** `$1` (description, prompt, or path to PRD / brief / wireframe / API spec)
- **Target Stack (optional):** `$2`

---

## Stage 0: Document Ingestion & Preflight (STOP Before Coding If Spec Provided)
1. **Synthesize Everything First:** Read all attached documents/PRDs/wireframes/schemas completely. Extract entities, user roles, external integrations, compliance obligations, and hard constraints.
2. **Preflight Environment Audit:** Check existing workspace structure, dependencies, MCP servers, and environment variables.
3. **Rule Zero Plan Signoff:** If a PRD/spec document is provided and architecture is not yet signed off, present the **Phased Implementation Blueprint** (Mapped Skills/Rules/Workflows table, Entity/RLS boundaries, 9-section `DESIGN.md` direction, cost/trade-offs) and pause for explicit confirmation before writing application code.

---

## Stage 1: Specification, Peer Benchmarking & Architecture (`/spec-suite` + `/system-design`)
- Ensure the five foundational documents exist (or generate them concisely): **PRD -> TDD -> `DESIGN.md` (9-section) -> App Flow -> Backend Schema**.
- Load `domain-system-benchmarks`, `system-design-architect`, `distributed-database-scaling`, `godmode-api-design-blueprints`, and `godmode-database-orm-mastery`:
  - Classify the system's vertical(s) in `domain-system-benchmarks`, record named production peer systems, and enforce every vertical data/locking invariant (e.g., double-entry ledgers for Fintech, GiST exclusion for Booking, ACL-before-retrieval for RAG, atomic inventory + price snapshots for E-Commerce).
  - Define domain boundaries, read/write consistency model, connection pool budget `(CPU * 2) + spindles`, indexing, pagination, and rate limiting.
  - Enforce **Universal RLS (`ENABLE ROW LEVEL SECURITY`)** on every user-scoped table so users can only read/mutate their own rows (`IDOR` protection by design).
  - Plan **Zero-Cost CPU** defaults: ISR `revalidate`, `Server-Timing` headers, edge `Cache-Control`, singletons, `Promise.all()`, zero auth DB calls in public middleware.

---

## Stage 2: Design Tokens, Peer Brand Reference & Craft Spec (`/design-plan` + `/godmode-design`)
- Load `impeccable-craft`, `domain-system-benchmarks` (`brand-design-index.md`), `ui-ux-pro-max`, `taste-skill`, and `ui-ux-design.md`:
  - Select 2–3 peer brand references from the 134 specs in `brand-design-index.md` (`awesome-design-md-main/design-md/`) matching the system vertical to anchor color restraint, spacing density, and typographic contrast.
  - Classify primary surfaces by **Visitor Mode** (`Persuade`, `Operate`, `Read`, `Experience`) and route aesthetic energy via `business-kind` (`software`, `gaming`, `tech`, `product`, `service`, `place`).
  - Write the canonical 9-section **`DESIGN.md`** (palette in OKLCH/APCA contrast pairs, curated font pairing, spacing/radius/elevation tokens, Cowan `<= 4` decision groups, browser-surface styling `::selection` / `caret-color` / `scrollbar-color`).
  - Lock hard craft bans: zero kickers/eyebrows, zero nested cards, zero equal 3-card grids, zero 1-sided colored bars on rounded boxes, zero emojis as icons, zero AI-cliché fonts or unrequested gradients.

---

## Stage 3: Red/Green TDD Implementation (`/godmode-build` + `modern-web-platform`)
- Enforce `.agents/rules/01_anti_rationalization_tdd.md`: write failing unit/integration test -> confirm failure -> write minimal clean implementation -> refactor cleanly.
- **Backend & Security (`security.md`, `godmode-auth-security-hardening`, `defensive-coding`):**
  - Zod schema validation at every boundary, parameterized queries, idempotency keys/fencing tokens on mutations, `HMAC-SHA256` raw-body webhooks with replay nonces, SSRF egress blocking, `Clear-Site-Data` on logout, `Partitioned` CHIPS cookies, WebCrypto fresh 96-bit IV + AEAD `additionalData`.
  - **Anti-Lawsuit Privacy & Billing:** Live `/privacy` and `/terms` linked on Sign-Up & Settings listing all third-party SDKs; zero tracking/pixels/analytics before explicit **Accept** with equal-prominence **Reject**; price + renewal date + cancellation path beside Subscribe buttons + one-tap **Cancel** in Settings.
- **Frontend & Modern Platform (`frontend.md`, `modern-web-platform`, `web-design-guidelines`):**
  - Zero unnecessary `useEffect`/`useLayoutEffect` (`INV2`/`INV3a`); callbacks fire inside handlers; CSS-native `@starting-style`, CSS Anchor Positioning / `[popover]`, `@container`, `:has()`, `:user-invalid` <-> `aria-invalid` bridge, `Sanitizer.setHTML()` / strict `DOMPurify` parity.
  - `isImeKeyEvent` composition guard, `DEC-2` instant focus ring paint, all 5 UI states (Loading with `150-300ms` delay / `300-500ms` min hold, Empty, Error, Success, Offline), `min-w-0` flex truncation, list virtualization (`>50`).
- **Humanized Copy (`humanizer`):**
  - Purge all 26 AI prose tells from UI headings, CTAs, empty states, emails, and documentation.

---

## Stage 4: Verification, Live Browser QA & Pre-Push Gate (`/audit-system`)
- Run typecheck, lint, unit/integration tests, and Playwright E2E checks; fix every failure empirically (`[VERIFIED]`).
- Verify `impeccable-craft` **23 Product Foundations** (custom 404, app icons, 1200x630 OG image, reversible down migrations, `<1,000` line files, security headers, `/.well-known/security.txt`).
- Before `git push`, run `/audit-system` including `npx skills add https://github.com/vercel-labs/agent-skills --skill web-design-guidelines` and `npx chrome-devtools-mcp@latest --isolated` live browser verification across all 5 viewports (`375px` to `1920px` / 50% zoom).
