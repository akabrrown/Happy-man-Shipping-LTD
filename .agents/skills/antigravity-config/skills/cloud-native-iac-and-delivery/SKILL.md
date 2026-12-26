---
name: cloud-native-iac-and-delivery
description: Production containerization (Docker multi-stage, distroless, non-root, BuildKit cache), Kubernetes (startup/liveness/readiness probes, preStop graceful drain, HPA autoscaling), deployment strategies (Blue-Green, Canary, Rolling, Feature Flags, Rollbacks), Infrastructure as Code (Terraform, Helm charts), build caching, dependency governance (lockfiles, Renovate, SBOM), and serverless cold starts/limits.
tags: [docker, kubernetes, terraform, helm, ci-cd, canary, blue-green, feature-flags, serverless, cold-starts, build-caching, sbom]
version: 1.0.0
---

# Cloud-Native Infrastructure, IaC & Progressive Delivery

Concrete production engineering blueprints for container hardening, Kubernetes resilience, zero-downtime deployment patterns, IaC, dependency supply-chain safety, and serverless constraints.

---

## 1. Container Hardening (Docker Multi-Stage, Distroless, Non-Root, BuildKit)

- **Multi-Stage Builds:** Compile/bundle in a builder stage (`FROM node:22-slim AS builder`), then copy only production runtime artifacts into a minimal base (`gcr.io/distroless/nodejs22-debian12` or `alpine` without build compilers/shells).
- **Non-Root Execution:** Always drop privileges with an explicit numeric UID (`USER 65532:65532`), never root `0`.
- **BuildKit Layer & Dependency Caching:** Use `--mount=type=cache` for package stores (npm/pnpm/pip/Go/Cargo) and copy lockfiles (`package-lock.json`, `pnpm-lock.yaml`, `go.sum`) *before* source code so unchanged dependencies stay cached.
- **Provenance & SBOM:** Generate Software Bill of Materials (CycloneDX/SPDX) and scan container images with Trivy/Grype in CI before registry push. Tag images by immutable Git SHA, never rely solely on `:latest`.

---

## 2. Kubernetes Health Probes, Graceful Shutdown & Scaling

Every production pod manifest MUST define:

1. **Three Distinct Probes (Never Confuse Liveness & Readiness):**
   - `startupProbe`: Protects slow-booting containers (`failureThreshold: 30`, `periodSeconds: 10`) before liveness starts killing them.
   - `readinessProbe` (`/readyz`): Verifies DB/cache dependency reachability. Failing removes the Pod IP from Service Endpoints (traffic drain) *without* restarting the container.
   - `livenessProbe` (`/healthz`): Lightweight self-check detecting process deadlock. Failing kills and restarts the container. Never check flaky external downstream APIs in `/healthz` or a downstream blip will restart your whole fleet!
2. **Zero-Downtime Termination Lifecycle:**
   - Configure `preStop` hook (`sleep 10` before `SIGTERM`) so kube-proxy / Ingress endpoints propagate removal *before* the app stops accepting connections.
   - Set `rollingUpdate: { maxSurge: 1, maxUnavailable: 0 }` and configure explicit CPU/Memory `requests` and `limits`.
3. **Scaling Strategy:**
   - **Horizontal Scaling:** Scale stateless replicas with HPA (`minReplicas >= 2` across Availability Zones) driven by CPU/memory/queue-depth metrics.
   - **Vertical Scaling:** Right-size single-node CPU/RAM limits (VPA) for stateful databases/caches where horizontal sharding adds unnecessary complexity.

---

## 3. Progressive Delivery, Feature Flags & Automated Rollbacks

| Strategy | Traffic Switching | Blast Radius | When to Use |
|---|---|---|---|
| **Rolling Deployment** | Replaces pods incrementally (`maxUnavailable: 0`) | Medium | Routine stateless web releases with backward-compatible schemas. |
| **Blue-Green Deployment** | Spins parallel full stack (`Green`); switches LB/Ingress once verified (`Blue` warm for instant switchback) | Instant switchback | Major runtime upgrades or monolithic releases needing fast full rollback. |
| **Canary Release** | Routes 1% -> 5% -> 25% -> 100% traffic while Prometheus/Argo Rollouts evaluates error rate & p99 latency | Minimal (1-5% first) | High-traffic services where regression impacts must stay isolated. |
| **Feature Flags** | Runtime toggle decoupling code deploy from feature release; instant kill-switch without redeploy | Targeted user segment | Trunk-based development, progressive rings, A/B experiments, risky integrations. |

**Rollback Mandate:**
- Every Helm deploy must enable `--atomic --timeout 5m` so failed readiness auto-reverts to the last healthy revision.
- Argo Rollouts / Flagger `AnalysisTemplate` must auto-abort canary promotion if error rate > 1% or p99 latency breaches SLO.
- Clean up stale feature flags once 100% rolled out so dead conditional branches do not rot into tech debt.

---

## 4. Infrastructure as Code (Terraform & Helm Charts)

- **Terraform Rules:**
  - Separate infrastructure provisioning (VPC, clusters, RDS, IAM, KMS in Terraform) from rapid workload YAML changes (Helm / ArgoCD).
  - Use remote state backends with encryption and state locking (S3 + DynamoDB / Terraform Cloud).
  - Never click-ops drift production resources; run `terraform plan` in PR CI and apply only on merged main.
- **Helm Chart Rules:**
  - Validate values with `values.schema.json` to block missing secrets or malformed types pre-deploy.
  - Enforce `helm lint` and `helm template` in CI; separate `Chart.yaml` version (chart template changes) from `appVersion` (Semantic Versioning container build).

---

## 5. Build Caching, Dependency Hell & Serverless Constraints

- **Dependency Hell Prevention:**
  - Always commit lockfiles and run deterministic installs (`npm ci`, `pnpm install --frozen-lockfile`, `uv sync --locked`).
  - Automate patch/minor updates via Renovate/Dependabot grouped PRs backed by CI; pin GitHub Actions to full commit SHAs.
- **Build Caching:** Leverage remote build caches (Turborepo remote cache, GitHub Actions cache, Docker BuildKit cache mounts) keyed on lockfile hashes.
- **Serverless Cold Starts & Limits:**
  - Account for hard limits: execution timeouts (e.g., AWS Lambda 15 min max), request/response payload caps (e.g., 6 MB sync), `/tmp` ephemeral storage caps, and regional concurrency quotas causing `429` throttling.
  - Mitigate cold starts on latency-sensitive endpoints via smaller bundle trees (tree-shaking, minimal cold-boot imports), Provisioned Concurrency, or Edge Compute workers.
