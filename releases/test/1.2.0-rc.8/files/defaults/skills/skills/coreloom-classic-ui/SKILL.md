---
name: coreloom-classic-ui
description: Use when building, changing or reviewing a classic report, module pool or function group with screens - selection screens, text elements, dynpro flow logic, GUI status, ALV, tab strips - on ECC or S/4HANA on-premise. Gives the program layout, text-pool rule, OK-code contract, ALV and screen rules and the checks that prove the UI works. Not for Fiori / UI5 apps or print forms.
---
# Classic UI programs (reports, dynpros, ALV)

Release scope: ECC 6.0 from EHP6 and S/4HANA on-premise / private cloud; not Public Cloud. Per release: section 6, `coreloom-release-gate`.

## 1. Program layout
- One main program that holds only the REPORT statement, the INCLUDE statements and the event blocks (INITIALIZATION, AT SELECTION-SCREEN, START-OF-SELECTION, END-OF-SELECTION). Event blocks never live in an include and contain one call each; no empty event block.
- Includes by role, declared before use: global types and data (TOP), selection screen, local classes, PBO modules, PAI modules, routines. Global data only in TOP; everything else is local to its method or routine.
- Follow what the client already does. Read one comparable program of the same package first (`sap_read_source`) and keep its include naming, class split and message class.
- Presentation and data stay apart: one unit reads and computes (no screen access), one shows. New logic goes into local or global classes with ABAP Unit; routines only where the surrounding program is procedural.
- The SELECT that fills a list, an ALV or a table read by index has ORDER BY (key fields or PRIMARY KEY): without it ATC DEFAULT on 7.58 reports P3 "result of SELECT without ORDER BY" on the ALV call and on READ TABLE ... INDEX (live test, twice).
- Messages come from a message class; no literal message texts.
- Allowed in: screens, popups, GUI controls and frontend services only in a dialog run (`sy-batch` initial); in a job messages go to the job log (type E / A end it); WRITE lists only in classic list reports. Table: `coreloom-abap-coding` `classic-patterns.md` section 2.

## 2. Text elements - all four kinds, two languages
| Kind | What | Needed when |
|---|---|---|
| R | program title | always |
| S | one per PARAMETERS / SELECT-OPTIONS name (also inside blocks) | always - a missing row shows the technical name on the screen |
| I | text symbols used in the code | whenever the source uses one |
| H | list headings | classic lists only |
No literal reaches the user: column headings, titles, frame texts and popups use text symbols or dictionary labels. Write every text in the program's original language AND in English.
Route: the plan's text step where ADT has the text element endpoint (`chg_capabilities`). Where it has not: the texts are a build sheet for the developer (SE38 > Text elements), unless Health shows the classic helpers installed (ZCFGAIC_TEXTPOOL_PUT; `coreloom-release-gate` section 2). After activation read the pool back and count: R = 1, S = number of selection fields, I = number of symbols used.

Templates: interactive report (hotspot, AT LINE-SELECTION), one complete text pool, transaction code - `coreloom-object-templates`.

## 3. Screens: the OK-code contract
1. One variable of the system function-code type in TOP for the whole program.
2. Every screen's OK-code element carries that variable's name. An unnamed element sends the code to the system field only.
3. PAI branches on a local copy of the variable and clears the variable first. Reading the system function-code field in PAI is a defect: a popup or a control event overwrites it.
Flow logic holds module calls only; modules hold one call each. Exit commands (back, exit, cancel) are type E in the GUI status and handled in an AT EXIT-COMMAND module so they work with mandatory fields empty.
Tab strips: one subscreen area per strip, the active tab kept in the program; local paging unless a tab is expensive to fill. Field checks go in FIELD / CHAIN statements, not in one big module.
Screens and GUI statuses are written by the plan's screen and status steps (helpers ZCFGAI_DYNPRO_PUT / ZCFGAI_CUA_PUT) where Health shows the ZCFGAI group; read the current state first and change only what the request names. Where the group is missing (it needs S/4HANA 2023 syntax): screens and statuses are a build sheet for the developer (SE51 / SE41), the code is still written by plan.

## 4. ALV
- Field catalog from the dictionary structure of the output table, then adjust single columns; never a hand-built catalog with literal headings. So the output structure is a dictionary structure typed per `coreloom-ddic-build`.
- Read-only lists: the SALV model. Editable grids, own toolbar functions or cell styles: the grid control in a docking or custom container; one container and grid instance per screen, created once in PBO.
- Layout variants on (save per user, default allowed), key columns fixed, totals only on amount / quantity columns with their reference fields in the catalog, technical keys hidden, optimal column width.
- Editable grids: check changed data in the data-changed event, write through the same class as the rest of the program, refresh with stable row and column.
- Large selections: restrict on the selection screen (mandatory or defaulted ranges), select only displayed columns, no SELECT inside a loop over the output table.

## 5. Proof before the reviewer sees it
- Activation covers the main program AND every include, screen and status; afterwards no object of the program is inactive (`package_check` or the plan's own check). "Activated" for the main program alone proves nothing.
- Syntax and ATC as in `coreloom-atc-repair-loop`; ABAP Unit for the computing unit (`test_abap_unit`).
- Text counts as in section 2; every screen's OK-code element named; every status has the three exit functions.
- One run by a person in the development client with real selection values: the report states what must be looked at (selection screen labels, one popup path, one layout save).

## 6. Releases
The rules above hold from SAP_BASIS 7.31; write the code at the system's syntax level (below 7.40: no inline declarations, no `NEW`, the SALV model and the grid control exist). On S/4HANA a new SAP GUI report or transaction needs a clean-core verdict first (`coreloom-clean-core-verdict`: level B); on Public Cloud it is not possible - say so.

## 7. Depth
ALV beyond the template (SALV colours, totals, popups; editable grid events; trees, splitters), selection-screen events and F4, dynpro and table-control details, background rules: `references/alv-screens.md` - read before the first grid, tree or selection-screen event of a task.
