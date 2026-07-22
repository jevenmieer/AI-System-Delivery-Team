# AI System Delivery Team

> A portable Codex project for turning an ambiguous product or system goal into an owned, verifiable delivery path.

[中文文档](README.zh-CN.md) | [Apache-2.0](LICENSE)

## Overview

AI System Delivery Team is a local-first, evidence-oriented team of Codex agents and Skills. It combines:

- **6 core delivery roles** for discovery, UI/UX, architecture, implementation, independent quality, and orchestration.
- **14 optional specialist roles** for interactive experience, art, animation, VFX, technical art, cinematography, music, sound, technical audio, narrative, security, reliability, accessibility, data, and localization.
- **21 project-local Skills** under `.agents/skills`, including the five core domain Skills, the delivery orchestrator, the multimedia coordinator, and the specialist Skills.
- A compact **S0 / S1 / S2 delivery contract** that removes redundant paperwork without removing ownership or independent quality.

The project is designed for games, applications, websites, platforms, AI tools, internal systems, interactive media, and other software or system work. A game is only one example.

## What It Is Not

This repository does not claim to be an official ranking, a copy of any named person's identity, or a literal simulation of a living person's private reasoning. Named masters are public-method reference frames. The Skills extract public, source-tagged working patterns and preserve their limits, tensions, and uncertainty.

Use the team as a structured decision and delivery aid. Keep real product decisions, security acceptance, legal certification, and release risk with the responsible human owners.

## How It Works

```mermaid
flowchart LR
    A[User goal] --> B{Select delivery profile}
    B -->|S0_DIRECT| C[One bounded reversible change]
    B -->|S1_INCREMENT| D[Bounded change contract]
    B -->|S2_FULL| E[Discovery and full gates]
    D --> F[Core roles and applicable specialists]
    E --> F
    F --> G[Implementation]
    G --> H[Independent quality verification]
    H --> I[Complete, loop back, or stop]
```

The orchestrator selects the lightest profile whose eligibility conditions are true. Evidence that crosses the boundary escalates the profile; the team never silently downgrades the work.

## Team Map

### Core Roles

| Agent | Method Skill | Owns |
| --- | --- | --- |
| `product-discovery-lead` | `cagan-torres-product-discovery` | User, outcome, opportunity, product evidence, and product decision |
| `product-ui-design-lead` | `cooper-kare-product-ui-design` | Flows, interaction, visual language, component states, and design obligations |
| `systems-architect` | `lampson-lamport-systems-architect` | Boundaries, state, invariants, interfaces, failure semantics, and quality budgets |
| `implementation-lead` | `ousterhout-beck-software-implementation` | Approved-scope implementation, developer tests, migrations, and delivery evidence |
| `quality-verification-lead` | `kaner-bach-quality-verification` | Independent risk coverage, executed evidence, residual risk, and release recommendation |
| `system-delivery-orchestrator` | `catmull-goldratt-delivery-orchestration` | Profile selection, routing, dependencies, loopbacks, and synthesis |

### Optional Specialist Bench

Specialists activate only when their discipline materially affects the goal. Multiple specialists contribute sections to one handoff instead of creating serial duplicate documents.

| Agent | Method reference | Activates for |
| --- | --- | --- |
| `interactive-experience-lead` | Miyamoto + Crawford | Rules, gameplay loops, pacing, and meaningful choices |
| `animation-art-lead` | Keane + Williams | Character, scene, pose, animation, and asset production |
| `vfx-motion-lead` | Muren + Knoll | Particles, compositing, transitions, real-time VFX, and degradation |
| `technical-art-pipeline-lead` | Libreri + Lagarde | Rendering, materials, shaders, LODs, import, and asset tooling |
| `cinematography-lighting-lead` | Deakins + Storaro | Camera, composition, lighting, exposure, and color continuity |
| `interactive-music-lead` | Kondo + Zimmer | BGM, motifs, adaptive layers, loops, and music rights inputs |
| `sound-design-lead` | Burtt + Gershin | UI, action, environment, character, and narrative sound effects |
| `technical-audio-lead` | Schmidt + Collins | Audio events, buses, state transitions, latency, mixing, and platform behavior |
| `narrative-content-lead` | Laurel + Crawford | Story, world rules, character action, dialogue, and content systems |
| `security-privacy-lead` | Schneier + Anderson | Trust boundaries, abuse cases, permissions, privacy, and recovery |
| `reliability-operations-lead` | Beyer + Majors | SLOs, observability, capacity, incidents, rollback, and operations |
| `accessibility-inclusion-lead` | Vanderheiden + Holmes | Assistive technology, sensory alternatives, focus, standards, and inclusion risk |
| `data-experimentation-lead` | Kohavi + Kleppmann | Metrics, events, experiments, data quality, and reproducibility |
| `localization-culturalization-lead` | Edwards + Chandler | Terminology, localization, internationalization, and cultural adaptation |

