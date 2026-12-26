---
trigger: model_decision
description: Apply when designing a system, choosing architecture, splitting services/modules, modeling a domain, or writing the TDD
---
# High-Scalability Architecture & System Design Standards

## 1. Core Principles & Capacity Planning
- **Start Simple:** Modular monolith first; extract a service only when independent scaling, organizational ownership, or catastrophic failure isolation demands it. Microservices are an operational cost, not a design goal.
- **Back-of-the-Envelope Math (Mandatory in TDD):**
  - Calculate Average & Peak QPS ($\text{Peak QPS} = \text{Avg QPS} \times 2\text{--}3$).
  - Storage estimation for 5-year growth including replication factors ($3\times$).
  - Memory & Cache Sizing: apply the 80/20 Pareto rule (cache 20% of hot daily read data).

## 2. Distributed Consistency & CAP/PACELC Trade-Offs
- **Consistency vs. Availability:** Strong consistency ($CP$) for financial balances, seat reservations, and inventory deduction; Eventual consistency ($AP$) for social feeds, activity streams, and caching.
- **Consistent Hashing:** Use consistent hash rings with 100–300 virtual nodes (tokens) per physical node to prevent hot-spot skew during dynamic node additions or failures.

## 3. High-Performance Caching Topologies
- **Cache-Aside (Lazy Loading):** Default for read-heavy workloads (90%+ reads). Invalidate explicitly on mutation.
- **Cache Protection Directives:**
  - *Stampede Prevention:* Distributed mutex locks (`SET NX`) on cache misses so only 1 thread refreshes DB.
  - *Avalanche Prevention:* Inject random jitter into TTLs (`TTL = base_ttl + rand(-60, 60)`).
  - *Penetration Prevention:* Bloom filter check before cache lookup OR cache `NULL` with short TTL (30s).

## 4. Integration, Resiliency & Asynchronous Pipelines
- **Idempotency Keys:** Every mutation API (`POST /payments`, `POST /orders`) MUST require an `Idempotency-Key` header with 24-hour deduplication stored in Redis.
- **Transactional Outbox:** Write business entity + outbox event to local DB in a single ACID transaction; relay asynchronously to message broker (Kafka/RabbitMQ/Decaton).
- **Circuit Breaker Pattern:** Guard remote and third-party APIs with a 3-state circuit breaker (Closed, Open, Half-Open). Fast-fail during cooldown without consuming network threads.
- **Exponential Backoff with Full Jitter & DLQ:** Retries must always use randomized jitter ($\text{Sleep} = \text{rand}(0, \, \min(\text{cap}, \, \text{base} \times 2^{\text{attempt}}))$) strictly on idempotent operations, routing exhausted poison pills to a Dead Letter Queue (DLQ).
- **Bulkhead Isolation & Backpressure:** Isolate critical resource pools (checkout, auth) from high-volume non-critical tasks (PDF generation, logging) and enforce bounded queue depths + reactive flow control to prevent OOM and GC thrashing.
- **Concurrency, Locking & Clock Skew:** Use **Optimistic Locking** (`version` / CAS checks) for low-contention updates and **Pessimistic Locking** (`SELECT ... FOR UPDATE` with deterministic lock order) for high-contention invariants. For cross-node coordination (including distributed cron jobs), pair **Distributed Locks** (Redlock/etcd lease) with **monotonic Fencing Tokens** validated by storage so stop-the-world GC pauses or NTP clock skew cannot let zombie writers corrupt state.
- **Networking, Real-Time & Tail Latency:** Prefer **HTTP/3 (QUIC)** for packet-loss-prone clients, **gRPC + Protobuf** for strict internal RPCs, and **SSE** over WebSockets when updates flow server-to-client only. Cut P99 **tail latency** on idempotent reads using **request hedging** at the P95 threshold.

## 5. Architectural Deliverables & Peer Benchmarking (TDD Spec Standard)
Every Technical Design Document (TDD) must explicitly classify the system into its vertical in `domain-system-benchmarks`, benchmark against comparable production peers, and include:
- Vertical Benchmark Invariants (e.g., double-entry immutable ledger for Fintech, GiST exclusion ranges for Booking, ACL-before-retrieval for RAG, atomic inventory locks + order price snapshots for E-Commerce).
- Capacity Planning Calculations (QPS, Storage, Bandwidth, Memory).
- High-level Mermaid Architecture Diagram.
- Data Storage, Sharding Key, and Caching Topology.
- Threat Model & Roles/Permissions Matrix.
- API Specifications with Error Codes and Idempotency Guarantees.
- Failure Modes, Circuit Breakers, and Graceful Degradation Plans.
