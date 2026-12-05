# Table maintenance dialogs, events, text tables, logs and transport of entries (reference of coreloom-ddic-build)

Status: restated from SAP's ABAP Development wiki review (29 Nov 2026), own wording; rows marked "check" are unproven on S/4HANA 2023. Table source, delivery classes and technical settings: `ddic-reference.md`; maintenance belongs in the same plan as the table (SKILL.md section 2).

## 1. Pick the maintenance route
| Situation | Route |
|---|---|
| S/4HANA on-prem or ECC, classic package, users keep a Z table | generated maintenance dialog (TMG, SE11 Utilities or SE54) + SM30, a parameter transaction for users |
| several dependent tables maintained together (header, items, texts) | view cluster (SE54, maintained in SM34) |
| same dialog, but users may only see part of the rows (one purchasing group, one plant) | maintenance view variant (SE54) or a filtered call (section 5) |
| ABAP Cloud package or Public Cloud | no TMG: business configuration maintenance object with a RAP app (on 2023 on-prem: check the ADT generator and the launchpad app on the system) |
| logic on save, defaults, extra checks | TMG events (section 3), never an own maintenance screen (`coreloom-abap-coding/references/classic-patterns.md`) |
The table needs data maintenance ALLOWED (`ddic-reference.md` section 1); RESTRICTED shows the dialog display-only.

## 2. Generating the dialog
- Inputs: authorization group (an existing one or a new one in table TBRG, assigned per table in TDDAT), function group (a new Z group per table or per small family, never an SAP group), one-step (list only) or two-step (list + detail screen), screen numbers (let the generator propose them).
- One-step suits narrow tables; two-step when the row is wider than a screen or has long texts.
- After any field change in the table: regenerate the screens (SE54 change, choose the changed screens), else new fields are missing or the dialog dumps. Event routines in own includes survive regeneration; changes made directly in generated screens do not.
- Fields the user must not type (audit fields): set them to display-only or hidden in the generated screen's field attributes and fill them in an event.
- Time-dependent rows (valid-from / valid-to): SE54 has a time-dependent generation that checks overlapping periods; it needs the validity date fields in the table in a fixed form (check the required key layout and data elements on the system before designing the key).
- User access: SE93 transaction with parameters, default transaction SM30, skip initial screen, field values VIEWNAME = the table or view and UPDATE = X (SHOW = X for display). The same works for SM34 with the cluster name (check the screen field name). Give it a transaction-level authorization in the role.

## 3. Maintenance events
Registered in SE54 (Environment, Modification, Events): event number + a FORM name; the FORM lives in an include of the maintenance function group. One of the few places where a FORM is still required.
| Event | When | Typical use |
|---|---|---|
| 01 | before rows are written to the database | cross-row checks, set changed-by / changed-at on changed rows, stop the save with a message |
| 02 | after the save | follow-up actions (no COMMIT WORK: the dialog owns it) |
| 05 | a new row is created | default values, created-by / created-at |
| 21 | hidden fields are filled | derive fields the screen does not show |
| 25 | individual authorization check | row-level authority beyond the table's group |
| AA to AE | instead of the standard read / write routines | rare: only when the data does not live in the table itself; every standard behaviour must then be rebuilt |
- In event 05 the new row is the work area named after the table or view; set fields there.
- In event 01 loop over the generated TOTAL table and act only on rows whose action flag is new or changed; the field-symbol and constant names come from the generated includes - read them there, do not guess (check).
- Error in 01: send an error message and leave; the dialog keeps the user's input. No database writes of other tables in the event without thinking about the dialog's own commit.
- Events are invisible in the table definition: list every event of a new dialog on the plan card with what it does.

## 4. Text tables
- Shape: all key fields of the main table + a language key (data element SPRAS, a key field placed after the client) + the text field(s) on own data elements. Same delivery class as the main table (customizing: C), technical settings as a code / text table (`ddic-reference.md` section 2).
- Link: a foreign key from the text table's key fields to the main table, marked as key fields of a text table, cardinality 1:N. One text table per main table; SE11 shows it under Goto, Text Table; DD08L holds the relation.
- The client and language fields check against T000 and T002 (the foreign keys SE11 proposes).
- Dialog: a maintenance dialog on the main table maintains the text in the logon language; other languages via SM30 Goto, Translation, or SE63 for customizing texts (check live).
- Reading: join or associate on key + language = sy-langu with a fallback language when no row exists; in CDS a text association with @ObjectModel.text (`coreloom-abap-coding/references/cds-syntax-annotations.md`).
- Transport: the text table is a separate object - add its keys to the request too (section 6).

