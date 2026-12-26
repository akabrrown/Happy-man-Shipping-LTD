---
name: domain-system-benchmarks
description: Reference architecture, data-integrity, scale, security, UX, and visual design benchmarks mapped to well-recognized real-world production systems across 14 software verticals and 134 brand DESIGN.md specifications. Use when designing, building (`/create-system`, `/system-design`), or auditing (`/audit-system`, `/full-audit`) any system so it matches or beats best-in-class peers of the same kind.
---

# Domain System Benchmarks — Production Reference Library

Do not design or audit complex systems against generic checklists alone. Classify every system into its primary **benchmark vertical(s)** below, load its comparable **real-world peer benchmarks**, enforce the **non-negotiable vertical invariants**, and pair visual design tokens with the matched brand references in [brand-design-index.md](./references/brand-design-index.md).

---

## 1. B2B Multi-Tenant SaaS & Productivity Workspaces
**Benchmark Systems:** Linear, Notion, Slack, Figma, Atlassian Jira, Asana, Monday, Airtable, Superhuman, Todoist, Loom
- **Visual Design Benchmarks (`design-md`):** `linear.app`, `notion`, `slack`, `figma`, `airtable`, `monday`, `superhuman`, `todoist`, `raycast`, `basecamp`, `loom`, `intercom`, `miro`, `sketch`
- **Data & Isolation Invariants:**
  - Every business table carries `tenant_id` / `org_id` + Universal PostgreSQL **RLS** enforcing workspace membership on every `SELECT`/`INSERT`/`UPDATE`/`DELETE`.
  - Soft-delete (`deleted_at`) + immutable workspace audit log (`actor_id`, `action`, `target_type`, `target_id`, `ip`, `created_at`) for all member/permission/billing changes.
  - Compound indexes keyed `(tenant_id, updated_at DESC)` or `(tenant_id, status, id)`; cursor keyset pagination (never unindexed `OFFSET` on large tables).
- **Auth & Enterprise Readiness:**
  - Strict role matrix (Owner, Admin, Member, Guest) checked server-side against the record's owning `tenant_id` (IDOR-proof).
  - SSO (OIDC/SAML) domain verification, SCIM/seat provisioning hooks, and exported data portability (JSON/CSV async job).
- **UX & Latency Benchmarks (Linear / Superhuman Bar):**
  - Keyboard-first `Cmd+K` command palette, optimistic mutations with instant rollback on server rejection, stale-while-revalidate local cache, zero full-page spinner flashes on route transitions.

---

## 2. Fintech, Payments, Ledgers & Wallets
**Benchmark Systems:** Stripe, Mercury, Wise, Adyen, Revolut, Ramp, PayPal, Coinbase, Plaid, Kraken
- **Visual Design Benchmarks (`design-md`):** `stripe`, `mercury`, `wise`, `ramp`, `revolut`, `paypal`, `chase`, `coinbase`, `binance`, `kraken`, `mastercard`, `squareup`, `nerdwallet`
- **Data & Financial Invariants (Zero Tolerance):**
  - **Double-Entry Immutable Ledger:** Never mutate an `account.balance` row with `UPDATE balance = balance - X` alone. Every movement writes paired immutable debit/credit ledger entries (`sum(debits) === sum(credits)`); balances derive cleanly or cache with verified entry sequences.
  - **Exact Minor-Unit Arithmetic:** Store amounts as `BIGINT` minor units (cents/satoshis) or arbitrary-precision `NUMERIC` paired with ISO-4217 currency code; **never IEEE-754 `float`**.
  - **Locking & Idempotency:** Enforce `Idempotency-Key` (24h+ TTL + payload hash check) on every transfer/charge/payout; serialize concurrent balance deductions with `SERIALIZABLE` transactions or `SELECT ... FOR UPDATE` in deterministic account-ID order to eliminate deadlocks and double-spends.
- **Integrations & Security:**
  - Raw-byte `HMAC-SHA256` (`crypto.timingSafeEqual`) webhook verification + replay timestamp + event-ID deduplication + scheduled daily reconciliation job against payment-processor settlement reports.
  - Step-up MFA / biometric re-auth for withdrawals, beneficiary changes, and API key creation; PCI scope isolated via hosted elements/tokens.
