# full-audit.md — global workflow

Trigger: `/full-audit` (optionally `/full-audit [path]` to scope to a
subdirectory instead of the whole project).

## What this does

Runs a complete, audit-only sweep of the current project against every
relevant skill. Changes nothing on the first pass — this is diagnosis,
not remediation. Work through every category below in order, for every
file in scope, not just the first few that look clean. Present one
consolidated report at the end (§Report format), then wait for
confirmation before fixing anything.

This is a deliberately heavy operation — it loads most of the skill set
in sequence. That's the right cost for an actual full audit, but this
workflow should only run when explicitly invoked, never as a reflexive
"let me also check everything" after a routine change. For narrower
iteration, name the one relevant skill directly instead. Check the
session's budget mode (`quota-efficient-execution`) before starting —
this workflow is a Thorough-tier operation by nature.

## Sweep order

1. **Vertical Peer Benchmarks & Footprint Elimination** — explicitly load
   `domain-system-benchmarks` (enforce all comparable production-system
   invariants across all 14 verticals: SaaS, Fintech, E-Commerce, Dev Platforms,
   AI/RAG, Real-Time, Media, Booking, Health/EdTech, Auth, Video Rendering /
   `motion-doctrine`, Generative AI Studios, Voice/Avatar Agents, Quant/Broker
   Trading) and `footprint-elimination` (`/fingerprint`
   sweep: code, mobile, backend, design, copy, assets/metadata, git history, docs).
   Report every finding with file:line and severity.

2. **Security, Platform Crypto & Universal RLS** — explicitly load `security-hardening`,
   `modern-web-platform`, `security.md`, and `database.md`: run `/security-review`
   across every endpoint, form, webhook (`HMAC-SHA256` raw-body + replay
   nonce/timestamp), SSRF egress guard (RFC 1918 + `169.254.169.254`),
   JWKS/refresh-token reuse revocation, `/idor-check` on every ID lookup,
   HTML sanitization (`Sanitizer.setHTML()` / `DOMPurify` parity flags
   `ALLOW_ARIA_ATTR: false`, `ALLOW_DATA_ATTR: false`, `KEEP_CONTENT: false`),
   `Clear-Site-Data` on logout, `Partitioned` CHIPS cookies, zero-request
   Façade embeds, FedCM preference, fresh 96-bit AES-GCM IV + `additionalData`,
   and no canvas/WebGL fingerprinting. Verify **Row-Level Security (`ENABLE ROW
   LEVEL SECURITY`) is enabled on EVERY table** so users can only read and
   edit their own data.

3. **Defensive coding** — explicitly load `defensive-coding` and check
   every mutating endpoint (payments, bookings, orders, form submits) for
   missing idempotency, race-condition exposure, locking/fencing tokens,
   and untested chaos scenarios.

4. **Production engineering, Scaling & Zero-Cost CPU** — explicitly load
   `production-engineering`, `resilience-and-fault-tolerance`,
   `distributed-database-scaling`, `network-transport-and-edge`, and
   `zero-cost-cpu-optimization.md`: review schema, indexes (`EXPLAIN`),
   N+1 elimination, connection pooling, caching/invalidation, Edge ISR/CDN
   headers, circuit breakers, timeouts, exponential backoff + jitter,
   rate limiting, DLQs, webhooks, and transport choices.

5. **Backend/admin/database** — explicitly load `backend-admin-database`
   and check for schema-to-API-to-frontend mismatches: fields the DB has
   that the API doesn't expose, fields the frontend expects that the API
   doesn't send, admin endpoints duplicating public logic instead of
   sharing it.

6. **UI/UX Craft, Modern Web Platform, Humanizer & Web Interface Guidelines** —
   explicitly load `ui-ux-design`, `impeccable-craft`, `modern-web-platform`,
   `humanizer`, `taste-skill`, `ui-ux-design.md`, and `web-design-guidelines`
   (`references/command.md`): run `/design-fingerprint` and the 7-phase
   `/design-review` across every distinct screen (5 viewports + 50% ultra-wide
   zoom, Visitor Mode & `business-kind` discipline, hard craft-floor bans,
   React `INV2`/`INV3a` zero-effect check, `isImeKeyEvent`, `DEC-2` instant
   focus paint, `:user-invalid`/`aria-invalid` bridge, `150-300ms`/`300-500ms`
   loading bounds, `26` `humanizer` AI prose tells, APCA contrast, targets
   `>=24px`/mobile `>=44px`, `>=16px` mobile inputs, compositor-only animations,
   `min-w-0` truncation, list virtualization `>50`, Dark Mode, hydration safety,
   all 5 UI states). Verify live runtime with `npx chrome-devtools-mcp@latest`
   (`--isolated` via `browser-testing-with-devtools`) and `impeccable-craft`
   23 product foundations (404, icons, OG tags, `<1,000` line files, DMARC/SPF,
   `security.txt`, reversible migrations).

