---
name: env-secrets-audit
description: Classify, audit, and organize project environment variables into Vercel/Cloud Secret (Sensitive) vs Config (Plain) categories before deployment. Use when preparing environment variables for Vercel, auditing .env.local, generating .env.example, or verifying that private keys are not leaked via NEXT_PUBLIC_ prefixes.
---

# Environment Variables & Secrets Classification Skill

This skill automates the audit, categorization, and pre-deployment preparation of environment variables across Next.js, Node, and full-stack projects deploying to Vercel, Cloudflare, AWS, or Railway.

---

## 1. Classification Contract: Secret vs Config

Vercel provides two primary settings for Environment Variables:
- **Sensitive / Secret (Encrypted at rest, hidden in dashboard, write-only)**
- **Plain / Config (Visible in dashboard, non-sensitive configuration values)**

### 🔴 SECRET KEYS (Mark as "Sensitive" in Vercel)
**Definition:** Any credential that provides write/admin database access, payment handling, server-side signing, private AI queries, transactional email dispatch, or third-party server control.
- **Rules:**
  - MUST NEVER have the `NEXT_PUBLIC_` prefix (Next.js automatically inlines `NEXT_PUBLIC_` variables into the browser JavaScript bundle).
  - MUST NEVER be committed to Git.
  - MUST be added to Vercel as **Sensitive / Secret**.
- **Common Signatures:**
  - Database service roles: `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL`, `POSTGRES_PASSWORD`, `DIRECT_URL`.
  - Auth secrets: `SUPABASE_JWT_SECRET`, `NEXTAUTH_SECRET`, `AUTH_SECRET`, `CLERK_SECRET_KEY`.
  - Payment secrets: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `PAYSTACK_SECRET_KEY`.
  - Cloud / Storage secrets: `CLOUDINARY_API_SECRET`, `CLOUDINARY_API_KEY`, `AWS_SECRET_ACCESS_KEY`.
  - Third-party APIs & AI: `ARCJET_KEY`, `RESEND_API_KEY`, `OPENAI_API_KEY`, `GEMINI_API_KEY`, `ANTHROPIC_API_KEY`.
  - Redis / Cache tokens: `UPSTASH_REDIS_TOKEN`, `REDIS_PASSWORD`.
  - Cryptographic keys: `VAPID_PRIVATE_KEY`, `ENCRYPTION_KEY`, `PRIVATE_KEY`.

---

### 🟢 CONFIG KEYS (Mark as "Plain" in Vercel)
**Definition:** Non-sensitive configuration values, public endpoints, frontend feature flags, public identifiers, and email recipients.
- **Rules:**
  - Variables needed in browser components MUST be prefixed with `NEXT_PUBLIC_`.
  - Safe to view in the Vercel dashboard.
- **Common Signatures:**
  - Public URLs: `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_APP_URL`.
  - Public Client/Anon keys: `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`.
  - Public Cloud assets: `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`, `NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET`.
  - Public VAPID key: `NEXT_PUBLIC_VAPID_PUBLIC_KEY`.
  - Contact / Notification targets: `CONTACT_FORM_TO_EMAIL`, `VAPID_SUBJECT`, `ADMIN_NOTIFICATION_EMAIL`.
  - System flags: `NODE_ENV`, `VERCEL_ENV`.

---

## 2. Pre-Deployment Audit Checklist

Before uploading keys to Vercel or deploying any project:
1. **Leaked Secret Check:** Scan all `NEXT_PUBLIC_*` variables. If any variable containing `SECRET`, `PRIVATE`, `SERVICE_ROLE`, `PASSWORD`, or `TOKEN` starts with `NEXT_PUBLIC_`, HALT IMMEDIATELY and instruct the user to remove the prefix and access it server-side.
2. **Missing Key Audit:** Compare `process.env.*` usages across the codebase against `.env.local` to catch missing variables before static build prerendering.
3. **Format for User:** Output environment variables divided cleanly into:
   - **Table 1: 🟢 Config Keys (Plain)** — Key, Purpose, Target Environment.
   - **Table 2: 🔴 Secret Keys (Sensitive)** — Key, Purpose, Target Environment.
4. **Generate `.env.example`:** Ensure an up-to-date `.env.example` with sanitized placeholders exists in the project root.
