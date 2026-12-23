---
name: coreloom-clean-refactor
description: Use when the person ASKS to clean up, modernize or restructure existing custom ABAP without changing what it does ("clean this report", "FORMs into a class", "remove duplicate selects", "make it cloud ready"). Behaviour-preserving passes, release-aware. Not for bug fixes or new behaviour (Change existing) or audit only (coreloom-code-audit).
---
# Behaviour-preserving refactoring on request

Release scope: every release; target syntax and APIs are the connected system's (`coreloom-release-gate`); cloud readiness only on S/4HANA and BTP.
Only on request - every other plan stays under `coreloom-lean-change`. Same outputs, database writes, messages and authorizations after each pass.

## 1. Freeze the behaviour first
1. Read object and callers (`sap_read_source`, `sap_where_used`, `coreloom_knowledge_impact`): entry points, tables read / written, outputs.
2. Baseline: `test_atc` (system variant; readiness goal: ABAP_CLOUD_READINESS after its existence check, `coreloom-abap-coding/references/rule-check-map.md` s3), `test_abap_unit`.
3. Safety net before code moves: green unit tests, or a characterisation test in its own plan, or a golden master (`test_case_plan` / `test_case_run`, incl. empty result and maximum volume). No net: stop, say which is missing.
4. Agree goal, passes and objects with the person. One pass per plan.

## 2. Passes (smallest first; proof = net green + ATC at or below baseline)
| Pass | Change |
|---|---|
| P1 mechanical | obsolete statements to the release's form, pragmas, abaplint quick fixes |
| P2 read once | duplicate and per-row reads merged, reads behind the package's reader (`coreloom-abap-coding/references/reuse-modularization.md` s2); report DB calls before / after |
| P3 FORMs to methods | FORM bodies into methods of a local class (global when shared); events and modules become shells; no global data in the class |
| P4 values | literals to constants; business values to customizing only with the person's yes (customizing request) |
| P5 cloud readiness | unreleased APIs to released successors; level per `coreloom-clean-core-verdict` |
| P6 shared logic | duplicated code into one global class, callers switched one plan each |
Never inside a pass: a bug fix (keep it, report it, separate plan), a feature, renamed DDIC fields, changed RFC / BAPI / OData / public signatures, a changed selection screen without the person's yes.
Move code unchanged first, simplify in the next pass. Full gates every pass (`coreloom-zero-error`); afterwards `coreloom_compare_objects` against the previous version.

## 3. Output
Per pass (`coreloom-evidence-report` layout): objects, the change in one sentence, the proof (tests or golden master, ATC and readiness before / after), bugs found but not fixed, next pass.