7. **Accessibility** — explicitly load `accessibility-chaos-testing` and
   run `/a11y-audit` (static WCAG 2.2 / WAI-ARIA APG sweep) on every screen.
   If time/scope allows, run the full `/a11y-chaos` walkthrough on the 2–3
   most critical user flows.

8. **i18n/l10n** (skip if the project is genuinely single-language with
   no planned expansion) — explicitly load `i18n-l10n-footprints` and run
   `/i18n-audit` for hardcoded strings, concatenated sentences, and
   locale-unaware formatting (`Intl.DateTimeFormat`, `Intl.NumberFormat`).

9. **Offline/sync** (skip if the project has no offline-capable feature)
   — explicitly load `offline-sync-conflict-resolution` and run
   `/sync-audit` on any Service Worker/IndexedDB/local-first code.

10. **Cost/billing & Subscription Transparency** — explicitly load
    `cost-billing-footprints` and `paywalls`: run `/cost-audit` against
    every metered dependency (LLM APIs, storage, email/SMS, payment) and
    autoscaling/cron config. If paid subscriptions exist, verify price,
    renewal date, and how to cancel appear next to Subscribe buttons and
    **one-tap Cancel** works in Settings.

11. **Legal, Privacy & Consent Compliance (NEVER SKIP on user-facing apps)** —
    explicitly load `legal-compliance-copy` and run `/compliance-mismatch-check`:
    - Verify live `/privacy` and `/terms` pages exist, are linked on **Sign-Up
      AND Settings**, and list every actual third-party service/SDK.
    - Verify **zero analytics, pixels, or session replay** load or fire in
      DevTools Network/Storage before tapping **Accept**, and that **Reject**
      has equal one-tap prominence.
    - Flag missing legal pages, tracking before consent, or template-code
      mismatches as Blockers.

12. **Admin/multi-role** (skip if single-role) — explicitly load
    `admin-multi-role` and run `/role-audit` for every role, confirming
    each role cannot access another role's restricted data.

13. **Cloud-Native Delivery, DevOps & SRE Readiness** — explicitly load
    `cloud-native-iac-and-delivery`, `sre-incidents-and-postmortems`, and
    `cloud-and-devops.md`: verify multi-stage non-root Docker, K8s
    `startup`/`readiness`/`liveness` probes + `preStop` drain, Terraform/Helm
    `--atomic` + `values.schema.json`, CI lockfile/SBOM/secret scans,
    SLIs/SLOs/burn-rate alerts, and tested PITR backups against `RPO`/`RTO`.

14. **Production readiness & Launch QA** — explicitly load
    `production-readiness-gate` and run `/launch-qa` (all 23 checks) plus
    the full scorecard (Security/Performance/Scalability/Reliability/
    Maintainability/Testing/Observability/Cost/Accessibility/SEO, each /10
    with justification).

15. **Process integrity** — explicitly load `software-engineering-os` and
    run `/self-review` against the whole project: were requirements
    actually understood at the time, or retrofitted after the fact? Is
    anything reported as "done" that was never actually verified? Flag
    any place a prior claim of completion wasn't backed by real
    evidence (`[VERIFIED]` vs `[ASSUMED]`).

## Report format

One consolidated report at the end, grouped by section 1–15:

```
[SEVERITY] file:line — what was found — recommended fix
```

Then a per-section summary line: "Section N: X findings, 0 fixed
(audit-only), X flagged for human review." Keep it scannable — findings
only, no restating this checklist back.

## Flag, don't auto-fix (confirm before touching)

- Rewriting git history.
- Any copy change with legal/compliance meaning.
- Any secret found in git history — flag for rotation, don't rotate.
- Large structural redesigns implied by the design sweep.
- Any change to a conflict-resolution strategy already live in
  production data.

## After the report

Ask which findings to act on. Only then load the relevant skill's
remediation command (`/de-ai`, `/harden`, `/design-build`, etc.) and
re-run that section's audit to confirm zero remaining findings before
moving to the next.