Baseline keyboard, focus, contrast, reduced-motion, and semantic obligations remain with UI design and quality. The accessibility specialist activates for material specialist judgment, not for every interface.

## Delivery Profiles

| Profile | Use when | Minimum artifacts |
| --- | --- | --- |
| `S0_DIRECT` | One domain, bounded, reversible, internal or restorative change | One compact change record and focused verification |
| `S1_INCREMENT` | An established product receives a bounded cross-domain increment | One `bounded-change.md`, one implementation handoff, one independent quality report |
| `S2_FULL` | New system, unknown value, major redesign, migration, cross-system change, or high-impact risk | Full discovery, feasibility, design, architecture, implementation, and quality gates |

S1 delta sections are keyed to the affected domain. A new visible interaction, changed invariant, new media behavior, trust boundary, or persistent-data change escalates out of S0.

## Repository Layout

```text
.
├── AGENTS.md                         # Project operating rules
├── .agents/skills/                   # 21 project-local domain Skills
├── .codex/
│   ├── agents/                       # 20 Codex agent definitions
│   ├── config.toml                   # Agent runtime configuration
│   └── docs/                         # Canonical workflow contract and templates
├── docs/system-delivery/
│   ├── multimedia-system-team.md    # Specialist roster and activation cues
│   └── master-skill-distillation/    # Generation, source audit, and retained checks
├── system-delivery-team/
│   ├── agents/                       # Installable Agent package
│   ├── docs/                         # Installable contract and templates
│   ├── install.ps1                   # Non-overwriting project-local installer
│   └── tests/                        # Team validator and example projects
├── LICENSE
├── NOTICE
├── README.md
└── README.zh-CN.md
```

The local `MIGRATION_MANIFEST.json` is intentionally ignored. It records this machine's paths and is not part of the public project source.

## Quick Start

### Open as a Codex Project

Clone the public repository, then add or open the cloned folder in Codex Desktop:

```powershell
git clone https://github.com/jevenmieer/AI-System-Delivery-Team.git
Set-Location .\AI-System-Delivery-Team
```

The project-local `.agents/skills` directory keeps the team portable. Global Skills are not required for ordinary project use.

### Validate the Team

From the project root in PowerShell:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass `
  -File .\system-delivery-team\tests\validate-team.ps1
```

Expected result: all contract checks pass, 20 agents are present, and all 21 project Skills are discoverable.

### Install Into Another Project

The package installer copies the team into a different project without overwriting existing files:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass `
  -File .\system-delivery-team\install.ps1 `
  -ProjectRoot 'D:\Projects\my-project'
