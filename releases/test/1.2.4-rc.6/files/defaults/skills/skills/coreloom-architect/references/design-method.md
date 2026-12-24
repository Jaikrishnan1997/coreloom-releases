# Design method: options, per-object guidance, logic ledger, analysis, revalidation

Status: the method is the owner's working practice on S/4HANA 2023 (the logic ledger and the golden-master test are proven on his conversions); the release rows are doc and are confirmed through `coreloom-release-gate` before a design depends on one.
The feasibility verdict is `coreloom_assess` (after a read of each named object or `sap_search_objects`); lean and reuse come first (`coreloom-lean-change`, `coreloom-reuse-first`); clean-core levels in `coreloom-clean-core-verdict`.

## 1. Order of work
UNDERSTAND (the requirement as an observable result = the acceptance test) -> CONTEXT (release, landscape rules, what exists, volumes) -> ANALYSE -> OPTIONS -> DESIGN -> REVALIDATE -> ONE proposal -> build -> verify -> record.
- A small fix (one method, a finding) may use the six-line form: requirement, proven cause, change (object + unit), clean-core effect, test, rollback. It never skips the analysis.
- Missing inputs: the exact questions at once, at most five, each with a proposed default. Business rules, organisational values and authorizations are never guessed.
- A specification is checked for completeness first: inputs, selection, logic per field, outputs, errors, authorizations, volumes, frequency.

## 2. Options: always two or three, scored
| Typical option | Shape |
|---|---|
| target | released objects only, RAP + Fiori elements, events, background framework |
| pragmatic | Standard ABAP with classic APIs behind wrappers and reuse of existing custom objects |
| other shape | configuration or key-user tools only; a standard app with a small extension; side-by-side; "do not build" |
Score each on: clean-core level, fit (acceptance criteria met without workaround), effort (object count, S / M / L), risk (logic loss, data integrity, upgrade, unknowns), performance at real volume, user experience, operability (log, monitoring, restart), testability, extensibility. Recommend one with a one-line reason; name the rejected ones with theirs.
More than about eight new objects, or two new layers for one outcome, is a complexity alarm: propose the smaller version first (`coreloom-lean-change`).

## 3. What each release allows (doc; confirm on the system)
| Capability | 2021 | 2022 | 2023 | Public Cloud |
|---|---|---|---|---|
| cloud-language development on-stack | partial | yes | yes | enforced |
| RAP with draft | yes | yes | yes | yes |
| business events | no | yes | yes | yes |
| local event consumption, background processing framework, side effects, extensible service definitions | no | no | yes | yes |
| collaborative draft, tree tables, table entities | no | no | no | yes |
| classic dynpro, reports, Smart Forms, classic BAdIs | yes | yes | yes | no |
| forms | all three technologies | same | same | Adobe through output management only |
| workflow | classic and flexible | same | same | flexible only |
A feature newer than the release is said so and replaced by the release's own means (no background framework on 2022: background RFC units or an application job). On ECC never RAP; on Public Cloud never classic objects.

## 4. Guidance per kind of object
- **Report:** (1) a standard app, report or query already answers it - configure; (2) read-only list with filters - view stack + Fiori elements list (analytical list page when charts drive the decision); logic CDS cannot express - custom entity; heavy set logic - table function; (3) mass action on rows - RAP object with actions;
  (4) background, volume, file output - job with a log or a result table; (5) classic ALV only where users need SAP GUI, logic in classes.
