# System Delivery Team Contract

- `CONTRACT_VERSION`: `SDT-CONTRACT-0.3`

## Purpose And Sources

This is the canonical workflow contract for the six core delivery roles. Domain judgment remains in the installed Skills. The optional specialist roster is canonical in `docs/system-delivery/multimedia-system-team.md`; do not duplicate that roster here.

Precedence:

1. This contract owns delivery profiles, gates, status fields and artifact rules.
2. `docs/system-delivery/multimedia-system-team.md` owns specialist names and activation cues.
3. `.codex/agents/*.toml` owns role-specific execution instructions.
4. Installed Skills own domain methods, not pipeline state.

## Core Ownership

| Role | Required Skill | Owns | Must Not Own |
|---|---|---|---|
| `product-discovery-lead` | `$cagan-torres-product-discovery` | User, outcome, opportunity, product evidence and product decision | Architecture, code, release verdict |
| `product-ui-design-lead` | `$cooper-kare-product-ui-design` | Flows, interaction, visual language, component states and design obligations | Product direction, architecture, code, release verdict |
| `systems-architect` | `$lampson-lamport-systems-architect` | Feasibility, boundaries, state, invariants, interfaces and quality budgets | Product value, UI decisions, code, release verdict |
| `implementation-lead` | `$ousterhout-beck-software-implementation` | Approved-scope implementation, developer tests and delivery evidence | Product/design/architecture changes, independent verdict |
| `quality-verification-lead` | `$kaner-bach-quality-verification` | Independent risk coverage, executed evidence, residual risk and release recommendation | Product/design/architecture changes or fixes |
| `system-delivery-orchestrator` | `$catmull-goldratt-delivery-orchestration` when installed | Profile selection, routing, state, dependencies, loopbacks and synthesis | Any domain conclusion |

## Delivery Profiles

The orchestrator records exactly one `DELIVERY_PROFILE` before creating artifacts. Start with the lightest profile whose eligibility conditions are all true. Escalation is allowed at any time; silent downgrade is not.

### S0 Direct Change

Use `DELIVERY_PROFILE: S0_DIRECT` only when all are true:

- the user requested one explicit, bounded outcome;
- one domain owns the change;
- it does not introduce a product choice, new interaction contract, cross-system boundary, persistent-data migration, security/privacy boundary, irreversible operation or external write;
- it restores an existing contract or changes an internal implementation detail;
- the change is locally reversible and has focused verification.

Flow: `INTAKE -> IMPLEMENT -> VERIFY -> COMPLETE`.

Required record: one compact `bounded-change.md` or an equivalent existing issue/change record containing `CHANGE_ID`, scope, non-goals, changed surface, commands/results and residual risks. A new `run-state.md`, product brief, design handoff or architecture handoff is not required. Independent quality is required only when the user asks for complete/independent testing or the implementation owner identifies material release risk.

A new visible control, changed user workflow, new media behavior or changed invariant is not S0; use S1.

### S1 Bounded Increment

Use `DELIVERY_PROFILE: S1_INCREMENT` when all are true:

- an approved or clearly established product direction already exists;
- the increment is bounded and may touch multiple domains;
- it does not require product reselection or materially change irreversible data, trust boundaries, deployment topology or accepted risk;
- affected design, specialist and architecture deltas can be stated without rewriting their full parent handoffs.

Flow: `INTAKE -> INCREMENT_CONTRACT -> IMPLEMENT -> QUALITY -> COMPLETE`.

Required artifacts:

1. One `bounded-change.md` using `.codex/docs/templates/bounded-change.md`, including `INCREMENT_ID`, direct parent versions, stage, owner and blockers. The orchestrator owns the container; domain owners supply keyed sections. Do not edit it concurrently.
2. One implementation/Quality Handoff containing the frozen artifact identity and executed developer checks.
3. One independent quality report. A rerun writes a short delta report that references the prior report and tests only unresolved obligations.

Only applicable delta sections are required. A user-facing behavior change needs an approved design delta. A changed invariant or system boundary needs an approved architecture delta. Material specialist behavior needs `SPECIALIST_STATUS: handoff_ready`.

### S2 Full Delivery

Use `DELIVERY_PROFILE: S2_FULL` for a new system, unknown user/outcome/value, product selection, major workflow redesign, cross-system architecture, migration, high-impact security/privacy, or broad release decision.

Flow:

`INTAKE -> DISCOVERY -> FEASIBILITY -> PRODUCT_DECISION -> EXPERIENCE_DESIGN -> ARCHITECTURE -> IMPLEMENTATION -> QUALITY -> COMPLETE`.

Required artifacts are the full Product Discovery Brief, applicable Design Handoff or headless skip, Architecture Handoff, implementation/Quality Handoff and independent quality report.

## Full Gate Contracts

These fields apply to S2 and to the corresponding S1 delta section when that domain changes.

### Product

- `DECISION_STATUS: discovery | needs_feasibility | approved_for_architecture | paused`
- Approved output includes `PRODUCT_BRIEF_VERSION`, `SELECTED_SOLUTION_ID` and decision evidence.

### Design

- `DESIGN_APPLICABILITY: required | not_required`
- `DESIGN_STATUS: draft | needs_feasibility | approved_for_implementation | paused`
- Approved output includes its own `DESIGN_HANDOFF_VERSION`, affected `FLOW_ID` / `SCREEN_ID` / `COMPONENT_ID`, relevant states, provenance, responsive/accessibility obligations and `ALLOWED_UI_IMPLEMENTATION_SCOPE`.
- `not_required` needs a concrete headless rationale. S0 may reuse an existing user-facing contract only when it restores rather than changes behavior.