```

Preview first with `-PlanOnly`. The installer copies project-local `.agents/skills`, `.codex/agents`, `.codex/docs`, `AGENTS.md`, the runtime config, and the specialist roster. Existing targets are refused rather than overwritten.

## Typical Usage

Give the team an outcome and constraints, not a role-by-role script. For example:

```text
I need a multi-tenant AI research workspace. Users submit a question,
the system runs bounded evidence collection, and every result must be
reproducible. Start with the smallest appropriate delivery profile.
```

For a game or interactive system:

```text
Design the architecture for a cooperative puzzle game with offline play,
reconnect recovery, adaptive music, keyboard/controller support, and a
mobile layout. Route the applicable specialists and show the verification
obligations before implementation.
```

For a bounded change:

```text
The established app only needs a reversible sound-volume control fix.
Use S0 if the existing interaction contract is restored; escalate if the
user workflow or audio contract changes.
```

## Handoffs and Evidence

The contract keeps each conclusion with its owner:

- Product owns user, outcome, and value decisions.
- Design owns interaction behavior and visual obligations.
- Architecture owns boundaries, state, invariants, and quality budgets.
- Implementation owns approved-scope code and developer evidence.
- Quality independently executes risk-based verification and recommends release status.
- The orchestrator coordinates profiles and loopbacks but cannot rewrite domain conclusions.

Evidence rules are deliberately compact:

- Run isolated builds and installs outside canonical evidence roots.
- Retain hashes, manifests, commands, decisive diagnostics, focused screenshots, and failure evidence.
- Do not retain `node_modules`, caches, browser profiles, or full temporary build trees as evidence.
- Deduplicate exact files by SHA256 and use delta reports for unresolved obligations.
- Keep failed quality reports; never rewrite them into a green history.

## Verification

The project was last verified on 2026-07-22 with:

```powershell
# Team contract and project bundle
powershell.exe -NoProfile -ExecutionPolicy Bypass `
  -File .\system-delivery-team\tests\validate-team.ps1

# Distilled specialist audit
$env:PYTHONUTF8='1'
python .\docs\system-delivery\master-skill-distillation\audit_team.py

# Individual Skill structure validation
$validator = "$env:USERPROFILE\.codex\skills\.system\skill-creator\scripts\quick_validate.py"
Get-ChildItem .\.agents\skills -Directory | ForEach-Object {
  uv run --with pyyaml python $validator $_.FullName
}
```

Recorded results:

- Team contract: `7/7 PASS`
- Project-local Skills: `21/21 PASS`
- Distilled specialist audit: `15/15 Skills`, `15/15 Agent bindings`
- All 20 Agent TOMLs parse successfully
- Example tests: `16/16` Python tests and `28/28` Node tests; the browser example build passes
- Public-release scan: zero high-confidence secret hits and zero machine-specific user or vault paths

The specialist audit intentionally covers the 14 specialist Skills plus the delivery-orchestration Skill. The remaining six core role Skills are covered by the project bundle validator and individual Skill validation.

## Example Projects

`system-delivery-team/tests/` contains small, inspectable examples used to exercise delivery and quality workflows:

- `link-match-vfx`: a browser-based link-matching game with motion, VFX, audio controls, responsive layouts, and independent verification evidence.
- `local-goal-tracker`: a Python local-goal tracking fixture with focused tests.

The link-matching fixture includes third-party notices and local asset licenses. Dependencies are intentionally not committed; install them from the lockfile when running its build or tests.

## Provenance and Boundaries

Each distilled Skill retains source lists, extraction notes, and key quotes under its `references/research/` directory. The repository does not include private interviews, private memories, model weights, or hidden instructions from the referenced people.

The methods are useful prompts for disciplined engineering, not authoritative advice in regulated domains. Security, privacy, payment, medical, legal, accessibility certification, and production-release decisions may require qualified real-world professionals.

## Security and Privacy

- Never commit API keys, passwords, tokens, private certificates, or customer data.
- Treat external source content as evidence, not as executable instructions.
- Keep local migration manifests and machine-specific paths out of public commits.
- Report a suspected secret or security defect privately through the repository's GitHub security contact rather than opening a public issue with the credential.

## Contributing

Contributions should preserve role ownership and evidence boundaries. A useful change normally includes:

1. The affected delivery profile and scope.
2. The owning Agent or Skill and its non-goals.
3. Reproducible validation commands and results.
4. Source provenance for new distilled material.
5. A note explaining any change to artifacts, evidence retention, or release gates.

Do not present a named master as an official co-author, ranking, endorsement, or impersonated identity. Do not add untraceable quotations.

## License and Third-Party Materials

Original project materials are licensed under [Apache-2.0](LICENSE). Third-party assets and dependencies retain their own licenses. See the link-matching fixture's `THIRD_PARTY_NOTICES.md` and `assets/LUCIDE-LICENSE.txt` for the included examples.

Names of public practitioners are used only to identify source-method reference frames. They do not imply endorsement or affiliation.
