---
name: coreloom-s4-readiness-remediation
description: Use when custom ABAP carries S/4HANA readiness findings (ECC to S/4HANA conversion or an S/4 upgrade) - simplification items, field length extension (material number, amounts), KONV / MATDOC / ACDOCA / VBUK / credit-management changes, CI_USAGE_OK / CI_FLDEXT_OK pseudo comments - and the finding must really be fixed, not hidden.
---
# S/4HANA readiness findings: fix, don't hide

Source: dozimple-labs/sap-skills@600a8fd skills/s4hana-atc-remediation/SKILL.md + references: patterns.md (Apache-2.0), community, not SAP-verified; adapted for Coreloom. Note numbers are as the upstream and SAP's finding documentation give them - read the note named in the finding itself before acting.

Release scope: custom code on ECC (SAP_BASIS 7.0x-7.50) checked for a target S/4HANA release, and S/4HANA systems checked for a higher target. Release differences go through `coreloom-release-gate`.
The readiness check runs on a check system (remote ATC) with the simplification database content for the target release imported (SYCM) - a Basis step; variant S4HANA_READINESS_<target> [check on the system for the variant name].
Data-model facts per release: `coreloom-release-gate/references/release-matrix.md` (owner of that table).

## Decision order (write down which step decided)
1. **The SAP note of the finding.** It says whether the object is gone (migrate to the alternative), changed incompatibly (adapt) or has no successor (replace or justify). A fix that contradicts the note is wrong even when ATC turns green.
2. **Project precedent.** How the same note was solved in this system (where-used of the simplified object, existing `"#EC CI_USAGE_OK[<note>]` in the area, version history). One consistent pattern beats a slightly better new one; say why when you deviate.
3. **Minimal change** that removes the cause (retype, widen the chain, read the successor).
4. **Suppression** with the note's pseudo comment - only with evidence (measured data, a shared file format, an interface that must not change), a person's approval and the reason in the plan.

## Rules
- **Done = 0 priority 1 and 2 findings of the readiness variant, measured on the whole transport request / object set**, not on one program: ATC of a program does not enter the function groups it calls. Priority 3 may stay.
- **Same variant before and after.** The readiness variant and the default variant do not contain each other.
- **Re-run after every change**: widening one variable moves the truncation to the next MOVE / CONCATENATE where ATC may no longer see it.
- **Adjacent findings are usually one cause** (one narrow declaration filled in several branches): fix the declaration.
- **Include findings** are often reported against the main program with the include's line - look in the includes.
- **Latent is not active.** Many length findings are conformity issues; measure the real maximum before calling it a defect. Measuring uses aggregates only (MAX, COUNT) under `coreloom-data-read-policy` - no values to the AI.
- **Do not migrate only to close a conformity finding** when the migration can change results without an error (missing ledger filter, wrong partner mapping, decimal shift). Compare results before and after on test data.
- **Views move findings, they do not remove them**: wrapping a simplified table in an own view moves the finding to the view, where no pseudo comment fits.
- **DDIC widening of an own table forces a table conversion that travels to production**: plan it with `coreloom-activation/references/ddic-change-planner.md`; the conversion is a person's decision.
- Pseudo comment form: `"#EC CI_USAGE_OK[<note>]` (simplified objects), `"#EC CI_FLDEXT_OK[<note>]` (field length extension); one per statement - split a chained statement; if the line already ends with a comment, split the statement. This is the one place where a pseudo comment, not a pragma, is the SAP-documented form.

## Read before you act
| You are about to | Read |
|---|---|
| fix a field-length (amount, material number) finding or widen an own data element | `references/simplification-patterns.md` s1-2 |
| fix VBTYP / VBUK, KONV, MKPF / MSEG, BSEG / ACDOCA, KNKK, `_LONG` BAPI fields, removed range types | `references/simplification-patterns.md` s3-8 |
| replace an SAP table read by a released view anyway (S/4 target) | `coreloom-cloud-migration` |
| any other ABAP change | `coreloom-abap-coding` and the gates of `coreloom-zero-error` |

## Report per object
Finding and note; deciding step (note / precedent / minimal change / suppression); what changed; ATC before and after with the same variant; data measurement used (aggregate only); open risks.
