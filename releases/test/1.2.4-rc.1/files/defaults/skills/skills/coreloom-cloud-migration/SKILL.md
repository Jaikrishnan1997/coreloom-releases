---
name: coreloom-cloud-migration
description: Use when existing classic custom ABAP must be moved up the clean-core levels or toward ABAP for Cloud Development on S/4HANA (2022+) - remediation order D then C then B, retire / adapt / renovate decision per object, released successors, wrapper rules, changelog for SAP objects, switching an object's language version - one behaviour-preserving plan at a time.
---
# Classic ABAP to higher clean-core levels / ABAP Cloud

Source: likweitan/abap-skills@36e4f66 skills/abap-cloud-migration (+ references: migration-checklist.md), skills/atc-cloudification, skills/abap-cloud/references: clean-core-levels.md (MIT), community, not SAP-verified; checked against SAP notes 3578329 / 3565942 as summarised in `coreloom-clean-core-verdict`, adapted for Coreloom.

Release scope: S/4HANA on-premise / private cloud 2022+ (language version per object), 2023 with note 3565942 for the level checks, 2025 FPS01+ with SAP's clean-core variants [check on the system]. Release differences go through `coreloom-release-gate`.
ECC: no levels - the goal there is "upgrade-ready for the S/4 conversion" (`coreloom-s4-readiness-remediation`). Public Cloud: only level A exists; nothing to migrate on-stack.

## Who does what
- Measuring the debt (scores, levels per object, top lists): `coreloom-clean-core-assessment` where installed, else `coreloom-code-audit` group 5. This skill starts from that result.
- Choosing the technique and level for one replacement: `coreloom-clean-core-verdict`.
- Moving code without changing behaviour: `coreloom-clean-refactor` (pass P5 is this skill's work). This skill decides WHAT moves and in which order.

## Rules
1. **Order: D, then C, then B.** Level D (modifications, implicit / source-code-plug-in enhancements, writes to SAP tables, noAPI objects, critical statements, calls of SAP form routines) is removed first; C (reads of SAP tables, internal objects) is minimised; B (classic APIs) is accepted and only watched for a released successor. Never rewrite stable level-B code without a business reason.
2. **Retire before you renovate.** Usage data first (SCMON / SUSG usage statistics, `sap_where_used`, last transports): unused code is a deletion candidate for a person to decide, not a migration item.
3. **One decision per object** - retire / adapt (smallest change to the next level) / renovate on-stack (re-implement in ABAP Cloud, RAP) / renovate side-by-side (BTP) - written in the plan with the reason. Table: `references/remediation-workflow.md` section 2.
4. **Released successor first**, taken from this system's release data (`clean_core_check`, signature card release state, the Cloudification Repository file of this release and FPS) - never from a "latest" list or a forum table. A successor is a candidate until its signature and behaviour are proven equal for this use.
5. **Wrapper only where no successor exists**, in a Standard-ABAP package of its own, one wrapper per wrapped API, its level = the level of what it wraps (classic API B, internal C; around a noAPI object: do not build it). Rules: `references/wrappers-language-version.md` section 1.
6. **Exemptions:** fine-grained, on the wrapper, with a typed reason and a person's approval - never one per call site, proposed by Coreloom, granted by the client's ATC approver. An ATC baseline is only for legacy code nobody will change, and is reported as hidden debt.
7. **Behaviour is frozen first** (`coreloom-clean-refactor` section 1): tests or a golden master before any replacement; a replacement that changes results silently (other rounding, units, buffer, authorization) is worse than the finding.
8. **Language version switch last:** only after `ABAP_CLOUD_READINESS` shows 0 findings for the object and every dependency is released or a released wrapper; a person approves the switch (`references/wrappers-language-version.md` section 2).
9. **Changelog for SAP objects** (internal objects with announced incompatible changes) is read before an upgrade and when level-C usages stay; it raises their priority, it does not make them D.
10. Every replacement is its own plan through the normal gates; a migration never rides along with a bug fix or a feature (`coreloom-lean-change`).

## Read before you act
| You are about to | Read |
|---|---|
| map ATC findings to work items, order the backlog, pick retire / adapt / renovate | `references/remediation-workflow.md` |
| replace a classic statement or API by its cloud form | `coreloom-abap-coding/references/abap-cloud.md` section 2 |
| design a wrapper, release it, handle its authorizations, switch a language version | `references/wrappers-language-version.md` |
| rate an enhancement technique or extension | `coreloom-clean-core-verdict/references/levels-from-sap-notes.md` |
| replace a modification or implicit enhancement by a BAdI | `coreloom-abap-onprem/references/enhancements-classic.md` |

## Output
Per package: objects by decision (retire / adapt / renovate / keep B), D and C items with the replacement and its evidence, wrappers needed with their level, exemptions requested (reason), order of plans, what stays and why. Layout: `coreloom-evidence-report`.
