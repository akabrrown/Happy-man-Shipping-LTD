---
name: backend-performance-audit
description: Find and fix backend latency and throughput problems - slow endpoints, N+1 queries, missing indexes, caching, connection pooling, queues, payload size, scaling. Use when the user reports slow APIs, timeouts, high DB load, scaling concerns, or asks to "make the backend faster" or review an endpoint's efficiency.
---
# Backend performance audit

## Procedure
1. **Profile before changing**: identify the slow path with traces/logs/profiler/`EXPLAIN ANALYZE`; get p50/p95/p99 and request rate.
2. **Classify the bottleneck**: DB, network/outbound calls, CPU/algorithm, memory/GC, serialization, locking/contention, cold starts.
3. **Apply the smallest fix**, re-measure, document.

## Zero-Cost CPU & Resource Optimization Checklist
- **1. Cache Frequently Requested API Responses:** Every public GET endpoint MUST define explicit HTTP caching headers (`Cache-Control: public, s-maxage=60-300, stale-while-revalidate=600-1800`). Ban `force-dynamic` on static read-only endpoints.
- **2. Avoid Unnecessary Database Queries:** In middleware, NEVER query database or call remote `auth.getUser()` on public pages. Fast-exit unauthenticated visitors from protected routes based on missing auth cookies (`sb-*`).
- **3. Protect Expensive API Endpoints (Pillar A):** In-memory tiered rate limiting (`rate-limiter-flexible`) on search (30/m), uploads (10/m), and mutations (15/m). Emit standard RFC 429 Retry-After headers.
- **4. Request Deduplication (Pillar B):** Wrap shared server queries in `React.cache()` (deduplicate `generateMetadata` & page fetches). Guard concurrent mutations with in-flight locks (`withInFlightLock`). Deduplicate client GET fetches.
- **5. Database Connection Management (Pillar C):** Reuse database client instances as singletons. Enable `Connection: keep-alive` socket pooling (`timeout=60, max=1000`) for PostgREST connections to eliminate repeated TCP/TLS handshakes.
- **6. Logging & Monitoring / APM (Pillar D):** Track top routes, slowest endpoints, 60s rolling RPM, DB latency vs total execution time via `Server-Timing` headers (`app;dur=X, db;dur=Y, cpu;dur=Z`), and process CPU/memory. Expose `/api/admin/telemetry`.
- **7. Control Expensive Dynamic Routes (Pillar E):** Add `generateStaticParams()` on predictable routes (categories, tags, directories). Parallelize server fetches with `Promise.all()`. Keep middleware zero-DB.
- **8. Block Bots & Scrapers on API Routes:** Disallow `/api/`, `/dashboard/`, `/auth/` in `robots.ts`. Block aggressive scrapers (GPTBot, Bytespider, CCBot) via edge bot detection (Arcjet/Cloudflare) with 403 Forbidden.
- **9. Make Static Pages Static (ISR Over SSR):** Enforce `export const revalidate = 60-120` (home, articles, categories) and `3600-86400` (about, handbook). Let CDN serve 99% of traffic in <20ms for $0.

## Checks by area
**Database**: N+1 (batch/join/dataloader); select only needed columns; right indexes (composite order, partial); no unbounded queries; pagination (keyset for deep pages); avoid needless joins or consider read-model denormalization for read-heavy paths; batch inserts/updates; slow-query log on; ORM-generated SQL inspected; pool sized to DB limits (PgBouncer/Supavisor in serverless).
**Caching**: layers - client/HTTP, CDN, app (Redis), DB; patterns - cache-aside default, write-through/behind when justified; every cache has TTL, key naming, and an invalidation owner; protect against stampede (locks/jitter/stale-while-revalidate).
**I/O & network**: timeouts on all calls; keep-alive; parallelize independent calls; compression; stream large bodies; payload size limits; avoid chatty service calls (aggregate).
**Async work**: heavy/slow tasks -> queue/background job, return 202; async logging; message broker between services; retries with backoff and dead-letter queue.
**Algorithms**: check complexity of hot loops (avoid O(n^2) on large n; use maps/sets, sorting+two pointers, binary search, heaps where apt); memoize pure expensive functions; avoid recomputation per request.
**Scaling**: stateless; horizontal scale + load balancer with health checks; read replicas; sharding only with evidence; place compute near users and DB; rate limiting/throttling to protect capacity.
**Verification**: load test with k6/Artillery at realistic concurrency; compare before/after; add a perf budget or alert; monitor via Prometheus/Grafana-style dashboards (RED/USE metrics).

## Output
Bottleneck, evidence, fix, measured effect, residual risks.
