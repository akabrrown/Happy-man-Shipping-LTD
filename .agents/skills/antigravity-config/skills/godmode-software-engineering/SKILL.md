---
name: godmode-software-engineering
description: Unified software engineering lifecycle skill combining Red/Green TDD, YAGNI, DRY, incremental implementation, code simplification, security hardening, and production readiness gates.
---

# GODMODE Software Engineering

## Overview
Synthesizes the software engineering lifecycles from Addy Osmani's `agent-skills`, Jesse Vincent's `superpowers`, ByteDance's `deer-flow`, and `antigravity-config-v2` into an bulletproof engineering system.

## Lifecycle Execution Stages

### 1. DEFINE (Specification & Architecture)
- Tease out requirements before writing any code.
- Define exact inputs, outputs, error conditions, and API contracts.
- Document architectural trade-offs explicitly.

### 2. PLAN (Bite-Sized Task Breakdown)
- Break execution into small, independent sub-tasks. Each task must take under 10 minutes to execute.
- Order dependencies logically (database → services → controllers → UI/client).

### 3. BUILD (Strict Red/Green TDD + YAGNI + DRY + Zero CPU Waste + Local-First Speed)
- Write a failing unit or integration test first. Confirm failure in terminal output.
- Write minimal production code to pass the test.
- Refactor code for DRY (Don't Repeat Yourself) and YAGNI (You Aren't Gonna Need It).
- **Apply Zero-Cost CPU & High-Speed Discipline:**
  - In-memory tiered rate limiting on expensive endpoints (`searchLimiter`, `uploadLimiter`, `mutationLimiter`).
  - Request deduplication: `React.cache()` on server reads, `withInFlightLock` on mutations.
  - Database connection reuse: Singleton instances with persistent `Connection: keep-alive` socket pooling.
  - Zero un-cleared intervals/timers in `useEffect`. Realtime sockets deduplicated via singleton stores.
  - **Local-First Multi-Tier Reads:** Tier 1 RAM (0ms) $\rightarrow$ Tier 2 IndexedDB / Dexie (<5ms) $\rightarrow$ Tier 3 SWR background sync.
  - **Predictive Lookahead Preloading:** Preload next logical steps ($N+1, N+2$) during idle cycles.
  - **Zero-Delay AI Streaming:** Immediate SSE header flush (<100ms TTFB); decouple analytics from token stream.
  - **3-State Circuit Breakers:** Protect all remote services with Hystrix pattern (`CLOSED`, `OPEN`, `HALF_OPEN`).

### 4. VERIFY (Error Recovery & Edge Case Testing)
- Verify all 5 UI/data states: **Loading**, **Empty**, **Error**, **Success**, **Offline**.
- Ensure all form submit buttons use React 19 `useFormStatus()` with animated loading spinners to eliminate dead clicks.
- Validate client-side and server-side inputs. Ensure all DB operations enforce server-side authorization against record IDs.
- Check that dynamic routes use `generateStaticParams()` where predictable and static routes enforce ISR (`revalidate`).

### 5. REVIEW (Code Simplification & Security Audit)
- Perform code simplification: remove unused code, dead imports, and boilerplate.
- Execute security audit: check for OWASP Top 10, IDOR, SQL injection, XSS, CSRF, and secret exposure.
- Ensure all public GET endpoints set explicit `Cache-Control` headers.

### 6. SHIP (Production Readiness Gate)
- Run type-checker, linter, and full test suite (`tsc --noEmit`, `eslint`).
- Verify zero AI Tells in comments, commit messages, or code structure.
