# Engineering Conflict Card

Use one card per material conflict. Keep unresolved evidence visible and key the card to the candidate under feasibility. This card structures input for expert judgment; it does not select a product, design, or architecture.

```markdown
ENGINEERING_CONFLICT_CARD_VERSION: ECC-<goal>-<version>
CONFLICT_ID: EC-<stable-id>
SOURCE_CANDIDATE_ID: <DISCOVERY_CANDIDATE_ID or DESIGN_CANDIDATE_ID>
CONFLICT_STATUS: draft | ready_for_feasibility | evidence_insufficient

## Problem Context

- User or business pain:
- Desired outcome:
- Current approach:
- Current cost or failure:
- Affected users, systems, and lifecycle stages:

## Conflict Definition

- Improvement target and measure:
- Expected degradation and measure:
- Conflict type: demand | technical | physical | system_tradeoff
- Affected system boundary:
- Separation dimensions: time | space | direction | condition | responsibility | system_layer
- Hard constraints:
- Relevant INVARIANT_ID / quality budgets:

## Evidence

| Claim | Type | Source / locator | Freshness | Confidence | Owner |
| --- | --- | --- | --- | --- | --- |
| <claim> | fact/assumption/unknown | <path, record, or source> | <date or status> | high/medium/low | <owner> |

## Candidate Routes

| ROUTE_ID | Route dimension | Mechanism | Applies when | Key risks | Evidence | Verification obligation |
| --- | --- | --- | --- | --- | --- | --- |
| ROUTE-01 |  |  |  |  |  |  |

## Hard Eligibility Gates

| ROUTE_ID | Product evidence | Design boundary | Security/privacy/compliance | Invariants/budgets | Verification path | Eligible |
| --- | --- | --- | --- | --- | --- | --- |
| ROUTE-01 | pass/fail/unknown | pass/fail/unknown | pass/fail/unknown | pass/fail/unknown | pass/fail/unknown | yes/no |

## Optional Comparison of Eligible Routes

- Criteria version:
- Local rationale for criteria and weights:
- Comparison result:
- Sensitivity or disagreement:

Do not score an ineligible route. Do not use external example weights as defaults.

## Feasibility Handoff

- Required FEASIBILITY_NOTE keys:
- Verification obligations promoted downstream:
- Open items and owners:
- Evidence that would force a loopback:
```

## Completion Check

- Both the improvement target and expected degradation are measurable or explicitly unknown.
- Current cost and hard constraints are visible.
- Routes are materially different, not wording variants.
- Each route has evidence, risks, and a verification path.
- Failed hard gates remain visible and cannot be outweighed.
- Product, design, architecture, implementation, and quality ownership remains unchanged.
