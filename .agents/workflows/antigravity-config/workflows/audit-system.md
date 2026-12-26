---
description: Master post-build shortcut to audit an entire built website or application end-to-end against every GODMODE OS rule, skill, security gate, UI guideline, and DevTools check
argument-hint: [url-or-repo-path] [optional production-url]
---

# /audit-system — Master End-to-End System Audit Shortcut

Single command to verify an entire built website, SaaS, or API against **all GODMODE OS rules, skills, and workflows** after implementation, returning an empirical **GO / NO-GO Scorecard** before launch or `git push`.

## Inputs
- **Target Repo / URL:** `$1` (default: current workspace `.` and dev server URL if running)
- **Live Staging/Prod URL (optional):** `$2`

---

## Phase 1: Preflight & Automated Build/Test Ground Truth
1. Load `verification-before-completion` and `full-audit`.
2. Run typecheck, lint, unit/integration suite, and production build (`npm run build` / language equivalent). Record exact pass/fail counts — mark `[VERIFIED]` or `[BLOCKED]`.

---

## Phase 2: Full 15-Axis Deep Codebase Audit (`/full-audit`)
Run the full sweep across all project files (never stop after checking one sample):
1. **Vertical Peer Benchmark & Footprint Audit (`domain-system-benchmarks`, `footprint-elimination`)**:
   - Classify the built system into its 1–2 verticals across all **14 benchmarks** (SaaS, Fintech, E-Commerce/Marketplace, Dev Platform, AI/RAG, Real-Time Collab, Media/Streaming, Booking/Logistics, Health/EdTech, Auth, Programmatic Video Rendering, Generative AI Studios, Real-Time Voice/Avatar, Quant/Broker Trading) and flag every violated peer invariant (e.g., mutable balances instead of double-entry ledger, missing GiST exclusion in bookings, dynamic pricing on historical orders, RAG without pre-retrieval tenant ACL filtering, missing `seam-gate` / white-flash opaque `#root` in video rendering, blocking sync I/O or missing WebSocket teardown in voice streaming, un-gated broker orders or secret leakage in trading subprocesses) as a **Blocker**.
   - Check dead code, TODOs, console logs, generic placeholder identifiers, narration comments, git-history secrets.
2. **Security, Platform Crypto & Universal RLS (`security-hardening`, `security.md`, `modern-web-platform`)**:
   - AuthN/AuthZ + IDOR checks on every endpoint; **Row-Level Security (`ENABLE ROW LEVEL SECURITY`) on EVERY DB table**.
   - Zod boundary validation, SQLi/XSS/SSRF (`169.254.169.254` & RFC 1918 block), `HMAC-SHA256` raw-body webhooks + replay protection.
   - `Sanitizer.setHTML()` / strict `DOMPurify` parity, `Clear-Site-Data` on logout, `Partitioned` CHIPS cookies, Façade third-party embeds, FedCM, WebCrypto 96-bit IV + AEAD `additionalData`.
3. **Anti-Lawsuit Privacy, Consent & Billing UX (`legal-compliance-copy`, `paywalls`, `ui-ux-design.md`)**:
   - Live `/privacy` and `/terms` linked on **Sign-Up AND Settings** listing all real SDKs/services.
   - Zero analytics/pixels/session replay before clicking **Accept**, with equal one-tap **Reject**.
   - Clear price, renewal date, and cancellation method beside Subscribe + working one-tap **Cancel** in Settings.
4. **Defensive Coding, Scaling & Zero-Cost CPU (`defensive-coding`, `production-engineering`, `zero-cost-cpu-optimization.md`, `performance.md`)**:
   - Mutation idempotency/locks, bounded retries + exponential backoff + jitter, circuit breakers, DLQs.
   - N+1 query check, connection pool sizing, ISR/CDN `Cache-Control`, `Server-Timing` headers, zero DB auth calls on public middleware, `scheduler.yield()` / Web Workers for long tasks.
5. **Cloud, Containers, IaC & SRE (`cloud-native-iac-and-delivery`, `sre-incidents-and-postmortems`)**:
   - Multi-stage non-root Docker, K8s probes + `preStop`, CI lockfile/SBOM/secret scans, SLIs/SLOs/burn-rate alerts, PITR backups vs `RPO`/`RTO`.

---

## Phase 3: UI/UX Craft, Humanizer, Accessibility & Live DevTools (`/design-review` + `chrome-devtools-mcp`)
1. **Impeccable Craft & Taste Discipline (`impeccable-craft`, `taste-skill`, `frontend.md`)**:
   - Verify Visitor Mode (`Persuade`/`Operate`/`Read`/`Experience`), `business-kind` discipline, hard craft bans (no eyebrows/kickers, nested cards, equal 3-card grids, 1-sided rounded bars, emojis as UI icons), React `INV2`/`INV3a` (no unnecessary `useEffect`), `isImeKeyEvent`, `DEC-2` instant focus ring, `:user-invalid`/`aria-invalid` bridge, `150-300ms`/`300-500ms` loading hold.
2. **23 Product Foundations & 26 Humanizer AI-Prose Tells (`impeccable-craft`, `humanizer`)**:
   - Confirm custom 404, favicons/app icons, 1200x630 OG tags, `<1,000` line hand-written files, reversible down migrations, `security.txt`, SPF/DMARC readiness.
   - Audit all user-facing copy, empty states, labels, and READMEs against all 26 `humanizer` AI writing patterns.
3. **Live Browser Verification (`npx chrome-devtools-mcp@latest --isolated`, `/design-review`, `/web-quality`)**:
   - Inspect live rendered pages across **375px, 768px, 1024px, 1440px, and 1920px (50% ultra-wide zoom)**.
   - Check zero console errors/hydration warnings, zero failed network requests, zero tracking cookies before Consent Accept, APCA contrast, hit targets (`>=24px`/`>=44px`), Core Web Vitals (`LCP < 2.5s`, `INP < 200ms`, `CLS < 0.1`), and keyboard navigation.
4. **Pre-Push External Skill & MCP Gate (`AGENTS.md`)**:
   - Run `npx skills add https://github.com/vercel-labs/agent-skills --skill web-design-guidelines` and `npx chrome-devtools-mcp@latest --version` before any push to GitHub.

---

## Phase 4: Consolidated GO / NO-GO Scorecard Output
Produce one structured report:
- **Exact Verdict:** `GO` or `NO-GO` (Blocker count, High count, Medium count).
- **10-Axis Scorecard (/10 each with `[VERIFIED]` / `[NOT VERIFIED]` evidence):** Security & RLS, Privacy/Legal Compliance, UI Craft & Taste, Accessibility (APCA/WCAG/APG), Modern Web & React Invariants, Performance & Zero-Cost CPU, Reliability & Scaling, Copy Quality (`humanizer`), Foundations (23 checks), Cloud/SRE/Testing.
- **Prioritized Remediation List (`file:line`):** Flagged for user confirmation before applying destructive/history/legal edits.
