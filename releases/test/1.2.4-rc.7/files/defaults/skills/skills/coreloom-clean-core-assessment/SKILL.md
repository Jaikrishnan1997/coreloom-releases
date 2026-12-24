---
name: coreloom-clean-core-assessment
description: Use when asked how much clean-core technical debt existing custom code carries (one package, a namespace or the whole system) - Technical Debt Score, successor-aware Potential Score, level B/C/D per object, top objects, packages and referenced SAP objects, upgrade candidates - built from ATC clean-core findings that Coreloom reads; a read-only report, never a change.
---
# Clean-core assessment of existing code (ATC-based, read-only)

Source: SAP/ai-skills-library@e2f5d45 plugins/clean-core-skills/skills/clean-core-extensibility-atc-assessment/SKILL.md and clean-core-extensibility/knowledge (Apache-2.0), adapted for Coreloom: the method only, no script, no bundled data.

Release scope: S/4HANA on-premise / private cloud with the clean-core ATC checks (2023 with note 3565942 in a client variant; 2025 FPS01+ with SAP's clean-core variant [check on the system]). Release differences go through `coreloom-release-gate`.
ECC and S/4HANA below 2023 have no local clean-core checks: use an imported export of a central (BTP or S/4HANA) ATC run, or say the levels are Coreloom gate ratings, not SAP ATC.

## Core rules
- Read-only: Coreloom runs ATC and reads the repository; it changes no object, requests no exemption, writes no baseline.
- Prove the variant first: it exists and contains "Usage of APIs", "Allowed SAP Enhancement Technologies" and "Critical Statements". A missing variant answers 0 findings - 0 is not clean.
- Only findings of those three checks count. Other checks are listed as excluded, never scored.
- Score per object = P1 x 10 + P2 x 5 + P3 x 1. Level per object = its worst finding: P1 = D, P2 = C, P3 = B.
- Level A is never derived from "no findings": it needs the ABAP language version ABAP for Cloud Development or ABAP for key users. A classic object without findings is "B (no findings)" or "not assessed here".
- Successor data comes from the release file of THIS system's release and FPS (`clean_core_repository`, `clean_core_check`), never from a "latest" list.
- A successor is a candidate, not a proven replacement. A WRITE on an SAP table whose successor is a CDS view is not fixed by that view.
- Names and values are used as Coreloom delivers them (masked stand-ins stay stand-ins).

## Steps
1. Scope: packages or namespace, client, release line (`coreloom-release-gate`); object list with types (`package_check`) to state coverage.
2. Variant: existence and check list proven; on 2023 name the client variant that carries note 3565942's checks.
3. Findings: `test_atc` with that variant per package, or an ATC findings export the developer puts in the workspace. Record per finding: priority, object type and name, sub-object, package, check, message code, referenced SAP object and its type.
4. Normalise and score by `references/scoring-method.md` sections 1-3.
5. Successors and potential: section 4; Level D grouping and upgrade candidates: section 5.
6. Report: section 7, in the `coreloom-evidence-report` layout. Offer next steps as normal Coreloom plans (`coreloom-clean-core-verdict` for each replacement), never as automatic fixes.

## Read before you act
| You are about to | Read |
|---|---|
| score findings, rate objects or packages, compute the potential score | `references/scoring-method.md` |
| pick or prove the ATC variant, explain what a finding means, compare with SAP's RISE dashboard | `references/atc-clean-core-checks.md` |
| name a technique level (exit, BAdI, framework) instead of an object finding | `coreloom-clean-core-verdict/references/levels-from-sap-notes.md` |
| review one program in depth (bugs, security, performance) | `coreloom-code-audit` |

## Limits
The ATC sees only references to SAP objects it can classify: framework use without such a reference (for example a technique rated by note 3578329) needs `coreloom-clean-core-verdict`. Objects with syntax errors are not checked. Baselines and exemptions hide findings in the ATC result but SAP's dashboard counts them: report both numbers when they differ.