### Architecture

- `DECISION_STATUS: draft | needs_product_decision | approved_for_implementation`
- Approved output includes its own `ARCHITECTURE_HANDOFF_VERSION`, affected `INVARIANT_ID` values, interfaces/failure semantics, quality budgets, data/migration constraints, verification obligations and `ALLOWED_IMPLEMENTATION_SCOPE`.

### Implementation

- `IMPLEMENTATION_STATUS: investigating | plan_ready | blocked | ready_for_quality`
- `ready_for_quality` includes the frozen artifact ID, changed surface, environment, migrations, actual command results, known deviations, residual engineering risks and rollback triggers. Omit fields that are genuinely not applicable instead of filling them with prose.

### Quality

- `QUALITY_STATUS: evidence_insufficient | release_recommended | conditional | not_recommended`
- No executed evidence means `evidence_insufficient`.
- `conditional` names every condition, owner, monitoring signal, rollback trigger and accepted residual risk.
- Green developer tests do not replace independent evidence when S1/S2 or explicit complete testing requires it.

### Specialist And Media

Use specialists only when the discipline materially affects the increment. Multiple specialists should contribute sections to one `Media Handoff` instead of creating serial handoffs unless their assets require separate versioning.

- `SPECIALIST_APPLICABILITY: required | not_required`
- `SPECIALIST_STATUS: investigating | draft | handoff_ready | blocked`
- A ready section contains source of truth/provenance, scope/non-goals, interfaces/state/failure semantics, applicable budgets, verification obligations, rights assumptions and open owners.

Baseline keyboard, focus, contrast, reduced-motion and semantic obligations remain in UI design and quality. Activate `accessibility-inclusion-lead` when assistive technology, sensory alternatives, complex focus, formal standards or material inclusion risk needs specialist judgment.

## Metadata Rules

- For S1, `bounded-change.md` is the single source for current profile, stage, active versions and blockers. For S2, `run-state.md` remains the single source for current pipeline state and final artifact identity.
- Each artifact declares only its own ID/version, `CHANGE_ID` or `INCREMENT_ID`, and direct parent reference. Do not repeat the full ancestry in every file.
- Keep current state concise. Store append-only loopbacks in `loopback-log.md`; `run-state.md` links to it.
- The orchestrator may transcribe a domain owner's keyed S1 section verbatim, but may not invent or change the conclusion.
- Preserve failed quality reports. A rerun references them and records only changed evidence and the new verdict.
- When an externally sourced Skill, SOP or knowledge template needs local customization, keep the upstream artifact read-only and edit a local derived copy.
- The derived asset records `UPSTREAM_SOURCE`, `BASE_VERSION`, `LOCAL_HEAD_VERSION` and `SYNC_STATE: synced | diverged`. Set `SYNC_STATE` to `diverged` after any local change.
- A `diverged` asset must not be overwritten by an upstream sync. Review the upstream-to-base and base-to-local differences and resolve conflicts explicitly before synchronization.
- Before promoting a derived asset to a shared or canonical version, pass the applicable quality gates, obtain user approval and retain an explicit rollback target.
- These copy-on-write fields apply only to locally customized external assets. Ordinary S0, S1 and S2 artifacts do not require them.

## Evidence Policy

- Run isolated installs/builds in a temporary directory outside the canonical artifact root.
- Never retain `node_modules`, package caches, browser profiles or full temporary build trees as evidence.
- Retain command/exit logs, environment, lockfile and artifact hashes, file manifests/diffs, decisive diagnostics, focused screenshots and failure evidence.
- Deduplicate exact files by SHA256. Do not recapture unchanged screenshots in a delta rerun.
- Default soft caps are `5 MiB` for S0 and `25 MiB` for S1. S2 records an `EVIDENCE_BUDGET` before broad capture. Exceeding a cap requires a reason in the evidence index.
- Keep a small `evidence/index.md` or structured equivalent listing retained evidence, purpose, size and owner.

## Optional Tracks

- Engineering conflict: when improving one material outcome degrades another, record applicability and use `.codex/docs/templates/engineering-conflict-card.md`. Hard eligibility gates precede optional scoring.
- AI-assisted pilot: when evaluating AI assistance itself, capture a baseline and use `.codex/docs/templates/ai-assisted-pilot-evaluation.md`; `data-experimentation-lead` owns metric semantics.

## Orchestration Rules

1. Select and record S0/S1/S2 before delegating.
2. Route one-domain work directly; use the orchestrator for S1/S2 coordination.
3. Give each role the goal, profile, canonical input, allowed paths, expected status, evidence paths and non-goals.
4. Parallelize independent research and preparation, never concurrent edits to one artifact.
5. Preserve ownership: orchestrators coordinate, domain roles conclude, quality recommends, users accept significant risk.
6. Escalate profile or loop back when evidence crosses the approved boundary.
7. Completion requires applicable gate statuses, frozen artifact identity, executed verification and explicit residual risks.

## Artifact Layouts

```text
# S0
docs/system-delivery/<change>/bounded-change.md   # optional when an existing change record exists

# S1
docs/system-delivery/<increment>/
├── bounded-change.md
├── implementation.md
├── quality.md
├── loopback-log.md             # only when a loopback occurs
└── evidence/index.md

# S2
docs/system-delivery/<goal>/
├── run-state.md
├── 01-product-discovery.md
├── 02-feasibility.md            # when needed
├── 03-design.md
├── 04-architecture.md
├── 05-implementation.md
├── 06-quality-verification.md
├── loopback-log.md              # only when a loopback occurs
└── evidence/index.md
```

Use an existing project convention when it provides equivalent canonical locations.
