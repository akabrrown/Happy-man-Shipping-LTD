# Rule 03 — Transparent Tool Intent & Outcome Telemetry

> **Pillar IV** | Derived from LibreChat

---

## 1. Core Principle

Every tool call must declare its intent upfront. Every completed tool call must report its outcome. This creates a transparent audit trail that the user can follow in real-time.

---

## 2. Intent Declaration

### 2.1 Format
Before any tool call, the first parameter or leading comment MUST state:
```
intent: "<what this call aims to achieve>"
```

### 2.2 Examples
```
intent: "Read auth middleware to understand current token validation logic"
→ tool: read_file(path: "src/middleware/auth.ts")

intent: "Search for all usages of deprecated API endpoint"
→ tool: grep(pattern: "/api/v1/users", path: "src/")

intent: "Run typecheck to verify no type errors after refactor"
→ tool: shell(command: "npx tsc --noEmit")
```

### 2.3 Pre-Announcement for Paid/High-Resource Calls
Before calls that consume significant resources (paid APIs, large model invocations, heavy compute):
```
[ANNOUNCE] Tool: <name> | Provider: <provider> | Model: <model> | Est. cost: <estimate>
```

---

## 3. Outcome Reporting

### 3.1 Format
After each tool call completes, emit an outcome patch:
```
outcome: "<what was actually found/produced>"
status: SUCCESS | PARTIAL | FAILED | EMPTY
duration: <ms>
```

### 3.2 Status Definitions

| Status | Meaning | Action |
|--------|---------|--------|
| `SUCCESS` | Intent fully achieved | Proceed |
| `PARTIAL` | Some results, incomplete | Assess: enough to proceed or retry? |
| `FAILED` | Tool error or unexpected failure | Diagnose and retry or escalate |
| `EMPTY` | Tool ran but found nothing | Revise search strategy or confirm absence |

### 3.3 Outcome Compression
For routine successful operations, compress to single line:
```
[TOOL] read_file auth.ts — OK (142 lines) — found: JWT validation at L38-52
[TOOL] grep "/api/v1" — OK — 3 matches in 2 files
[TOOL] tsc --noEmit — OK — 0 errors
```

For failures, provide full detail:
```
[TOOL] tsc --noEmit — FAILED — 2 errors:
  src/auth.ts(42): Type 'string' not assignable to type 'number'
  src/db.ts(18): Property 'find' does not exist on type 'Repository'
```

---

## 4. Telemetry Log Format

Maintain a mental log of all tool operations within the current task:

```
## Task: <task-description>
| # | Tool | Intent | Status | Duration | Notes |
|---|------|--------|--------|----------|-------|
| 1 | read_file | Understand auth flow | SUCCESS | 120ms | JWT at L38-52 |
| 2 | grep | Find deprecated API usage | OK | 85ms | 3 matches |
| 3 | shell(tsc) | Verify types | FAILED | 2.1s | 2 errors |
```

---

## 5. Cost Awareness

### 5.1 Tier Classification
- **Free**: file reads, grep, directory listing, local shell commands
- **Low cost**: standard model API calls, simple searches
- **Medium cost**: complex multi-step operations, large file analysis
- **High cost**: image generation, external API calls, deep research agents

### 5.2 Cost Gating
- Free/Low: proceed without announcement
- Medium: announce before execution
- High: announce AND request user confirmation before execution

```
[COST:HIGH] Generating 4 design mockups via image gen — est. $0.16 — Proceed? [Y/n]
```

---

## 6. Anti-Patterns (Forbidden)

- Running tools without stating intent (silent tool calls).
- Swallowing tool failures without reporting.
- Re-running the same failed tool without diagnosing why it failed.
- Making expensive calls without pre-announcement.
- Reporting outcomes in verbose prose when structured format exists.