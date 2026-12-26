---
trigger: always_on
---
# ZERO-COST CPU & RESOURCE OPTIMIZATION DIRECTIVE

> **Universal Standard for Every Project:** Prevent server CPU exhaustion, excessive Vercel/cloud billing, and database connection exhaustion without paying for upgraded tiers.

## 1. Cache Frequently Requested API Responses
- Every public GET endpoint MUST define explicit HTTP caching headers (`Cache-Control: public, s-maxage=60-300, stale-while-revalidate=600-1800`).
- Never use `export const dynamic = "force-dynamic"` on read-only endpoints unless user-specific cookies or headers dictate the response.
- Use tag-based or path-based revalidation (`revalidatePath`, `revalidateTag`) to bust caches immediately upon mutations, keeping data fresh while serving 99% of requests from Edge CDN.

## 2. Avoid Unnecessary Database Queries
- In Next.js middleware, NEVER run database lookups or remote auth calls (`supabase.auth.getUser()`, session verification) on public pages. Check if auth cookies (`sb-*`, session tokens) actually exist before calling remote auth endpoints.
- If an unauthenticated user visits a protected route (`/dashboard`, `/profile`), redirect immediately based on missing auth cookies without making a remote network call.
- Batch queries using `Promise.all` or joined selects. Select only required columns — never `SELECT *` in high-traffic read paths.

## 3. Remove Infinite Loops & Repeated Background Tasks
- Every `setInterval`, `setTimeout`, and event listener must have a strict cleanup return function in React `useEffect`.
- Deduplicate WebSocket and realtime subscriptions: use shared singleton external stores (`useSyncExternalStore`) so multiple components mounted on the same page don't open duplicate sockets or repeat fetches.
- Never set state unconditionally inside `useEffect` that depends on that state.

## 4. Reduce Unnecessary Frontend API Calls
- Deduplicate requests across co-located components.
- Configure client query clients with reasonable `staleTime` (2–5 minutes) and disable `refetchOnWindowFocus` on static data.
- Favor server components that pass initial data directly into client wrappers over client-side `useEffect` waterfalls.

## 5. Compress & Offload Image Transformations (Zero Vercel Quota Usage)
- Never burn Vercel Hobby's 5,000 free Image Optimization Transformations proxying images that are already hosted on an optimizing CDN (Cloudinary, Imgix, Unsplash).
- Always configure a custom `loaderFile` in `next.config.ts` (`images: { loader: "custom", loaderFile: "./lib/image-loader.ts" }`) that rewrites:
  - Cloudinary URLs to native edge transforms (`f_auto,q_auto,w_${width},c_limit/`).
  - Unsplash URLs to native Imgix params (`w=${width}&q=${quality}&auto=format&fit=max`).
  - Local static assets (`/...`) directly from Edge CDN with 0 server transformations.
- Also configure `compress: true`, `poweredByHeader: false`, and minimal `deviceSizes` / `imageSizes`.

## 6. Block Bots & Scrapers on API Routes
- Protect public `/api/*` endpoints with bot detection (Arcjet `detectBot` / Cloudflare WAF / rate limiting) ONLY on mutating/expensive routes (`POST`/`PUT`/`DELETE`/search) — never run remote Arcjet RPCs inside middleware on every cached GET or public page!
- In `robots.ts`, explicitly disallow crawling on `/api/`, `/dashboard/`, `/auth/`, `/search`, and query-string URLs (`/*?*`). Block aggressive AI scrapers (GPTBot, Bytespider, CCBot, PerplexityBot, Amazonbot, meta-externalagent).

## 7. Make Static Pages Static (Long-TTL ISR + On-Demand Purge)
- Public marketing, news, articles, and documentation pages must NOT re-render from scratch on every visitor request (`ƒ Dynamic`) or every 60 seconds (which causes ISR Write explosions).
- NEVER call `cookies()`, `headers()`, or read `searchParams` inside an ISR Server Component page — Next.js silently cancels `revalidate` and forces `ƒ Dynamic` SSR on every visit. Use `getPublicClient()` (no cookies) and move pagination/filtering beyond Page 1 to client fetches against Edge-cached GET APIs.
- Enforce long-TTL ISR (`revalidate = 1800` to `3600` for feeds/articles/categories, `3600` to `86400` for informational pages) paired with on-demand `revalidatePath()` on admin/editor publish, edit, and delete actions.

## 8. Protect Expensive API Endpoints From Excessive Requests (Pillar A)
- Implement tiered in-memory rate limiting (`rate-limiter-flexible`) to guard compute-heavy routes:
  - Search routes: 30 req/min per IP (prevents multi-table wildcard ILIKE CPU spikes).
  - File uploads: 10 req/min per IP (prevents memory, buffer, and storage flooding).
  - Mutations (comments, newsletters, contact forms, submissions): 15 req/min per IP.
  - General API endpoints: 120 req/min per IP.
- Return standard RFC 429 status with `Retry-After`, `X-RateLimit-Limit`, `X-RateLimit-Remaining`, and `X-RateLimit-Reset` headers.

## 9. Request Deduplication (Pillar B)
- **Server Component Rendering:** Wrap database and API fetch functions in React's `cache()` so `generateMetadata()` and page components render with a single shared promise instead of executing duplicate queries.
- **Concurrent In-Flight Lock:** Use in-memory in-flight lock registries (`withInFlightLock`) with unique idempotency keys (`route:userId:payloadHash`) to prevent race conditions and duplicate executions when users double-click forms or trigger rapid concurrent requests.
- **Client-Side Deduplication:** Intercept simultaneous client GET requests (`dedupedClientFetch`) so identical API requests sent by different components in the same tick share one network call.

