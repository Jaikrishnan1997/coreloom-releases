---
name: coreloom-release-gate
description: Use once per session to fix the release line, and for all work on a system that is not S/4HANA 2023 - ECC 6.0 (EHP6-EHP8), other S/4HANA releases, S/4HANA Cloud - or when a statement, table, transaction or API may not exist there. Gives release facts, the write route per object type, what is possible without a route and the syntax level. Not the 2023 ABAP rules (coreloom-abap-onprem).
---
# Release gate (every SAP release Coreloom connects to)

Release scope: all - ECC 6.0 from EHP6 (SAP_BASIS 7.31 SP4), 7.40, 7.50, S/4HANA 1511-2025, Public Cloud / BTP ABAP. Only S/4HANA 2023 is proven (section 7).

This skill decides what changes on any release other than S/4HANA 2023 and wins over `coreloom-abap-onprem` there. Every fact is read from the connected system, once per session, and written into the constraint card.

## 1. Read the release facts (never from the system name)
- `coreloom_systems`: SID, client, client role (dev / test / prod). `clean_core_repository`: S4CORE release when there is one.
- Software components (CVERS, `test_sql_select`): SAP_BASIS release and support package, S4CORE or SAP_APPL, SAP_UI, SAP_GWFND. Below SAP_BASIS 7.40 ADT has no data preview: ask the developer for System > Status > component list and record it as "stated by the developer".
- Kind: S4CORE present = S/4HANA (on-premise or private cloud); SAP_APPL without S4CORE = ECC; neither = plain ABAP system. Public Cloud and BTP ABAP are never guessed from a release: the landscape entry says so.
- Unicode, database (HANA or other), logon language. A non-HANA database rules out every HANA-only feature (AMDP, table functions, CDS with HANA functions).
On S/4HANA 2023 the gate ends here with one release line; sections 2-5 are for every other system.

## 2. Route: how each object type is written here
`chg_capabilities` reads SAP's own ADT discovery and is the only authority. Do not infer the route from the release.
| Object | When ADT has the endpoint | When it has not |
|---|---|---|
| Programs, includes, classes, interfaces, function groups | ADT source write through a change plan | below SAP_BASIS 7.31 SP4 there is no ADT: Coreloom cannot write - say so, stop |
| Domain, data element, structure, table, table type; text elements | ADT endpoints through a change plan | classic helper line (below) when installed; else a build sheet for a person |
| CDS, behaviour definitions, service definitions / bindings | ADT, from the release that has them (matrix) | not available: design with classic means, never emulate |
| Screens, GUI status, classic BAdI, CMOD, search helps, views, lock objects, number ranges, forms, roles, transactions | Coreloom's ZCFGAI helpers, where Health (`coreloom_health`) shows the group installed | a build sheet for a person |
- **ZCFGAI helpers** are written in S/4HANA 2023 syntax and proven there only. On a lower release the install plan's syntax check decides (expect a refusal below SAP_BASIS 7.55). Tools that run through them (form read / render, role read, function-module test data, report run) answer "not available" where the group is missing: report NOT RUN.
- **Classic helper line ZCFGAIC** (dictionary objects and text pools from SAP_BASIS 7.31): its sources exist, but it is not installed on any system and Coreloom cannot call it yet. Use it only when Health shows the classic helpers installed AND `chg_capabilities` lists the route. Until then never name a ZCFGAIC call in a plan.
- **Build sheet for a person** = what is possible when no route exists: the plan covers what ADT can write (programs, classes, function groups); every other object is listed with its full definition (fields, data elements, labels, texts, technical settings) for the developer to create in SE11 / SE38 / SE51 / SE41, and the plan states that it depends on those objects being active first.
A missing helper is never a reason to write another way (no generated upload program, no direct table write). Installing or updating helpers is a plan of its own (`cockpit_wrapper_install_plan`), proposed only when the developer asks for it.

## 3. Syntax level of generated code
Take the level from SAP_BASIS (full table: `references/release-matrix.md`). Rule of thumb: below 7.40 no inline declarations, no constructor expressions, no table expressions; below 7.40 SP05 no host variables and comma lists in SQL and no CDS; CDS views with parameters from SP08 (on HANA only until 7.50);
RAP from 7.54, CDS view entities and strict behaviour definitions from 7.55 (unverified - check the keyword in the system's syntax check).
When unsure, write the older form - it compiles everywhere. The pre-card lint runs at the system's release, so a statement that is too new is refused before the plan card. Never raise the level to make a check pass.
UI5: the UI5 version and the OData version come from the system (SAP_UI, the app's manifest), never from memory. Fiori elements on OData V4 needs RAP; without it the service is OData V2 (SEGW, where SAP_GWFND is installed).

## 4. Data model and process differences (ECC against S/4HANA)
Before naming any table, transaction or API in a design, check its row in the matrix (section C: the usual traps) and then the object itself (`sap_object_info`, `sap_read_definition`). ECC gets the classic object, S/4HANA the released successor; how to check, what not to carry over from S/4HANA and the mass-change lessons: `references/ecc-rules.md`.

## 5. Clean-core level by platform
- ECC: no release contracts and no levels A-D. The verdict is about modification-free techniques (BAdI, enhancement points, customer exits, append structures) and upgrade safety; Coreloom's clean-core gate rates against S/4HANA data, so say that its chips are not a verdict on ECC.
- S/4HANA on-premise / private cloud: levels and release contracts as in `coreloom-clean-core-verdict`; released-object data is per release and FPS - read it from the system, do not carry 2023 names to 2021.
- Public Cloud / BTP ABAP: only released APIs and ABAP for Cloud Development; classic dynpro, classic reports and direct table access to SAP tables do not exist there - state it instead of proposing them.

## 6. What goes on the constraint card
Release line (kind, SAP_BASIS + SP, S4CORE or SAP_APPL, database, Unicode), syntax level, route per object type of the plan, helper groups Health shows with their versions, the build sheet when there is one, and every feature the design needs that this release does not have. A reviewer (`coreloom-reviewer`) rejects a plan whose card has no release line.

## 7. Honest limits
Coreloom's proofs come from S/4HANA 2023. On any other release every route is unproven until its first test run passes there; say "not yet proven on this release" in the plan and prove it with a new object in the client's test package before touching anything real.
