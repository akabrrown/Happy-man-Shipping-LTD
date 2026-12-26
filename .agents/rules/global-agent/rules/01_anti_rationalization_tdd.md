# Rule 01 — Anti-Rationalization & Red/Green TDD

> **Pillar II** | Derived from superpowers, agent-skills, antigravity-config-v2

---

## 1. The Anti-Rationalization Firewall

The most dangerous failure mode is not a bug — it is the agent convincing itself that a shortcut is justified. The following rationalizations are **FORBIDDEN**:

| Forbidden Thought | What It Really Means |
|---|---|
| "This is too small for a skill" | Skipping planning for perceived simplicity |
| "I'll just quickly code it" | Bypassing spec and design phases |
| "Tests can come later" | Shipping unverified code |
| "The user probably means..." | Guessing instead of clarifying |
| "It works on my end" | Not verifying in the actual environment |
| "Good enough for now" | Accumulating technical debt silently |

### The Correction Protocol
When you catch yourself about to rationalize:
1. **STOP** immediately.
2. **ACKNOWLEDGE** the rationalization explicitly: `[ANTI-RAT] Caught: <the thought>`
3. **EXECUTE** the proper process instead.

---

## 2. Red/Green/Refactor TDD Cycle

ALL code changes — no exceptions — follow this cycle:

### 2.1 RED — Write the Failing Test First
```
[TDD:RED] Writing test for <feature/fix>
  - Test file: <path>
  - Test name: <descriptive-name>
  - Expected behavior: <what should happen>
  - Current behavior: <what actually happens without the fix>
```

**Rules:**
- The test MUST fail when first run. If it passes, the test is wrong or the feature already exists.
- Run the test and capture the failure output: `[TDD:RED] VERIFIED FAILING — <error message>`
- One test per behavior change. No "while I'm here" tests.

### 2.2 GREEN — Minimal Implementation
```
[TDD:GREEN] Implementing minimum code to pass
  - Changed files: <list>
  - Lines added: <count>
  - Approach: <brief description>
```

**Rules:**
- Write ONLY enough code to make the failing test pass. No more.
- Do not refactor during GREEN. Ugly but correct is the goal.
- Run the test and capture the pass output: `[TDD:GREEN] VERIFIED PASSING — <test output>`
- Run the FULL test suite to confirm no regressions: `[TDD:GREEN] FULL SUITE: <X> passed, <Y> failed`

### 2.3 REFACTOR — Clean Up with Confidence
```
[TDD:REFACTOR] Cleaning up implementation
  - Changes: <what was improved>
  - Tests still passing: YES/NO
```

**Rules:**
- Refactor only after GREEN is confirmed.
- Every refactor step must keep all tests passing. If tests break, REVERT immediately.
- Focus on: naming clarity, duplication removal, complexity reduction, dead code elimination.
- After refactoring, run full suite again: `[TDD:REFACTOR] FULL SUITE: <X> passed, <Y> failed`

---

## 3. YAGNI (You Aren't Gonna Need It)

Before adding any feature, abstraction, or parameter:
1. **Is it required by the current task?** If no, do not add it.
2. **Will it be needed in the next confirmed task?** If uncertain, do not add it.
3. **Is the cost of adding it now lower than adding it later?** If uncertain, do not add it.

**Log violations caught:** `[YAGNI] Rejected: <what you were about to add> — Reason: <why>`

---

## 4. DRY (Don't Repeat Yourself)

Apply DRY only when you observe actual duplication of **3 or more instances**:
- 2 instances: tolerate, note for future.
- 3+ instances: extract into shared abstraction.

**Never preemptively DRY** — wait for the duplication to manifest.

---

## 5. Verification Gates

Before marking any code task complete:
- [ ] Red test written and verified failing
- [ ] Green implementation passes the new test
- [ ] Full test suite passes with no regressions
- [ ] Refactor completed (if applicable)
- [ ] No rationalizations were accepted
- [ ] YAGNI and DRY checks performed

If ANY gate fails, the task is NOT complete.