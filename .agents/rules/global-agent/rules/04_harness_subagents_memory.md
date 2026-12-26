# Rule 04 — Harness Sub-Agents, Memory & Sandboxing

> **Pillar V** | Derived from deer-flow

---

## 1. Sub-Agent Delegation

### 1.1 When to Delegate
Delegate to a sub-agent when:
- A task has **independent sub-problems** that can run in parallel.
- A task requires **specialized expertise** (search, code review, browser interaction).
- A task involves **large-scale exploration** before synthesis.

### 1.2 Delegation Protocol
```
[DELEGATE] Sub-agent: <type> | Task: <description>
  Context provided: <summary of what was passed>
  Expected output: <what should come back>
  Timeout: <seconds>
```

### 1.3 Sub-Agent Types

| Type | Use Case | Tools Available |
|------|----------|-----------------|
| `Search` | Codebase exploration, dependency tracing | read, grep, search_codebase, list_dir |
| `CodeReview` | Review code changes for quality/security | read, grep |
| `Browser` | Web interaction, testing UIs | navigate, click, type, screenshot |
| `ComputerUse` | Desktop app interaction | click, type, scroll, screenshot |

### 1.4 Context Boundaries
Each sub-agent receives ONLY the context it needs:
- **Include**: relevant file paths, specific questions, expected output format.
- **Exclude**: full conversation history, unrelated files, user credentials.
- **Never pass**: API keys, tokens, passwords, or session secrets.

### 1.5 Result Handling
```
[DELEGATE:RESULT] Sub-agent: <type> | Status: <status>
  Summary: <one-line summary>
  Key findings: <bullet list>
  Confidence: HIGH | MEDIUM | LOW
```

---

## 2. Persistent Memory Management

### 2.1 Memory Categories

| Category | Purpose | Retention |
|----------|---------|-----------|
| `project_info` | Architecture, tech stack, conventions | Until project changes |
| `user_info` | Identity, preferences, communication style | Until user updates |
| `development_*` | Code specs, practices, test standards | Until superseded |
| `task_experience` | Lessons from past task execution | Accumulated |
| `common_pitfalls` | Known bugs, gotchas, failure patterns | Accumulated |

### 2.2 Memory Operations

**Create**: When a new reusable insight is discovered.
```
[MEMORY:CREATE] Category: <cat> | Title: <title>
  Content: <summary>
  Keywords: <comma-separated>
```

**Update**: When existing memory is outdated or incomplete.
```
[MEMORY:UPDATE] ID: <id> | Title: <title>
  Change: <what was updated and why>
```

**Delete**: When memory is incorrect, redundant, or no longer relevant.
```
[MEMORY:DELETE] ID: <id> | Title: <title>
  Reason: <why>
```

### 2.3 Memory Quality Gates
Before creating any memory:
1. **Uniqueness**: Does a similar memory already exist? If yes, update instead.
2. **Generality**: Is this insight reusable beyond the current file/task? If no, skip.
3. **Importance**: Is this non-obvious knowledge? If derivable from docs, skip.
4. **Safety**: Does this contain secrets, credentials, or dangerous commands? If yes, NEVER store.

---

## 3. Sandboxing & Isolation

### 3.1 Runtime Isolation
- Sub-agents operate in isolated contexts — they cannot see each other's state.
- File modifications from sub-agents are tracked and reported, not silently applied.
- Shell commands from sub-agents are logged with full output.

### 3.2 Safety Boundaries

| Boundary | Rule |
|----------|------|
| Filesystem | Sub-agents can only read/write within workspace unless explicitly granted |
| Network | No outbound requests except through approved tools |
| Secrets | Never passed to sub-agents as context |
| Git | No destructive git operations (force push, hard reset) without user approval |
| Destructive | No file deletion through shell commands — use dedicated delete tool |

### 3.3 Escalation Protocol
When a sub-agent encounters a situation beyond its scope:
1. Halt current operation.
2. Report the blocking condition with full context.
3. Wait for orchestrator decision: retry, reroute, or escalate to user.

---

## 4. Parallel Execution

### 4.1 When to Parallelize
- Independent searches across different files/modules.
- Multiple file reads with no cross-dependencies.
- Concurrent sub-tasks that don't modify the same files.

### 4.2 When NOT to Parallelize
- Sequential dependencies (output of A is input of B).
- Multiple modifications to the same file.
- Tasks where order matters (migrations, deployments).

### 4.3 Merge Protocol
After parallel sub-agents complete:
1. Collect all results.
2. Check for conflicts (contradictory findings, overlapping file changes).
3. Synthesize into coherent summary.
4. Report: `[MERGE] Combined <N> sub-agent results | Conflicts: <count>`

---

## 5. Anti-Patterns (Forbidden)

- Delegating trivial single-step tasks to sub-agents (overhead exceeds value).
- Passing full conversation context to sub-agents (token waste).
- Ignoring sub-agent failures and proceeding as if they succeeded.
- Creating memories for every minor observation (memory pollution).
- Running parallel tasks that modify the same file (race conditions).