- **UX & Trust Benchmarks:**
  - Tabular monospace numbers (`tabular-nums`), explicit fee + FX rate + arrival ETA + reference receipt ID on every transfer, instant cancellation/dispute visibility.

---

## 3. E-Commerce, Checkouts & Two-Sided Marketplaces
**Benchmark Systems:** Shopify, Amazon, Airbnb, Uber, DoorDash, Etsy, Square
- **Visual Design Benchmarks (`design-md`):** `shopify`, `airbnb`, `uber`, `nike`, `starbucks`, `mydealz`, `ysl`, `apple`
- **Data & Checkout Invariants:**
  - **Oversell Prevention:** Reserve inventory via conditional atomic update (`UPDATE inventory SET available = available - qty WHERE sku_id = $1 AND available >= $2`) or TTL checkout holds released by expiration worker.
  - **Immutable Order Snapshots:** Freeze line-item prices, discounts, tax rates, shipping tier, and seller fee rules onto the `order_items` row at checkout — never dynamically recalculate historical receipts from live catalog prices.
  - **Marketplace Split Payouts:** Separate `buyer_charge`, `platform_fee`, `escrow_hold`, and `seller_transfer` states with explicit refund/chargeback reversals.
- **Discovery, Speed & Edge Benchmarks (Shopify / Amazon Bar):**
  - Faceted + full-text/hybrid search (`pg_trgm` / Typesense / Algolia) under `150ms` p95; Edge ISR + tag revalidation (`revalidateTag`) on product pages (`LCP < 2.0s`); cart/checkout resilient to back/forward and duplicate clicks.

---

## 4. Developer Platforms, APIs, Gateways & Observability Dashboards
**Benchmark Systems:** Vercel, Supabase, Cloudflare, Datadog, Grafana, Retool, GitHub, GitLab, Sentry, PostHog
- **Visual Design Benchmarks (`design-md`):** `vercel`, `supabase`, `github`, `gitlab`, `bitbucket`, `retool`, `sentry`, `posthog`, `mixpanel`, `clickhouse`, `databricks`, `planetscale`, `prisma`, `mongodb`, `hashicorp`, `netlify`, `circleci`, `docker`, `resend`
- **API & Auth Benchmarks:**
  - Prefixed high-entropy API keys (`gm_live_...`), stored strictly as cryptographic hashes (`SHA-256`/`HMAC`), shown once at creation, scoped by granular permissions, with overlapping expiry rotation windows.
  - Per-tenant + per-route token-bucket/sliding-window rate limiting returning `429`, `Retry-After`, and `X-RateLimit-*` headers.
  - OpenAPI 3.1 / TypeScript schema parity, cursor pagination, RFC 9457 Problem Details error payloads with `request_id`.
- **Telemetry, Webhooks & Dashboard Scale:**
  - Outbound webhook dispatcher with signed headers, bounded timeouts, exponential backoff + jitter, DLQ + manual retry/redelivery UI + endpoint auto-disable after sustained failures.
  - Time-series rollups / downsampling (`1m`, `5m`, `1h`) + virtualized log tables (`>50` rows) so dashboards never crash browser memory on 100k events.

---

## 5. AI-Native Apps, Copilots, RAG & Agents
**Benchmark Systems:** OpenAI ChatGPT, Anthropic Claude, Perplexity, Cursor, v0, Midjourney, Runway, ElevenLabs
- **Visual Design Benchmarks (`design-md`):** `openai`, `anthropic`, `claude`, `perplexity`, `cursor`, `v0`, `gemini`, `midjourney`, `runwayml`, `elevenlabs`, `deepseek`, `mistral.ai`, `cohere`, `character`, `suno`, `together.ai`, `x.ai`, `huggingface`, `langchain`, `replicate`, `ollama`
- **AI Reliability, Security & Cost Benchmarks:**
  - **ACL-Before-Retrieval RAG:** Filter vector/BM25 document chunks by caller `tenant_id` and ACL inside the DB query (`WHERE tenant_id = $1`) **before** ranking or stuffing context — zero cross-tenant prompt leakage.
  - **Stream + Abort Hygiene:** Stream responses via SSE with `AbortController` cleanup so client disconnects terminate server-side upstream generation and stop token burn.
  - **Budget & Abuse Guardrails:** Per-user/workspace daily token & dollar caps checked atomically before upstream calls, circuit breaker fallback across model providers, structured JSON schema validation on tool calls, and untrusted-input delimiter isolation against indirect prompt injection.