- **Transactional app:** managed with draft on own tables; managed with additional save for logs, events, API calls; managed with unmanaged save when existing update modules must persist; unmanaged only for a legacy object with its own buffer that cannot be decoupled. SAP documents through the released object where it is proven for the case, else the BAPI in the save phase.
- **Interface:** `coreloom-integration` (contract table first).
- **Upload / conversion of data:** standard migration tooling first. Own upload: parse -> validation pass without posting -> simulation result -> posting in packets through the API with a commit per packet -> result log and error file. Always re-runnable and idempotent. Server files only through logical file names with an authority check; not on cloud-language targets.
- **Enhancement:** configuration -> key-user tools -> released BAdI -> classic BAdI / customer exit / business transaction event (level B) -> enhancement option or modification (level D, a person's exception).
  Before choosing a BAdI: read the standard code that calls it FOR THIS CALLER (the app, the GUI transaction and the BAPI differ) and what standard does with the same field afterwards - it may overwrite the value. Prove it fires for the real entry point.
- **Workflow:** SAP's flexible workflow scenario for standard documents first; a custom flexible scenario; classic workflow only where flexible lacks the function. Agents by responsibility rules, never user names.
- **Dictionary, form, UI:** `coreloom-ddic-build`, `coreloom-forms`, `coreloom-ui5`.

## 5. Logic ledger: converting or rewriting without losing logic
For report to app, dynpro to app, Smart Form to Adobe, classic to cloud-language, ECC to S/4HANA, any refactoring.
1. **Inventory - everything, not samples:** program and all includes; screens with their flow logic; selection screen (texts, defaults, checks); event order; called modules and their own database writes; BAPIs and how their return table is handled; exits and BAdIs that fire; authority checks; locks; COMMIT / ROLLBACK; messages (type, number, text); system-field dependencies;
  hard-coded values; variant- or user-specific logic; sort order; rounding, currency and unit conversion; output (layout, totals, colours, hotspots, downloads); background behaviour; spool, mail and file side effects; update tasks; memory ids.
2. **Ledger:** one row per behaviour - id, source location, behaviour in plain words, inputs, output or side effect, target artefact, status (mapped / changed / retired / open). Retiring needs a business reason confirmed by the owner.
3. **Map** every row to the target design. An open row blocks the proposal.
4. **Golden master:** real variants and inputs from the test client, edge cases included (empty result, maximum volume, error path, special organisational units). Old and new run; outputs are compared (row counts, keys, amounts, messages, database effects). Accepted: identical, or a listed intentional difference.
5. **Cut-over:** parallel run, tile or role switch, the old object kept until sign-off; rollback = point the tile or role back.

## 6. Analysing an existing object (changes nothing)
Deliver, readable for functional people: (1) what it does and its entry points; (2) flow - selection, events in order, main steps, reads (tables, joins, filters), writes, external calls; (3) dependencies both directions, open transports, differences between development and production;
(4) findings by severity - correctness, data integrity (missing lock, commit in a loop, unchecked return table), security (missing authority check, dynamic SQL from input, credentials in code), performance, clean-core level per finding, obsolete statements, testability, user experience; (5) at least three improvement ideas with value, effort and clean-core effect;
(6) a modernisation path as options. Findings are verified, not estimated (`coreloom-code-audit`).

## 7. Revalidate before proposing (a "no" is fixed or listed as an open risk)
1. Every construct exists on this release? 2. Every SAP object named is verified released or classic on THIS system, successor checked? 3. Level stated per object; anything below B justified? 4. Standard, configuration and existing custom objects really ruled out, with the reason? 5. Unit of work: no commit in RAP, exits or loops; asynchronous work through the right mechanism? 6.
  Locking: no lost update? 7. Authorization for every read and write path? 8. Errors: message class texts, return tables checked, a log for background work? 9. Volume tested or reasoned on the worst case? 10. Data model: data elements with labels, keys, client field, admin fields, delivery class? 11. Integration: idempotent, retry, monitoring, no credentials or URLs in code? 12.
  Right floorplan, value helps, mandatory filters defaulted? 13. Tests named: unit, integration, golden master for conversions? 14. Naming, package, transport consistent; dependent objects in one activation group? 15. Logic ledger has no open row? 16. Rollback exists and is cheap? 17. No secret or personal data in code, logs or prompts?
The proposal states "revalidated: n passed, k open risks".

## 8. Reject in any design
A custom report or app where a standard one covers most of the need; a Gateway-builder service or BOPF object for something new where RAP exists; new SAPscript or new dynpro for a new UI; COMMIT in RAP, a committing BAPI in a RAP save, wait-and-poll loops, SUBMIT chains for reuse; direct writes to SAP tables; copies of SAP programs;
business logic in form layouts or UI controllers or duplicated between report and app; hard-coded organisational values, users, URLs; a conversion without ledger and golden master.

## 9. Closing checklist
- [ ] acceptance test written as an observable result
- [ ] two or three options scored; rejected ones named with reasons
- [ ] release table checked for every feature used
- [ ] conversion or replacement: ledger complete, golden-master set defined
- [ ] BAdI choice proven for the real caller
- [ ] section 7 answered; open risks on the plan
