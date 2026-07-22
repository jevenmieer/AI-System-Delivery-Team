# AI-Assisted Pilot Baseline And Evaluation

Create this artifact before assisted work starts. Measure decision and delivery effects, not output volume alone. The `data-experimentation-lead` owns metric semantics and evidence quality; the relevant domain owner still judges candidate validity.

```markdown
PILOT_EVALUATION_VERSION: AIP-<goal>-<version>
PILOT_ID: AI-PILOT-<stable-id>
PILOT_STATUS: baseline_draft | running | review_ready | continue | change | stop

## Decision Context

- Goal and workflow stage:
- AI-assisted step:
- Existing workflow being compared:
- Unit of comparison:
- Baseline period or comparable prior cases:
- Domain owner:
- Data/experiment owner:
- Review condition:

## Hypothesis And Boundaries

- Falsifiable hypothesis:
- Expected mechanism:
- In scope:
- Out of scope:
- Known confounders:
- Privacy, security, licensing, and data-use constraints:

## Metric Contract

| METRIC_ID | Dimension | Semantic definition | Baseline | Target or decision threshold | Data source | Collection timing | Missing-data rule | Owner |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| M-01 | efficiency |  |  |  |  |  |  |  |
| M-02 | decision_quality |  |  |  |  |  |  |  |
| M-03 | risk_discovery |  |  |  |  |  |  |  |
| M-04 | economic_value |  |  |  |  |  |  |  |
| M-05 | reusable_assets |  |  |  |  |  |  |  |

## Candidate Funnel

| Measure | Definition | Baseline | Assisted result | Evidence |
| --- | --- | --- | --- | --- |
| Generated candidates | Produced but not yet judged |  |  |  |
| Valid candidates | Passed domain-owner review |  |  |  |
| Verification-ready candidates | Have constraints, evidence, risks, and executable verification |  |  |  |

Generated count is not a success metric by itself. Prefer conversion to valid and verification-ready candidates.

## Guardrails

| GUARDRAIL_ID | Failure or harm | Signal | Stop/loopback rule | Owner |
| --- | --- | --- | --- | --- |
| G-01 | scope or contract drift |  |  |  |
| G-02 | unsupported or stale evidence |  |  |  |
| G-03 | security/privacy/licensing breach |  |  |  |
| G-04 | added rework or review burden |  |  |  |

## Economic Measurement

- Cost baseline and source:
- Assisted workflow cost and source:
- Attribution assumptions:
- Time window:
- Quantifiable benefit:
- Non-financial benefit:
- ROI calculation, only if inputs are credible:

## Predeclared Decision Rule

- Continue when:
- Change when:
- Stop when:
- Remove or roll back the assisted step by:

## Review

- Actual results and evidence paths:
- Data quality and missing evidence:
- Confounders and alternative explanations:
- Domain-owner judgment:
- Data/experiment judgment:
- Decision and owner:
- Knowledge assets retained:
```

## Completion Check

- Baseline exists before assisted work begins, or the lack of a credible baseline is explicit.
- Every metric has a semantic definition and data source.
- Candidate states are not conflated.
- Guardrails and stop rules are predeclared.
- Financial ROI is omitted when cost or attribution is not credible.
- Quality status remains an independent release decision.