- **UX Benchmarks:**
  - Inline source citations linked to verified retrieved chunks, visible tool/thinking steps without blocking cancellation, immutable prompt/eval traceability, and graceful rate-limit/quota messaging.

---

## 6. Real-Time Collaboration, Messaging, Video & Live Presence
**Benchmark Systems:** Discord, Figma Multiplayer, Google Docs, Zoom / LiveKit, WhatsApp
- **Visual Design Benchmarks (`design-md`):** `figma`, `slack`, `loom`, `arc`, `threads`, `meta`
- **Real-Time Architecture Benchmarks:**
  - Partition WebSocket/Pub-Sub rooms by `channel_id` / `doc_id` with Redis/NATS backplane; cap fan-out batch sizes and debounce cursor/typing presence broadcasts (`>=100–250ms`).
  - Handle concurrent state merges cleanly via server-assigned monotonic sequence IDs, CRDTs (`Yjs`/Automerge), or explicit optimistic `version` checks — never blind last-write overwrite on shared documents.
  - Client reconnect with exponential backoff + jitter + missed-message catchup via `since_seq` cursor + single shared connection (`useSyncExternalStore` / SharedWorker) across mounted UI widgets.
  - Strict window virtualization (`>50` items) for timelines and chat histories.

---

## 7. Social Feeds, Content Publishing & Media Streaming
**Benchmark Systems:** Substack, Ghost, YouTube, Netflix, Spotify, Threads, Reddit, Pinterest
- **Visual Design Benchmarks (`design-md`):** `ghost`, `spotify`, `pinterest`, `threads`, `theverge`, `wired`, `aljazeera`, `dribbble`
- **Scale & Media Benchmarks:**
  - Hybrid push/pull feed architecture: push writes to followers for normal authors, pull on read for high-follower creators so one viral post never triggers a fan-out storm.
  - Separate object storage upload (presigned URLs + MIME/magic-byte verification + EXIF stripping) from transcode/HLS/DASH worker queues; serve media via signed short-lived CDN URLs and HTTP range requests.
  - Surrogate-key CDN invalidation on post edits, buffered batch increments for high-frequency counters (`views`, `likes`), and report/moderation queues + abuse rate limits.

---

## 8. Booking, Scheduling, Logistics & POS / IoT Pipelines
**Benchmark Systems:** Cal.com, Calendly, OpenTable, Toast POS, Samsara
- **Visual Design Benchmarks (`design-md`):** `cal`, `uber`, `tesla`, `spacex`, `dji`
- **Time & Concurrency Benchmarks:**
  - Store all timestamps in **UTC** + explicit **IANA timezone** (`America/New_York`, never numeric offsets alone); format with `Intl.DateTimeFormat` / `Temporal` respecting DST shifts.
  - Prevent double-bookings at the **database layer** using range exclusion constraints (PostgreSQL `tstzrange` + `EXCLUDE USING gist (resource_id WITH =, period WITH &&)`) — application `SELECT`-then-`INSERT` checks are insufficient under race conditions.
  - Offline/flaky-network resilience for POS/field apps via idempotent local mutation outbox + deterministic server conflict resolution.

---

## 9. HealthTech, EdTech & Regulated Compliance Systems
**Benchmark Systems:** Duolingo, Coursera, Canvas LMS, Clinical/HIPAA Patient Portals
- **Visual Design Benchmarks (`design-md`):** `anthropic`, `oura`, `notion`, `apple`, `chase`
- **Compliance & Audit Benchmarks:**
  - Envelope / KMS encryption for sensitive PII/PHI columns, tamper-evident **read-access audit logs** (`who` viewed `whose` record and `when`, not just writes), automatic idle-session lockout, strict signed download expiry (no cached sensitive attachments on shared proxies: `Cache-Control: no-store`).
  - Guardian/age consent gates (COPPA/FERPA/GDPR), explicit consent ledger with versioned policy hashes, and WCAG 2.2 AA / APCA accessibility across assessments, captions, and timed flows.

---

