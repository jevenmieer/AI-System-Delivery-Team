# Bounded Change

- `DELIVERY_PROFILE`: `S0_DIRECT | S1_INCREMENT`
- `CHANGE_ID`:
- `INCREMENT_ID`: `not_required | <id>`
- `CHANGE_STATUS`: `draft | approved_for_implementation | blocked | complete`
- `DIRECT_PARENT`: `<version or artifact path>`
- `STAGE`: `intake | increment_contract | implementation | quality | complete`
- `OWNER`:
- `BLOCKERS`: `none | <items>`

## Scope

- Goal:
- In scope:
- Non-goals:
- Reversible by:

## Contract Deltas

Delete inapplicable subsections after recording the applicability value.

### Design

- `DESIGN_APPLICABILITY`: `required | not_required`
- `OWNER`: `product-ui-design-lead`
- `DESIGN_STATUS`: `draft | needs_feasibility | approved_for_implementation | paused`
- Changed behavior/components:
- Verification obligations:
- `ALLOWED_UI_IMPLEMENTATION_SCOPE`:

### Specialist

- `SPECIALIST_APPLICABILITY`: `required | not_required`
- `OWNER`:
- `SPECIALIST_STATUS`: `investigating | draft | handoff_ready | blocked`
- Changed media/cross-cutting contract:
- Verification obligations:

### Architecture

- `ARCHITECTURE_APPLICABILITY`: `required | not_required`
- `OWNER`: `systems-architect`
- `DECISION_STATUS`: `draft | needs_product_decision | approved_for_implementation`
- Changed invariants/interfaces/budgets:
- Verification obligations:
- `ALLOWED_IMPLEMENTATION_SCOPE`:

## Implementation And Verification

- `OWNER`: `implementation-lead`
- Changed surface:
- Commands/results:
- Artifact ID:
- Deviations:
- Residual risks:

For S1, move completed implementation evidence into the separate implementation/Quality Handoff and keep this section as a link. Independent quality owns the separate quality report.
