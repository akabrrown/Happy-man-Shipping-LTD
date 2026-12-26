---
name: godmode-api-design-blueprints
description: Contract-first API design, OpenAPI 3.1 specification, REST, GraphQL, gRPC, rate-limiting, error payload standards, and webhooks.
---

# GODMODE API Design & Architecture Blueprints

## Overview
Enforces schema-first, contract-driven API engineering across REST, GraphQL, gRPC, and Webhooks, ensuring API contracts, client SDKs, and backend handlers never drift out of sync.

## API Standards Checklist

1. **Schema-First Design:** Define OpenAPI 3.1 or GraphQL schema before writing endpoint handlers.
2. **Consistent Response Payload Envelope:**
   ```json
   {
     "success": true,
     "data": { ... },
     "error": null,
     "meta": { "page": 1, "limit": 20, "total": 100 }
   }
   ```
3. **Structured Error Handling:** Standardize RFC 7807 Problem Details for HTTP errors (type, title, status, detail, instance).
4. **Idempotency & Rate Limiting (Pillar A):**
   - Tiered in-memory rate limiting (`rate-limiter-flexible`) on search (30/m), uploads (10/m), and mutations (15/m).
   - Emit RFC-compliant `Retry-After`, `X-RateLimit-Limit`, and `X-RateLimit-Reset` headers.
   - Enforce `Idempotency-Key` or concurrent in-flight locks (`withInFlightLock`) on POST/PUT requests (`409 Conflict`).
5. **Database Connection Pooling (Pillar C):** Re-use Supabase and database client instances as singletons. Enable `Connection: keep-alive` socket pooling (`timeout=60, max=1000`) for PostgREST to eliminate repeated TLS handshakes.
6. **APM Telemetry & Logging (Pillar D):** Measure database query duration and output standard `Server-Timing` headers (`app;dur=X, db;dur=Y, cpu;dur=Z`).
7. **Webhook Security:** Sign all webhook delivery payloads using HMAC SHA-256 with timestamp validation to prevent replay attacks.