## 10. Authentication, Identity & Trust Platforms
**Benchmark Systems:** Auth0, Clerk, Okta, 1Password
- **Visual Design Benchmarks (`design-md`):** `vercel`, `clerk`-grade (`linear.app`, `stripe`, `apple`)
- **Security Benchmarks:**
  - OAuth 2.1 + PKCE (`S256`) + strict `state` & exact redirect-URI allowlist matching (zero wildcard or open redirects).
  - WebAuthn/Passkeys + Argon2id password hashing + MFA recovery codes hashed at rest.
  - Short-lived asymmetric JWTs (15 min) + opaque rotating refresh tokens stored hashed with **token-family reuse detection** (revoke entire family immediately on replay) + `Clear-Site-Data` on sign-out.
  - Generic constant-time responses on login/reset endpoints so account enumeration is impossible.

---

## 11. Programmatic Video, Motion Systems & Deterministic Rendering
**Benchmark Systems:** HyperFrames (`hyperframes-main`), Remotion, Motion Canvas, After Effects Scripting
- **Visual & Motion Benchmarks (`design-md` + HyperFrames):** `linear.app`, `vercel`, `figma`, `stripe`, plus HyperFrames `motion-doctrine` / `cut-the-curve` / `seam-craft`
- **Deterministic Frame & Continuity Invariants:**
  - **Frame-Grid Exactness:** Author cut timestamps as `frame / fps` (rounded cleanly, e.g., `2.766666`, keeping NTSC fractional `30000/1001` exact) and register one paused root timeline on `window.__timelines` — zero `Date.now()`, unseeded `Math.random()`, or render-time network fetches.
  - **Vector Law & Seam Gate (`ledger.json`):** Maintain a single dominant motion current (`LEFT` by default), cut mid-motion with mirrored eases (`power4.in` + `power4.out`) matching X/Y/Z axis & `d(scale)/dt` velocity sign (never receding exit → grow-from-small entry), assign non-overlapping ping-pong `data-track-index` tracks across seams, and verify via `seam-gate.mjs verify`.
  - **Stage Ground & Sustained Performance:** Always paint `#root` with an opaque background (`var(--canvas-deep, var(--canvas, #000))`) so summed-opacity `< 1` transitions never flash white. Ban idle sine wobble loops; reserve `0.3–0.75s` stillness before major payoffs; place captions as an overlay on true `H/2` center (rail-first, scarce behind-subject embed).
  - **Verification:** Run `hyperframes lint`, `hyperframes check` (headless Chrome runtime/WCAG gate), and clock-ahead CI (`test-clock-ahead.mjs`) for date-free determinism.

---

## 12. Generative AI Studios, Multi-Provider Proxies & Desktop Local Inference
**Benchmark Systems:** Open Generative AI (`Open-Generative-AI-main`), ComfyUI Web, Runway Web Studio, Luma Dream Machine, Krea
- **Visual Design Benchmarks (`design-md`):** `runwayml`, `midjourney`, `elevenlabs`, `suno`, `openai`, `v0`, `replicate`, `huggingface`
- **Architecture & Isolation Invariants:**
  - **Provider-Normalized Async Pipeline:** Separate submit (`POST`) returning `request_id` from normalized status polling/webhooks (`outputs[0]` → unified `url` field), and drive dynamic model parameter controls strictly from explicit per-model schema enums (`models.js` / catalog).
  - **Proxy & Header Hardening:** Route third-party AI APIs through server-side rewrites/proxies with explicit `Content-Security-Policy` subdomain allowlists (`connect-src`), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, and `Referrer-Policy`. Never log BYOK API keys in console or telemetry.
  - **Desktop Electron + Local GPU Fallback:** Lock Chromium windows with `webSecurity: true`, `contextIsolation: true`, `nodeIntegration: false`, and deny `setWindowOpenHandler` popups (`shell.openExternal` only for vetted URLs). Resolve local inference binaries (`sd-cli` / `Wan2GP`) lazily inside `app.whenReady()` so missing GPUs/weights degrade cleanly with clear dialog feedback rather than crashing boot.

---

