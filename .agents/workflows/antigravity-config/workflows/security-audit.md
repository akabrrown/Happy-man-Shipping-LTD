---
description: Run a structured security audit of the codebase or a selected area and produce a prioritized fix list
---
# /security-audit
1. **Scope & Inventory**: Load `api-security-audit` and `security.md`. Enumerate routes, server actions, webhooks, auth flows, database tables + RLS state, `NEXT_PUBLIC_*` variables, and dependency tree.
2. **Automated Pass**:
   - Run dependency audit (`pnpm audit` / `npm audit`) — require zero high/critical vulnerabilities.
   - Scan git commit history for leaked secrets (`sk_live_`, `AIzaSy`, `service_role`).
   - Audit all `NEXT_PUBLIC_*` identifiers to confirm zero private credentials or service keys in client bundles.
3. **Database RLS Audit**:
   - Verify every table has Row Level Security enabled.
   - Ban `USING (true)` or `WITH CHECK (true)` on user data tables (`courses`, `lectures`, `slides`, `profiles`, `notes`, `wallets`).
   - Validate strict `auth.uid() = user_id` or relational proof via `EXISTS`.
4. **Auth & Identity Audit**:
   - Password hashing via bcrypt (cost >= 10) / argon2id.
   - Password length bounds (8-128 chars) and breach check via HaveIBeenPwned.
   - Expiration and single-use invalidation of reset tokens / OTPs (<= 1 hour).
   - Sliding-window rate limiting on login (5 attempts / 15m) and signup.
   - Session cookies enforce `httpOnly: true`, `secure: true`, `sameSite: 'lax'`, `path: '/'`.
5. **Webhooks & Payment Audit**:
   - Webhook HMAC signatures MUST use constant-time equality (`crypto.timingSafeEqual`) with buffer length check.
   - Canonical server-side pricing: assert `data.amount >= canonical_price * 100` before crediting; grant benefits strictly from server constants.
6. **Transport & Headers Audit**:
   - HTTPS + HSTS preload (`max-age=63072000; includeSubDomains; preload`).
   - Security headers: `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`.
   - Zero `dangerouslySetInnerHTML` on untrusted input; parameterized queries only.
7. **Report & Fixes**:
   - Report findings table: `Severity | Location | Issue | Fix` (Critical first).
   - Apply Critical/High fixes as small, tested atomic commits.
