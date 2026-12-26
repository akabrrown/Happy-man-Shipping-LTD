---
name: network-transport-and-edge
description: Deep production networking, transport protocols (TCP vs UDP, HTTP/2, HTTP/3 QUIC), gRPC/Protobuf, real-time transports (WebSockets, SSE, Long Polling), traffic management (L4/L7 Load Balancers, Reverse Proxies, API Gateways, DNS, Anycast, CDN Edge Caching), secure webhooks (HMAC + replay defense), and tail-latency hedging. Use when designing network boundaries, real-time streaming, global routing, or external webhook integrations.
tags: [networking, tcp, udp, http3, quic, grpc, websockets, sse, dns, cdn, webhooks, load-balancing, tail-latency]
version: 1.0.0
---

# Network Transport, Real-Time Protocols & Edge Architecture

Production rules and architectural patterns for Layer 4/7 transport, real-time streaming, edge delivery, and distributed network failure modes.

---

## 1. Transport Layer & HTTP Evolution (TCP vs UDP, HTTP/2, HTTP/3 QUIC)

| Protocol | Transport | Multiplexing & Head-of-Line (HoL) Behavior | Best Production Use Cases |
|---|---|---|---|
| **TCP** | Connection-oriented | Ordered byte stream; packet loss stalls subsequent bytes (*TCP HoL blocking*). | Databases, HTTP/1.1, HTTP/2, transactional transfers. |
| **UDP** | Connectionless | Unordered, zero-handshake overhead, no retransmission stalls. | DNS lookups, VoIP, gaming, live media, QUIC substrate. |
| **HTTP/1.1** | TCP | 1 request/response at a time per socket (*Connection HoL blocking*; browsers open ~6 sockets). | Legacy internal health probes only. |
| **HTTP/2** | TCP | Single-socket stream multiplexing; still vulnerable to **TCP HoL blocking** on packet loss. | Internal microservice RPC (`gRPC`), stable datacenter links. |
| **HTTP/3 (QUIC)** | **UDP** | Independent transport streams inside QUIC (loss on Stream A never stalls Stream B) + native TLS 1.3 (0-RTT/1-RTT). | Mobile clients, high-packet-loss networks, edge CDNs. |

### gRPC & Protocol Buffers (Protobuf)
- Use **gRPC over HTTP/2 + Protobuf** for high-throughput internal service-to-service communication requiring strict `.proto` contracts and lower CPU serialization cost than JSON.
- Expose **REST + JSON over HTTP/2 or HTTP/3** (or gRPC-Gateway transcoding) at public API gateways for debuggability and CDN/WAF compatibility.

---

## 2. Real-Time Architectures: WebSockets vs. SSE vs. Long Polling

| Dimension | HTTP Long Polling | Server-Sent Events (SSE) | WebSockets |
|---|---|---|---|
| **Directionality** | Simulated half-duplex | Unidirectional (Server $\rightarrow$ Client) | Full-duplex (Bidirectional) |
| **Underlying Wire** | Repeated HTTP requests | Single HTTP `text/event-stream` | HTTP `101 Switching Protocols` $\rightarrow$ raw TCP frame |
| **Reconnect / Overhead** | High (full HTTP headers per cycle) | Low (native browser `EventSource` auto-reconnect + `Last-Event-ID`) | Low framing overhead; requires manual heartbeat (`ping`/`pong`) + exponential backoff reconnect |
| **Ideal Workload** | Legacy proxy fallback | LLM token streaming, notifications, live feeds, stock tickers | Chat, multiplayer state sync, collaborative cursors |

**Rules:**
- Default to **SSE** whenever communication is server-to-client (AI streaming, live dashboards); avoid WebSocket operational complexity unless bidirectional client-to-server streaming is required.
- Enforce idle timeouts, max connections per user, heartbeat pings, and message-size caps on WebSocket servers to prevent file-descriptor exhaustion.

---

## 3. Traffic Edge: DNS, Anycast, CDN, Reverse Proxy, Load Balancer & API Gateway

```
Client ──(DNS / Anycast BGP)──> CDN & WAF (Edge Cache + DDoS)
                                       │
                                       ▼ (Cache Miss)
                        L4 Load Balancer (TCP/UDP, IP+Port, DSR)
                                       │
                                       ▼
                        Reverse Proxy / L7 LB / API Gateway
                   (TLS termination, JWT/OAuth, Rate Limit, Path Routing)
                                       │
                                       ▼
                           Internal Origin Services
```

- **DNS & Anycast:** Pair low DNS TTL (e.g. `30s–60s`) for regional failover records with BGP Anycast edge IPs to route users to the topologically nearest edge PoP.
- **CDN & Edge Caching:** Cache static/immutable assets (`Cache-Control: public, max-age=31536000, immutable`) and public read APIs (`s-maxage` + `stale-while-revalidate`) at the edge; explicitly invalidate via surrogate keys/tags on writes.
- **L4 vs L7 Load Balancing:** Use L4 for raw throughput/TCP passthrough; use L7 for HTTP header/path routing, TLS termination, and application health checks.
- **Reverse Proxy vs API Gateway:** Use Nginx/HAProxy/Caddy as a TLS/caching/compression shield; use an API Gateway (Kong, Envoy, AWS API Gateway) when enforcing API keys, OAuth/JWT verification, usage quotas, and protocol translation across services.

---

## 4. Secure & Reliable Webhooks

Every webhook **sender** and **consumer** must eliminate forgery, replay attacks, and retry storms:

1. **HMAC Signature on Raw Body:**
   - Sign and verify against the **raw, unparsed byte buffer** (`HMAC-SHA256`), never re-serialized JSON (whitespace/key-order differences break signatures).
   - Compare digests using constant-time equality (`crypto.timingSafeEqual`) to prevent timing side-channel leaks.
2. **Replay Attack Defense:**
   - Require a signed timestamp header (`X-Timestamp`); reject requests drifting beyond $\pm 5$ minutes.
   - Store processed `event_id`/nonce keys in Redis with a TTL matching the timestamp window; drop duplicate deliveries with HTTP `200`/`409` idempotently.
3. **Outbound Webhook Delivery:**
   - Enqueue delivery asynchronously; never block HTTP handlers on external webhooks.
   - Retry failed deliveries with exponential backoff + full jitter, routing permanently failing targets to a **Dead Letter Queue (DLQ)** with circuit breaking per tenant URL.

---

## 5. Tail Latency (`P99`), Network Partitions & Clock Skew

- **Tail Latency & Request Hedging:** In fan-out requests across replicas, total response time equals the slowest leaf. For idempotent reads, issue a hedged duplicate request to another replica if the first call exceeds expected $p95$ latency; consume whichever returns first and cancel the other.
- **Network Partitions:** Systems cannot distinguish a dead node from a slow/partitioned link. Design explicit timeouts (`connectTimeout` < `readTimeout`), bounded queues, and explicit CP vs. AP behavior under `CAP/PACELC`.
- **Clock Skew & Fencing Tokens:** Physical wall-clock timestamps drift across machines (NTP slew/step jumps). NEVER rely on client or cross-node wall clocks for lock expiration or strict ordering — use monotonic clocks (`performance.now()` / `CLOCK_MONOTONIC`) for elapsed durations and **monotonic fencing tokens** issued by lock managers to reject stale zombie writes at storage layers.
