---
description: Execute structured production incident response (mitigate first, rollback/flag-kill) and author a Google SRE blameless postmortem with mandatory regression test
argument-hint: [incident-summary-or-sev]
---

# /incident-postmortem

Structured workflow for live incident stabilization followed by a blameless postmortem and permanent systemic hardening (`sre-incidents-and-postmortems` skill).

---

## Phase 1: Triage & Immediate Mitigation (Stop the Bleeding First)
1. **Assign Incident Roles:** Incident Commander (coordination), Operations Lead (logs/traces/rollback), Communications Lead (status updates).
2. **Stabilize First — Debug Later:**
   - Recent deploy? Execute immediate rollback (`git revert`, `helm rollback`, `pm2 reload`, Vercel instant rollback).
   - Feature regression? Flip the Feature Flag kill-switch immediately.
   - Downstream API hanging? Trip Circuit Breaker or enable degraded cached fallback.
   - Traffic flood / DDoS? Tighten WAF / edge rate limits.
3. **Preserve Forensic Evidence:** Capture recent deploy commit SHA, structured JSON error logs, correlation/trace IDs, SLO burn rate metrics, and heap/thread dumps *before* restarting wedged containers if safe.

---

## Phase 2: Root Cause Confirmation (Zero Speculation)
1. Load `debugging-protocol` / `production-debug`: trace the full request path end-to-end.
2. Confirm exact technical cause with empirical log/query/trace proof (`[VERIFIED]`). Never guess.
3. Quantify SLO impact and total **Error Budget** consumed.

---

## Phase 3: Permanent Fix & Regression Test (Red -> Green TDD)
1. **Write a failing automated test** (unit, integration, or E2E) that deterministically reproduces the exact incident condition.
2. Confirm the test fails before fixing.
3. Apply the minimal architectural/code fix + missing guardrail (timeout, lock/fencing token, index, validation, probe, rate limit, or alert).
4. Run full build and test suite (`npm run build`, tests) to confirm green pass.

---

## Phase 4: Blameless Postmortem Deliverable

Output and archive the postmortem with these exact sections:
```markdown
## Postmortem: [Incident Title] (Severity [1/2/3])
- **Duration:** Start UTC → Mitigated UTC → Resolved UTC
- **Customer Impact & SLO Burn:** [Users affected, % error budget consumed]
- **Root Cause (Technical & Systemic):** [Fact-based cause without blaming individuals]

### Timeline
- HH:MM UTC — [Detection / Action / Mitigation / Resolution]

### What Went Well / Where We Got Lucky / Gaps
- ...

### Regression Test Proof
- `[test file path]` — Fails on pre-fix commit, passes after fix.

### Action Items (Preventive Guardrails)
| Priority | Action | Owner | Target |
|---|---|---|---|
| P0 | ... | ... | ... |
```