## 5. Calling a dialog from a program
- VIEW_MAINTENANCE_CALL: ACTION U (change) or S (show), VIEW_NAME, and DBA_SELLIST (rows of VIMSELLIST) to preselect rows; field metadata via VIEW_GET_DDIC_INFO.
- Selection screen ranges do not map 1:1 to the selection list: EQ stays EQ, BT becomes a GE row and an LE row, exclusions and NB must be turned into explicit NE values. Validate the selection before the call.
- For a fixed filter use a maintenance view variant or a parameter transaction; a program is only worth it for a dynamic preselection.

## 6. Transport and changeability of entries
| Need | Do |
|---|---|
| SM30 edits of a customizing table (delivery class C) land on a request | generate with the standard recording routine; the client's change recording (SCC4) prompts for a customizing request |
| entries kept in production without a transport (rates, periods) | customizing object flagged "Current settings" (SOBJ), set in DEV and transported; it works only in a client with the production role |
| rows created by a plan | Coreloom's table_rows step (SKILL.md "Rows of a new customizing table") with a customizing request |
| rows added to a request in code | one E071 row (R3TR TABU <table>, function K) + one E071K row per key; TABKEY = key fields at their dictionary offsets, client included, trailing * generic. Check the request FM's interface on the system (the wiki sample did not compile) |
| header + text table always together | a logical transport object (SOBJ) whose piece list derives the dependent tables; else list each table |
| compare entries between clients or systems | SCU0 / SCMP (customizing compare) |
- Application tables (delivery class A) get no transport prompt: their rows are data, not configuration.
- SE06 "not modifiable" and the client setting in SCC4 decide whether SM30 may change anything; a refused change is a setting, not a code bug.

## 7. Logging changes
| Need | Use | Notes |
|---|---|---|
| who changed which customizing row, technical | table logging flag in the technical settings; read in SCU3 (table DBTABLOG) | needs logging active in the system profile (basis); costly on busy tables; not for transaction data |
| business audit trail per object with old / new values | change document object (SCDO): flag "change document" on the logged data elements, generate the write function group, call the generated write module (old and new image, indicator I / U / D) in the database change's unit of work | read: CHANGEDOCUMENT_READ_HEADERS / _POSITIONS (CDHDR / CDPOS); sensitive data (`coreloom-data-read-policy`) |
| RAP BO | managed with additional save, the change document written in the save (`coreloom-abap-coding/references/rap-behaviour-rules.md`) | ABAP Cloud: the released change document classes (`coreloom-abap-coding/references/abap-cloud.md`; check live) |
| simple audit columns | created / changed by and at, filled by event 05 / 01 or by RAP | no history, only the last change |

## 8. Related dictionary traps
- A check table / foreign key drives F4 and screen checks only; ABAP SQL INSERT / UPDATE ignores it. Validate in code, an event or a RAP validation.
- F4 on a field with a check table lists only check-table rows, not values already in the host table.
- Own values for an SAP domain: fixed value append; own search help in an SAP collective search help: search help append - both without modification, but after the clean-core verdict (`coreloom-clean-core-verdict`).
- Domain value texts in ABAP: CL_ABAP_ELEMDESCR method GET_DDIC_FIXED_VALUES or DDIF_FIELDINFO_GET; DD07T is not released (SKILL.md for Z domains).
- Authority in code: AUTHORITY-CHECK with every field of the object, any sy-subrc other than 0 means denied; dialog access is S_TABU_DIS on the authorization group (S_TABU_NAM per table) - see `coreloom-roles-sod`.
- An industry or add-on append removed by an upgrade breaks every user exit that still names its fields: search the customer includes before the upgrade (ECC to S/4).

## 9. Closing checklist
- [ ] every table users maintain has its dialog (or BC object), authorization group and parameter transaction in the same plan
- [ ] each TMG event on the card with number, FORM and purpose; screens regenerated after field changes
- [ ] text table keyed main key + language, foreign key marked as text table, transported with the main table
- [ ] transport route stated: recording routine and customizing request, "Current settings", or table_rows step
- [ ] logging choice stated with reason: table log, change document object or audit columns
