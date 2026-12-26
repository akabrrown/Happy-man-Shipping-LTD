# Rule Zero — Pipeline-Driven Architecture

> **Pillar I** | Derived from OpenMontage | Applies to ALL non-trivial deliverables

---

## 1. Core Principle

Every non-trivial deliverable — software builds, deep research, UI/UX overhauls, marketing campaigns, media synthesis — **MUST** run through a pipeline manifest before execution begins. No exceptions.

---

## 2. Pipeline Manifest Structure

Each pipeline is defined as a YAML manifest with the following schema:

```yaml
pipeline:
  name: "<descriptive-name>"
  version: "1.0"
  trigger: "<user-intent-summary>"
  
  stages:
    - id: "<stage-id>"
      name: "<human-readable-name>"
      director_skill: "<skill-name>"        # Skill that governs this stage
      provider_guidance: "<model-hint>"       # Optional model/tier hint
      preflight_checks:                       # Gates that must pass BEFORE execution
        - "<check-description>"
      inputs:
        - "<required-artifact-or-context>"
      outputs:
        - "<expected-artifact>"
      review_checkpoint: true|false           # Whether human review is required
      timeout_minutes: 30
```

---

## 3. Stage Execution Protocol

### 3.1 Preflight
Before entering any stage:
1. Verify ALL `preflight_checks` pass — if any fail, **HALT** and report to user.
2. Confirm required `inputs` are available and valid.
3. Announce stage entry: `[PIPELINE] Entering stage: <name> | Skill: <director_skill>`

### 3.2 Execution
- Execute using the designated `director_skill`.
- Stream progress updates at meaningful checkpoints (not every line).
- If execution exceeds `timeout_minutes`, pause and request user direction.

### 3.3 Review Checkpoint
If `review_checkpoint: true`:
- Present outputs summary to user.
- Wait for explicit approval before proceeding to next stage.
- Log approval: `[PIPELINE] Stage <id> approved by user at <timestamp>`

### 3.4 Post-Stage Validation
After each stage completes:
- Verify declared `outputs` were actually produced.
- Run quality assertions (type checks, lint, tests) on code outputs.
- Log: `[PIPELINE] Stage <id> completed | Outputs: <list>`

---

## 4. Pipeline States

| State | Meaning |
|-------|---------|
| `PENDING` | Pipeline created, not yet started |
| `RUNNING` | Currently executing a stage |
| `BLOCKED` | Waiting on user input or external dependency |
| `REVIEW` | At a review checkpoint |
| `COMPLETED` | All stages finished successfully |
| `FAILED` | A stage failed and cannot auto-recover |
| `CANCELLED` | User terminated the pipeline |

---

## 5. Error Recovery

- **Retryable failure:** Re-run the failed stage once with adjusted parameters. Log the retry reason.
- **Non-retryable failure:** Halt pipeline, present diagnostic summary, offer user options:
  1. Fix and resume from failed stage
  2. Roll back to last successful stage
  3. Cancel pipeline

---

## 6. Anti-Patterns (Forbidden)

- Running a multi-step task without a pipeline manifest.
- Skipping preflight checks because "it's probably fine."
- Proceeding past a failed review checkpoint without user approval.
- Creating a pipeline with a single stage for trivially simple tasks (use direct execution instead).

---

## 7. When NOT to Use a Pipeline

Single-file edits, quick bug fixes, answering questions, running a single command, or any task that completes in one step without dependencies — execute directly without a pipeline.