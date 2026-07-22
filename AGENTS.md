# System Delivery Team Instructions

This workspace uses six core delivery roles and an optional specialist bench. Use the smallest delivery profile that preserves the required ownership and evidence.

## Canonical Sources

- Workflow profiles, gates and artifact rules: `.codex/docs/system-delivery-team.md`.
- Core role execution: `.codex/agents/*.toml`.
- Optional specialist roster and activation: `docs/system-delivery/multimedia-system-team.md` when present.
- Domain methods: `.agents/skills/<skill-name>/SKILL.md`.
- Project agent runtime: `.codex/config.toml`.

Do not restate these sources in new project documents. When they conflict, the workflow contract owns pipeline rules and the installed Skill owns domain method.

## Delivery Profiles

- `S0_DIRECT`: one bounded, reversible domain change that restores an existing contract or changes internals. Use one compact change record and focused verification.
- `S1_INCREMENT`: an existing product receives a bounded design, specialist or architecture increment. Use one bounded-change contract, one implementation handoff and one independent quality report.
- `S2_FULL`: a new system, unknown product direction, major redesign, cross-system change, migration or high-impact risk. Use the full canonical pipeline.

Select the profile before creating artifacts. Escalate when evidence crosses the boundary; never silently downgrade.

## Routing

- Route a single-domain request directly to its core or specialist owner.
- Route S1/S2 work spanning roles through `system-delivery-orchestrator`.
- Activate specialists only when their discipline materially affects the work. Multiple specialists share one Media Handoff unless separate asset versioning is necessary.
- Baseline accessibility belongs in UI design and quality; use the accessibility specialist for material assistive-technology, sensory-alternative, complex-focus or standards risk.

## Operating Rules

- Inspect real files, code, tests, configuration and runtime evidence before changing a live system.
- Use explicit assumptions when reversible; ask only for decisions that materially change scope, architecture, irreversible data, security or accepted risk.
- Preserve role ownership and required status fields. No agent may silently rewrite another domain's conclusion.
- Never let agents edit the same canonical artifact concurrently.
- Keep `run-state.md` current and concise; write loopback history to `loopback-log.md`.
- Run isolated builds outside canonical evidence directories. Retain hashes, manifests, logs and decisive screenshots, not `node_modules`, caches or duplicate captures.
- Independent quality remains required for S1/S2 and whenever the user requests complete testing.
- Product tradeoffs, external writes, destructive actions and acceptance of significant residual risk remain user decisions.
- Do not commit, push, deploy, purchase, delete or expose credentials unless explicitly requested.
