---
trigger: model_decision
description: Apply when building LLM features, AI agents, MCP servers, RAG pipelines, tool calling, multi-model routing, or writing prompts
---
# AI Agent, Model Routing & LLM Gateway Rules

## 1. Prompt Engineering & Structured Outputs
- **Format:** Role, Task, Context, Hard Constraints, and Exact Output Schema. Delimit untrusted user inputs with triple backticks or XML tags (`<user_input>...</user_input>`).
- **Structured Outputs:** Always request JSON schema and validate with Zod or Pydantic. Never trust raw unparsed LLM strings in application business logic.
- **Temperature Settings:** `0.0` for code generation, data extraction, and tool calling; `0.7` for creative ideation.

## 2. Multi-Model Gateway & Routing (LiteLLM Architecture)
- **Unified Proxy Interface:** Decouple application code from specific provider SDKs (OpenAI, Anthropic, Gemini, DeepSeek, Ollama). Pass requests through an AI Gateway.
- **Fallback Cascades:** Always configure multi-tier model fallbacks to survive provider outages and HTTP 429 rate limits:
  - *Primary:* Claude 3.5 Sonnet / GPT-4o
  - *Tier 1 Fallback:* Gemini 1.5 Pro
  - *Emergency Fallback:* DeepSeek V3 / Mistral Large
- **Budgeting & Spend Ceilings:** Set per-user/tenant daily and monthly token spend caps. Enforce hard stops before cloud billing surges.

## 3. Tool Calling, Discovery & Agent Loops
- **Loop Architecture:** `Perceive → Plan → Act (Tool) → Observe → Reflect`.
- **On-Demand Tool Loading & Retry Boundaries:** Start with compact one-line tool catalogs and load full tool schemas on demand (cuts input bloat ~40%); tag strictly read-only tools (`readonlyTools`) as safe for bounded transient retries, and never silently auto-repeat mutating external tools within a turn.
- **Safety Limits:** Always configure a hard maximum step limit (e.g. 10–25 steps), timeout ceilings (30s per tool call), and an explicit stop condition.
- **Idempotency & Destructive Actions:** Tools with destructive side effects (database deletes, broker orders, financial charges, sending emails) require explicit human confirmation, server-side mandates/kill-switches, or signed tokens.
- **Real-Time Voice & Avatar Loops:** Keep `VAD → ASR → sentence-chunked LLM → streaming TTS → lip-sync` under `< 500ms` end-to-end with non-blocking async I/O, barge-in cancellation, per-socket `ServiceContext` isolation, and deterministic `_cleanup_failed_connection` teardown.

## 4. Memory Governance, Caching & Cost Reduction
- **Memory Provenance & Staleness:** Separate read-only user rule files (`USER.md`) from agent notes, strip/refuse raw credentials or ID numbers, label recalled memory as non-evidence, and mark facts/context/views stale on explicit TTL horizons.
- **Embedding Cache:** Store embedding queries in Redis/Qdrant. For questions with semantic cosine similarity > 0.95, return cached responses to slash API cost by 60%+.
- **Chunking & RAG:** Chunk semantically (400–800 tokens with 10% overlap). Enforce tenant/ACL metadata filters **before** vector/BM25 similarity scoring, rerank top 10 results, and cite sources.

## 5. Security, MCP Trust & Prompt Injection Defense
- **Untrusted Ingestion & MCP Isolation:** Treat all retrieved documents, search results, and user inputs as untrusted payloads. Never allow caller-supplied MCP server commands, URLs, or env vars without explicit operator allowlisting.
- **Redaction:** Strip PII (Personally Identifiable Information) before forwarding prompts to cloud providers.
- **Evaluation Gate:** Maintain a golden eval test suite (including lookahead/leakage checks for time-series agents). Run regression benchmarks before deploying any prompt, tool, or model changes.
