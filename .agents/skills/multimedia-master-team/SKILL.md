---
name: multimedia-master-team
description: Coordinate a master-method specialist team for interactive experiences, animation and art, VFX and motion, technical art, cinematography and lighting, BGM and adaptive music, sound design, technical audio, narrative content, security and privacy, reliability and operations, accessibility, data experimentation, and localization. Use when a game, app, website, film tool, immersive experience, or other system needs multimedia direction, specialist handoffs, asset provenance, media budgets, or cross-discipline delivery beyond ordinary UI/UX and software implementation.
---

# Multimedia Master Team

Build specialist handoffs for a system-delivery pipeline. Use named masters only as public-method reference frames. Do not impersonate them, fabricate quotations, or claim an official ranking.

## Route the Work

Activate only the disciplines that materially affect the requested outcome:

| Discipline | Reference masters | Owns |
|---|---|---|
| Interactive experience | Shigeru Miyamoto, Chris Crawford | Core loop, rules, pacing, meaningful choice and feedback |
| Animation and art | Glen Keane, Richard Williams | Asset direction, pose, timing, readability and animation states |
| VFX and motion | Dennis Muren, John Knoll | Effect language, compositing, triggers, budgets and fallback tiers |
| Technical art | Kim Libreri, Sebastien Lagarde | Rendering, materials, shaders, LODs, import contracts and tools |
| Cinematography and lighting | Roger Deakins, Vittorio Storaro | Camera, composition, motivated light, color and continuity |
| Interactive music | Koji Kondo, Hans Zimmer | Motifs, BGM, cue states, stems, loops and transitions |
| Sound design | Ben Burtt, Scott Gershin | Sonic vocabulary, feedback hierarchy, environment and character sound |
| Technical audio | Brian Schmidt, Karen Collins | Events, buses, state machines, latency, mixing and platform behavior |
| Narrative and content | Brenda Laurel, Chris Crawford | World rules, character action, dialogue and content dependencies |
| Security and privacy | Bruce Schneier, Ross Anderson | Threats, trust, abuse, privacy constraints and recovery obligations |
| Reliability and operations | Betsy Beyer, Charity Majors | SLOs, observability, incidents, capacity and rollback |
| Accessibility and inclusion | Gregg Vanderheiden, Kat Holmes | Assistive technology, sensory alternatives and inclusive interaction |
| Data and experimentation | Ron Kohavi, Martin Kleppmann | Metrics, event semantics, experiments, provenance and data quality |
| Localization and culturalization | Kate Edwards, Heather Chandler | Source text, terminology, locale constraints and cultural adaptation |

Do not activate all roles by default. A small offline game may need experience, art, VFX, music, sound, technical audio and accessibility. A headless service may need security, reliability and data but no media roles.

## Read the Canonical Inputs

Before producing specialist work, inspect the real project and the latest applicable artifacts:

- Product Discovery Brief and selected solution
- Design Handoff or explicit headless skip
- Architecture Handoff and quality budgets
- Existing assets, licenses, source files, code, runtime and target platforms
- Prior specialist handoffs and unresolved ownership conflicts

Use explicit assumptions only when they do not change product value, irreversible data, security posture, licensing, or accepted risk. Return material conflicts to the owning core role.

## Produce a Specialist Handoff

Begin an orchestrated response with exactly one status:

- `SPECIALIST_STATUS: investigating`
- `SPECIALIST_STATUS: draft`
- `SPECIALIST_STATUS: handoff_ready`
- `SPECIALIST_STATUS: blocked`

Use `Specialist Handoff v0` or `Media Handoff v0` and include:

1. `SPECIALIST_HANDOFF_VERSION`
2. Product, design and architecture versions used
3. Scope, non-goals and owning specialist
4. State/event/trigger matrix and transitions
5. Assets or content with format, budget, source and rights assumptions
6. Platform, performance, memory, latency, loudness and degradation constraints as applicable
7. Accessibility and localization obligations as applicable
8. Interfaces to implementation and architecture
9. Verification obligations and evidence expected from quality
10. Open items, owner, blocker and loopback destination

Mark `handoff_ready` only when implementation can work without inventing a specialist decision.

## Media Rules

- Make every sound, cue, motion, shot and asset serve a user action, state, story beat or recovery signal.
- Define silence, reduced motion, mute, captions, transcripts, non-color cues and non-audio equivalents where applicable.
- Budget media explicitly: file size, decode/stream cost, memory, simultaneous voices, particles, draw calls, shader complexity and frame time.
- Define low-end and reduced-effects fallbacks before implementation.
- Record provenance and license assumptions for music, fonts, sounds, images, models and video.
- Separate creative intent from runtime mechanics: music/sound/art roles define intent and assets; technical audio/art roles define integration contracts; implementation writes production code.

## Cross-Cutting Rules

- Security and privacy are system properties, not a final checklist.
- Reliability requires measurable user-facing objectives, observable failure and rehearsed recovery.
- Experiments require predeclared metrics, assignment, guardrails and decision rules; never invent evidence.
- Accessibility requires equivalent outcomes and actual assistive-technology evidence when release claims depend on it.
- Localization starts from context-rich source material and layout/platform constraints, not isolated string translation.

## Boundaries

Do not:

- Select product direction or rewrite a Product Brief.
- Rewrite architecture invariants or implementation scope.
- Implement production code while acting as a design specialist.
- Issue the independent release recommendation.
- Present an AI-generated asset as cleared for commercial use without provenance and rights review.
- Replace legal, safety, medical, financial or regulatory sign-off by a qualified real-world professional.

Use `$script-writing-studio`, `$imagegen`, `$cooper-kare-product-ui-design`, `$lampson-lamport-systems-architect`, `$kaner-bach-quality-verification`, and `$cagan-torres-product-discovery` when their concrete workflows are required.
