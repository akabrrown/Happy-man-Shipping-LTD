---
description: Design a high-scalability, fault-tolerant distributed system architecture
argument-hint: <system-name or requirements>, e.g. "realtime chat 50k DAU" or "global payment gateway"
---

# /system-design

Architect a high-scale, resilient distributed system for: **$ARGUMENTS**

## Step 1: Vertical Benchmark & Scope Formulation
- **Peer Classification (`domain-system-benchmarks`):** Map the system to its 1–2 primary verticals across all 14 benchmarks (SaaS, Fintech, Marketplace/E-Commerce, Dev Platform, AI/RAG, Real-Time Collab, Media/Feed, Booking/Logistics, Health/EdTech, Auth, Programmatic Video Rendering, Generative AI Studios, Real-Time Voice/Avatar Agents, Quant/Broker Trading) and adopt all non-negotiable peer invariants from named production systems (e.g., Linear, Stripe, Shopify, Vercel, Claude, Discord, Cal.com, HyperFrames, Open-LLM-VTuber, Vibe-Trading).
- **Functional Requirements:** Core user actions, primary write/read operations.
- **Non-Functional Requirements:** High availability (99.99%), low latency (p99 < 200ms), eventual vs strong consistency.

## Step 2: Capacity Planning & Calculations
Apply back-of-the-envelope estimations from `system-design-architect`:
- Estimate DAU, Read QPS, Write QPS, Peak QPS.
- 5-year storage projection including replication factors.
- Network bandwidth (inbound / outbound).
- 80/20 Pareto memory cache requirements.

## Step 3: High-Level Architecture & Communication Protocols
- Draw Mermaid flowchart: Clients → CDN / Global DNS → L7 API Gateway → Services → Message Broker / Queue → Databases & Caches.
- Protocol selection: HTTP/2 vs HTTP/3, WebSockets vs SSE for realtime, gRPC for internal microservice RPC.

## Step 4: Storage, Sharding & Caching Topologies
- **Database Model:** Relational (PostgreSQL) vs Document (MongoDB) vs Key-Value vs Time-Series.
- **Partition Key Selection:** Determine shard key avoiding cross-shard joins and hot spots.
- **Replication & Lag Safety:** Define read/write split rules and replica pinning duration.
- **Cache Architecture:** Cache-Aside with TTL jitter to prevent stampedes and Bloom filters for penetration defense.

## Step 5: Resilience, Fault Tolerance & Failure Modes
- Circuit breaker policies on external integrations.
- Rate limiting algorithms (Sliding Window Counter with Redis Lua).
- Idempotency key requirement on mutations.
- Single Points of Failure (SPOF) audit and disaster recovery plan.
