---
name: godmode-auth-security-hardening
description: Authentication standards (OAuth2, Passkeys, JWT, Sessions), RBAC/ABAC authorization, OWASP Top 10 defense, IDOR prevention, and secret management.
---

# GODMODE Auth & Security Hardening

## Overview
Defensive security architecture enforcing defense-in-depth across authentication, authorization, database Row Level Security, payment processing, form validation, and secret management.

## Security Directives

1. **Authentication & Password Hardening:**
   - Enforce secure session management with `{ httpOnly: true, secure: true, sameSite: 'lax', path: '/' }` cookies.
   - Hash all passwords with bcrypt (cost >= 10) or argon2id via vetted auth providers (Supabase GoTrue, Clerk, Auth0).
   - Reject breached credentials by checking against HaveIBeenPwned k-anonymity range API during signup and password reset.
   - Constrain password lengths (8 to 128 characters) to eliminate bcrypt 72-byte truncation confusion and ReDoS/CPU exhaustion attacks.
   - Password reset tokens/OTPs must expire in <= 1 hour and be strictly single-use.

2. **Server-Side Authorization & Database RLS Lockdown (IDOR Defense):**
   - Every database table MUST have Row Level Security enabled.
   - Absolute ban on `USING (true)` or `WITH CHECK (true)` on user data tables (`courses`, `lectures`, `slides`, `profiles`, `flashcards`, `notes`, `chats`, `wallets`).
   - Validate ownership via `auth.uid() = user_id` or relational proof:
     `EXISTS (SELECT 1 FROM parent WHERE parent.id = child.parent_id AND parent.user_id = auth.uid())`.
   - Never rely on client-provided user IDs. Verify ownership of target resources against authenticated session IDs on every endpoint.

3. **Input Sanitization, Validation & Injection Defense:**
   - Parameterize 100% of SQL queries (Supabase query builders, parameterized RPCs). Zero raw string concatenation.
   - Mandatory server-side Zod boundary validation on every server action and API route — never rely on client forms alone.
   - Zero `dangerouslySetInnerHTML` on untrusted input; render Markdown safely through sanitized AST parsers.

4. **HTTPS Everywhere & Browser Transport Hardening:**
   - Enforce production HTTP security headers in framework config:
     - `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload` (HSTS)
     - `X-Frame-Options: SAMEORIGIN` (Clickjacking prevention)
     - `X-Content-Type-Options: nosniff` (MIME sniffing defense)
     - `Referrer-Policy: strict-origin-when-cross-origin`
     - `Permissions-Policy: camera=(), microphone=(), geolocation=()`
   - Strict CORS origin allowlists; never allow wildcard `*` with credentials.

5. **Canonical Server-Side Pricing & Timing-Safe Webhooks:**
   - Webhook HMAC signatures (Paystack, Stripe, Mux, GitHub) MUST be verified using constant-time equality (`crypto.timingSafeEqual`) with matching buffer length checks to eliminate side-channel timing attacks.
   - Never trust client metadata or client-supplied amounts for credits or subscriptions.
   - Verify `data.amount >= canonical_bundle_price * 100` before crediting any wallet or altering subscription tier; grant units derived strictly from immutable server-side constants.

6. **Abuse Mitigation & Sliding-Window Rate Limiting:**
   - Enforce sliding-window rate limits on authentication endpoints (5 login attempts per 15 min per IP/email; 5 signups per 15 min per IP).
   - Lock admin panels behind authenticated user checks AND verified database role checks (`profiles.role === 'admin'`).

7. **Supply Chain & Version Control Hygiene:**
   - Zero high or critical vulnerabilities allowed in package dependencies (`pnpm audit`).
   - Audit all `NEXT_PUBLIC_*` variables; zero private keys or database secrets in browser bundles.
   - Deep-scan git commit history for leaked API key signatures (`sk_live_`, `AIzaSy`, `service_role`).
