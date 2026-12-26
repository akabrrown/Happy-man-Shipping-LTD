# GODMODE — Workflow Definitions

> Routing matrix from AGENTS.md Section 3. Each workflow maps user intent to skills and execution strategy.

---

## Workflow: `/godmode-build`

**Trigger:** New feature, software engineering, code implementation
**Skill:** `godmode-software-engineering`

### Stages
1. **Spec** — Define requirements, acceptance criteria, edge cases
2. **Plan** — Architecture decisions, file change map, dependency check
3. **RED** — Write failing tests for each acceptance criterion
4. **GREEN** — Minimal implementation to pass all tests
5. **REFACTOR** — Clean code while maintaining green tests
6. **REVIEW** — Security audit, performance check, anti-slop verification

### Preflight Checks
- [ ] Requirements are unambiguous
- [ ] Affected files identified
- [ ] Test framework available and configured

---

## Workflow: `/godmode-design`

**Trigger:** UI/UX design, page build, visual refactor, component creation
**Skill:** `godmode-ui-ux-anti-slop`

### Stages
1. **Research** — Analyze current UI, identify anti-patterns, gather references
2. **Design System** — Define tokens (colors, spacing, typography, motion)
3. **Wireframe** — Component structure, layout hierarchy, responsive breakpoints
4. **Implement** — Build components with design tokens
5. **Polish** — 5 UI states (Loading, Empty, Error, Success, Offline), micro-interactions
6. **Audit** — Anti-slop check, accessibility, performance

### Preflight Checks
- [ ] Current UI state documented (screenshots if needed)
- [ ] Design constraints identified (framework, existing system)
- [ ] Target devices/breakpoints defined

---

## Workflow: `/godmode-market`

**Trigger:** Technical marketing, CRO, SEO, product launch, growth strategy
**Skill:** `godmode-marketing-growth`

### Stages
1. **Audit** — Current positioning, funnel analysis, competitor landscape
2. **Strategy** — Target audience, value proposition, channel selection
3. **Content** — Copy, landing pages, email sequences, social assets
4. **Optimize** — A/B test hypotheses, CRO improvements, SEO fixes
5. **Launch** — Go-live checklist, monitoring setup, feedback loops

### Preflight Checks
- [ ] Target metrics defined (conversion, traffic, engagement)
- [ ] Analytics/tracking infrastructure confirmed
- [ ] Brand guidelines and tone established

---

## Workflow: `/godmode-research`

**Trigger:** Deep research, academic review, competitive intelligence, technology evaluation
**Skill:** `godmode-deep-research`

### Stages
1. **Scope** — Define research questions, success criteria, depth required
2. **Collect** — Web search, documentation review, source gathering
3. **Analyze** — Synthesize findings, identify patterns, cross-reference
4. **Validate** — Fact-check claims, verify sources, assess confidence
5. **Report** — Structured findings with evidence, recommendations, limitations

### Preflight Checks
- [ ] Research question is specific and answerable
- [ ] Depth/breadth expectations set
- [ ] Output format agreed (brief, detailed report, comparison table)

---

## Stage Execution Workflows

These workflows use direct stage execution without a full pipeline manifest:

| Workflow | Trigger | Skill | Key Focus |
|----------|---------|-------|-----------|
| API Design | API specification, architecture | `godmode-api-design-blueprints` | Contract-first, OpenAPI 3.1 |
| Database | Schema, migrations, ORM | `godmode-database-orm-mastery` | Normalization, indexing, perf |
| Security | Auth, OWASP, hardening | `godmode-auth-security-hardening` | Defense in depth, IDOR prevention |
| MCP | Tool design, agent integration | `godmode-mcp-agent-integration` | Schema design, context optimization |
| Pipeline Prod | Complex multi-step media | `godmode-pipeline-production` | Rule Zero pipeline, stage directors |

---

## Ongoing Disciplines

These apply continuously, not as triggered workflows:

| Discipline | Skill | Application |
|------------|-------|-------------|
| Token Compression | `godmode-token-compression` | Every response |
| Tool Telemetry | `godmode-tool-intent-telemetry` | Every tool call |