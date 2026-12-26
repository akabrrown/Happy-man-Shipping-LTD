---
name: sre-incidents-and-postmortems
description: Google SRE reliability governance covering SLIs, SLOs, Error Budgets, Burn Rate Alerting, sustainable On-Call rotations, Toil caps, Incident Command structure, Blameless Postmortems, Disaster Recovery (RPO/RTO, PITR Backups, restore drills, Multi-Region Failover), and Chaos Engineering. Use when defining reliability targets, configuring alerts, responding to outages, writing postmortems, or designing DR/multi-region failover.
tags: [sre, slo, sli, error-budget, alerts, incident-response, on-call, postmortem, disaster-recovery, backups, multi-region, chaos-engineering]
version: 1.0.0
---

# Site Reliability Engineering: SLOs, Incident Response & Disaster Recovery

Google SRE ("Red Book" / "Blue Book") standards for measurable reliability, sustainable operations, incident recovery, and systemic learning.

---

## 1. SLIs, SLOs & Error Budgets

Never ship production services without quantitative reliability contracts:

- **SLI (Service Level Indicator):** Ratio of good events to valid events:
  - Availability SLI: $\frac{\text{HTTP requests with non-5xx}}{\text{total valid requests}}$
  - Latency SLI: $\frac{\text{requests completed } < 250\text{ms}}{\text{total valid requests}}$
- **SLO (Service Level Objective):** Target threshold over a rolling window (e.g., `99.9%` availability over 30 rolling days = **43.2 minutes** allowed downtime/month).
- **Error Budget:** $100\% - \text{SLO}$ (e.g., `0.1%`).
  - **Healthy Budget:** Team ships new features rapidly.
  - **Exhausted Budget:** Feature launches freeze automatically; engineering shifts 100% to reliability/bug-fixing until budget recovers.

---

## 2. Burn-Rate Alerting & On-Call Hygiene

- **Alert on Symptoms & Error-Budget Burn Rate (Never Noisy Causes):**
  - Do NOT page humans for single pod restarts or CPU = 85% if user traffic is unaffected.
  - Page immediately on high multi-window **Burn Rate** (e.g., burning `> 2%` of the 30-day error budget in 1 hour, or `> 5%` in 6 hours).
- **Every Pageable Alert MUST Have:**
  1. Direct user/business impact clearly stated.
  2. Linked step-by-step **Runbook** (rollback command, cache flush, circuit break, DB failover).
  3. An unambiguous escalation path.
- **Sustainable On-Call & Toil Budget:** Cap manual repetitive operational toil at `< 50%` of SRE/engineering time; invest remaining capacity in automation. Eliminate chronic noisy alerts every sprint.

---

## 3. Production Incident Command & Blameless Postmortems

### Live Incident Roles
1. **Incident Commander (IC):** Coordinates response, holds authority over rollback/mitigation decisions; does NOT do deep debugging.
2. **Operations Lead (OL):** Executes mitigation steps (rollbacks, scaling, feature-flag kills, log/trace triage).
3. **Communications Lead (CL):** Publishes clear, timed updates to internal stakeholders and external status pages.

**Prime Mitigation Rule:** Restore service health first (**rollback, disable feature flag, fail over traffic**); perform root-cause forensic debugging *after* bleeding stops.

### Blameless Postmortem Standard
After every Severity-1/2 incident, produce a blameless postmortem within 48 hours:
- **Zero Human Blame:** Assume engineers acted rationally given available tooling and alerts. Fix missing guardrails, tests, CI gates, and UX traps — never punish individuals.
- **Mandatory Sections:**
  1. **Impact Summary:** Exact user-facing impact, duration, and % error budget consumed.
  2. **Minute-by-Minute Timeline:** Detection -> Triage -> Mitigation -> Full Recovery.
  3. **Contributing Root Causes:** Technical AND process/monitoring gaps (5 Whys).
  4. **Mandatory Regression Proof:** Author an automated unit/integration/E2E test reproducing the exact failure mode so it cannot recur.
  5. **Prioritized Action Items:** Assigned owners and due dates (preventive guardrails).

---

## 4. Disaster Recovery, Backups, Multi-Region & Chaos Engineering

- **Define Explicit Recovery Contracts:**
  - **RPO (Recovery Point Objective):** Max tolerable data loss duration (e.g., `RPO <= 5 seconds` via synchronous/streaming WAL replication; `0` for ledger mutations).
  - **RTO (Recovery Time Objective):** Max tolerable restoration downtime (e.g., `RTO <= 15 minutes` via automated multi-AZ/multi-region failover).
- **Backup Verification Rule:** *Untested backups do not exist.*
  - Enable automated Point-In-Time Recovery (PITR) + geo-redundant immutable snapshots (protects against logical `DELETE`/`DROP` mistakes that replicate instantly).
  - Schedule automated restore drills to isolated staging environments on a regular cadence and measure actual restore RTO.
- **Failover & Multi-Region Topology:**
  - Active-Passive (warm/pilot-light standby with automated DNS/health failover) for cost-controlled compliance workloads.
  - Active-Active multi-region routing for global sub-100ms latency and region-loss immunity, resolving write conflicts with shard affinity (`user_id` home region) or CRDTs.
- **Chaos Engineering:** Periodically inject controlled production/staging faults (pod termination, AZ blackhole, synthetic packet loss/latency, primary DB failover, expired TLS cert simulation) using automated abort switches when error budget thresholds trigger.