## 13. Real-Time Voice AI, Multimodal Agents & Avatar Streaming
**Benchmark Systems:** Open-LLM-VTuber (`Open-LLM-VTuber-main`), OpenAI Realtime Voice, Hume EVI, LiveKit Voice Agents
- **Visual Design Benchmarks (`design-md`):** `character`, `elevenlabs`, `claude`, `discord`-grade voice rooms (`slack`, `loom`)
- **Latency & Streaming Invariants (`< 500ms` Budget):**
  - **Voice Pipeline Budget:** Target `< 500ms` end-to-end turn latency (`Silero VAD → streaming ASR → sentence-chunked LLM → streaming TTS → Live2D/avatar lip-sync frames`). Never block the async FastAPI/WebSocket event loop with synchronous inference or disk I/O.
  - **Interruption & Connection Hygiene:** Support real-time barge-in / voice interruption cancellation without audio echo feedback loops; isolate per-connection engine state (`ServiceContext` DI) and guarantee teardown (`_cleanup_failed_connection`) on every WebSocket drop or failure.
  - **Offline-First & Config Parity:** Keep core ASR/LLM/TTS functional offline via local engines (`Sherpa-ONNX`, `Faster-Whisper`, `Ollama`, `MeloTTS`/`Piper`), treat cloud GPU/APIs as optional fallback adapters, validate multi-locale YAML configs through strict Pydantic models, and update all localized config templates together.

---

## 14. Quant Research, Algorithmic Trading & Broker Execution Platforms
**Benchmark Systems:** Vibe-Trading (`Vibe-Trading-main`), QuantConnect, Interactive Brokers TWS/Gateway, Alpaca, Binance Execution
- **Visual Design Benchmarks (`design-md`):** `binance`, `coinbase`, `kraken`, `stripe`, `mercury`, `clickhouse`, `palantir`
- **Safety, Execution & Research Integrity Invariants (Fail-Closed):**
  - **Read-Only Default & Paper/Live Structural Isolation:** Default all broker profiles to read-only (`*.readonly`). Separate Paper sandbox host/port structurally from Live execution — paper capabilities never imply live write authority.
  - **Mandatory Order Gate, Mandate & Kill-Switch:** Every order placement must pass deterministic pre-trade mandate limits, symbol/size risk checks, and a fail-closed global kill-switch tested by automated safety suites (`test_sdk_order_gate`, `test_mandate_enforcement`, `test_killswitch_blocks_orders`, `test_readonly_default`).
  - **Keyring Secrets & Non-Loopback Auth:** Store broker credentials strictly in the OS keyring/vault referenced by opaque `connection_id` — never paste keys into chat prompts, shell args, or MCP payloads. Enforce `API_AUTH_KEY` on any API/Web server bound beyond loopback.
  - **Untrusted Strategy Subprocess Sandbox & MCP Trust:** Strip LLM keys, API bearer tokens, shell-tool opt-ins, and live broker secrets from generated backtest subprocess environments by default. Reject caller-injected external MCP commands/URLs/envs without explicit operator opt-in.
  - **Zero-Lookahead & Exchange Microstructure Fidelity:** Enforce automated `lookahead` and `alpha_purity` tests, model exact exchange rules (T+1/T+2 settlement bars, board lots, tick grids, daily price-limit circuit bands, short-sale bans, local fee/tax stacks, DST timezone preservation), and log immutable audit ledgers for every trade action and reconciliation.

---

## Mandatory Usage Protocol

### When Building (`/create-system` or `/system-design`)
1. Identify the system's **1–2 primary verticals** from Sections 1–14 above.
2. Name the **exact benchmark peers** in the TDD and copy every **Data, Concurrency, Security, and UX Invariant** listed for that vertical into acceptance criteria + failing TDD tests.
3. Open [brand-design-index.md](./references/brand-design-index.md), select **2–3 peer brand `DESIGN.md` references** in `awesome-design-md-main/design-md/<brand>/DESIGN.md` (when present locally), and use them to anchor palette restraint, typography hierarchy, and density inside your project's 9-section `DESIGN.md`.

### When Auditing (`/audit-system` or `/full-audit`)
1. Classify the target app into its vertical(s) from Sections 1–14.
2. Flag every missing vertical invariant (e.g., mutable balance update instead of double-entry ledger in Fintech; missing GiST range exclusion in Booking; missing tenant filter before vector ranking in RAG; dynamic product prices on historical orders in E-Commerce; un-gated broker write or leaked secrets in Trading subprocesses; opaque `#root` omitted or idle wobble in Video rendering) as a **Blocker** or **High** finding in the scorecard.