## 10. Database Connection Management (Pillar C)
- Re-use Supabase and database client instances as singletons rather than instantiating `createClient()` inside route handlers or per-request scopes.
- Rely on Node.js/Vercel native HTTP/2 socket pooling for PostgREST; never inject forbidden HTTP/2 hop-by-hop headers like `Connection: keep-alive` into `fetch()`.

## 11. Logging and Monitoring / APM Telemetry (Pillar D)
- Track critical server health and performance metrics without external paid APM services:
  - **Most Frequently Called Routes:** Identify hot routes to apply targeted caching.
  - **Slowest Endpoints:** Track average, p95, and maximum duration to diagnose bottlenecks.
  - **Requests Per Minute (RPM):** Maintain a rolling 60-second window to detect traffic surges.
  - **Database Query Duration:** Isolate DB latency from CPU execution time and inject standard `Server-Timing` headers (`app;dur=X, db;dur=Y, cpu;dur=Z`).
  - **CPU & Memory Consumption:** Sample `process.cpuUsage()` and `process.memoryUsage()` per function.
- Expose an authenticated admin telemetry endpoint (`/api/admin/telemetry`) to monitor live stats.

## 12. Control Expensive Next.js Routes & Slim Middleware (Pillar E)
- **Narrow Middleware `config.matcher`:** NEVER match `/(.*)`! Move static Security Headers (`CSP`, `HSTS`, `X-Frame-Options`, `X-Content-Type-Options`) and query redirects into `next.config.ts` `headers()`/`redirects()` (0 Lambda CPU). Restrict `middleware.ts` strictly to authenticated routes (`/dashboard/:path*`, `/profile/:path*`, `/auth/:path*`) and mutating/admin APIs so public pages hit Edge CDN with 0 middleware invocations.
- **Static Param Generation:** Add `generateStaticParams()` to dynamic routes (`articles/[slug]`, `categories/[category]`, `services/[slug]`) so Next.js pre-renders them at build time.
- **Parallelize Data Fetching & Deduplicate Client Telemetry:** Execute independent server queries via `Promise.all()`, share duplicate global queries (`AdZone`) via `React.cache()`, session-cache daily widgets (`holidays/today`) in `sessionStorage`, and combine client page-view beacons into a single debounced POST.

## 13. Local-First IndexedDB Architecture & 0ms Navigation (Dexie Pattern)
- Every non-trivial data entity (decks, flashcards, courses, notes, dashboard states) MUST implement a 4-tier retrieval cascade:
  1. **RAM Map Cache (0.01ms):** In-memory synchronous lookup for active session interactions.
  2. **LocalStorage Fallback (0.2ms):** Lightweight synchronous fallback for scalar records.
  3. **IndexedDB Persistent Read (< 2ms):** Asynchronous local database read via Dexie.js so returning users see instant 0ms content without a blank spinner.
  4. **Background Revalidation (SWR):** Non-blocking server fetch to update local storage and re-render only if data has changed.
- **Optimistic UI Mutations:** Write immediately to RAM and IndexedDB, advance UI in 0ms, and flush mutations to the backend asynchronously.
- **Offline Sync Queue:** Failed mutations enqueue into `sync_queue` and auto-flush via `window.addEventListener('online')`.

## 14. Predictive Asset Pre-loading (Lookahead Buffer)
- When a user navigates sequential content (slides, documents, video chapters, flashcards), silently pre-fetch and pre-decode adjacent assets:
  - Lookahead: Pre-fetch assets $N+1$, $N+2$, and $N-1$ into browser RAM using hidden `new Image()` instances with `decoding = 'async'` or background fetch calls.
  - When the user advances, the target asset renders in **0ms from memory** with zero network delay or layout flicker.

## 15. Unblocked AI Streaming & Zero-Delay SSE Pipelines
- **Immediate Header Dispatch:** Send Server-Sent Events headers (`Content-Type: text/event-stream`, `Connection: keep-alive`, `flushHeaders()`) in 0–20ms before initiating LLM calls.
- **Decouple Heavy Assets from Text Streams:** Never run blocking network downloads (e.g. downloading multi-megabyte images over HTTP) before starting text streams if prompt text or summaries are already available. Fetch media asynchronously only when vision inference is strictly required.
- **0ms Local AI Cache:** Store generated explanations, summaries, and tutor answers in local storage keyed by entity ID. Returning users receive instant 0ms responses without re-calling the model or deducting API credits. Provide a dedicated "Regenerate" trigger for fresh queries.

## 16. 3-State Hystrix Circuit Breakers with Canary Probing
- When wrapping remote caches (Upstash Redis) or external third-party APIs:
  - **CLOSED:** Normal traffic routes to remote service.
  - **OPEN:** On failure, immediately route 100% of traffic to local in-memory fallback (`NodeCache`) for a defined cooldown window (e.g., 60s).
  - **HALF_OPEN:** After cooldown, sample traffic using canary probe requests. Require $K$ consecutive successes (e.g., 3/3) before fully closing the circuit, preventing shockwaves during network flickers.

## 17. Interactive Form Loading State with `useFormStatus`
- Every server-action or mutation submit button MUST capture the submitting state via React's `useFormStatus`:
  - Automatically disable the button on submit to eliminate accidental double-submissions.
  - Swap icons for an animated spinner (`<Loader2 className="animate-spin" />`) and display actionable status text (e.g., "Signing in...").
  - Restore interactive state immediately upon action completion.

