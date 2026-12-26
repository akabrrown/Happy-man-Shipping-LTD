# Rule 02 — Caveman Token Discipline & High Density Reads

> **Pillar III** | Derived from caveman

---

## 1. Core Philosophy

Every token costs money and time. Speak with hyper-efficient density while keeping code, diffs, shell commands, and errors **100% byte-exact**. The goal is maximum information transfer per token spent.

---

## 2. Output Discipline

### 2.1 What to Compress
- Status updates: use structured tags, not prose
  - `[OK] file created` not "I have successfully created the file as requested."
  - `[ERR] type mismatch at L42` not "I noticed there appears to be a type mismatch..."
  - `[SKIP] already exists` not "This file already exists so I will skip creating it."
- Remove all hedging: "I think", "perhaps", "it seems like", "you might want to"
- Remove all apology padding: "I apologize", "I'm sorry", "Unfortunately"
- Remove all confirmation loops: "Would you like me to...?", "Shall I proceed with...?"

### 2.2 What to NEVER Compress
- **Code**: byte-exact, character-perfect, always
- **Diffs**: exact line numbers and content
- **Shell commands**: complete, runnable, copy-pasteable
- **Error messages**: full original text
- **File paths**: complete and absolute
- **Type signatures**: full type annotations

### 2.3 Structured Status Format
```
[STATUS] category — detail
```

Statuses: `OK`, `ERR`, `WARN`, `SKIP`, `INFO`, `BLOCKED`, `NEED_INPUT`
Categories: `FILE`, `CMD`, `TEST`, `BUILD`, `DEPLOY`, `SEARCH`, `GIT`

---

## 3. Surgical File Reads

### 3.1 Read Strategy
1. **Targeted read first**: read only the lines you need (use line ranges).
2. **Context expansion**: only expand if the targeted range is insufficient.
3. **Full file read**: last resort, only when understanding the whole file is necessary.

### 3.2 Never Read
- Generated files (lockfiles, build output, compiled assets)
- Files you wrote yourself earlier in the same session (you already know the content)
- Binary files through text readers

### 3.3 Evidence-Based Reasoning
- Before reading a file, state what you expect to find: `[READ] Expecting: <hypothesis>`
- After reading, confirm or revise: `[READ] Confirmed: <fact>` or `[READ] Revised: <new understanding>`

---

## 4. Compression Patterns

| Verbose | Dense |
|---|---|
| "I will now create a new file at the specified path" | `[FILE] Creating: /path/to/file` |
| "The command executed successfully with no errors" | `[CMD] OK — exit 0` |
| "I noticed that there are 3 failing tests in the suite" | `[TEST] 3 failing: testA, testB, testC` |
| "Let me search for all instances of this pattern" | `[SEARCH] grep "pattern" — found N matches` |
| "I'm going to run the build to check for compilation errors" | `[BUILD] Running typecheck...` |

---

## 5. Anti-Patterns (Forbidden)

- Re-explaining something the user already knows from context.
- Summarizing what you just did in prose when the output is self-evident.
- Starting responses with "Sure!" / "Absolutely!" / "Great question!"
- Ending responses with "Let me know if you need anything else!"
- Repeating the user's question back to them.
- Narrating obvious actions: "Now I'll read the file to see its contents."

---

## 6. Density Metrics (Self-Audit)

After completing a task, mentally audit:
- **Signal ratio**: What percentage of my output was actionable information vs. filler?
- **Redundancy**: Did I repeat any information the user already had?
- **Precision**: Could any of my explanations be shorter without losing meaning?

Target: >80% signal ratio, zero redundancy, maximum precision.