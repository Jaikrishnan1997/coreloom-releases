---
name: coreloom-ddic-build
description: Use whenever a plan or design creates or changes dictionary objects (domains, data elements, structures, tables, table types) on any release. Home of the field-typing order, label / client-field / naming rules, build order and the route without ADT dictionary endpoints (ECC).
---
# Dictionary build (all releases)

Release scope: all releases; only the write route differs (section 4, `coreloom-release-gate`).

Every field's design is fixed before the plan card, with evidence: a wrong type spreads to every program using it.

## 1. Type every field in this order - stop at the first that fits
1. **The SAP data element the business object already uses** - read the leading SAP table (`sap_read_definition`): same domain, conversion exit, search help, labels.
2. **An existing customer data element** with the same meaning, not just length (`sap_search_objects`, `coreloom_knowledge_search`).
3. **A new customer data element** on an existing domain when the type fits but the label differs.
4. **A new domain + data element** only for a type or value list that does not exist yet.
Never: a built-in type in a table / structure field, a field typed by another table's field, a data element reused only for its length. Quantity, amount, date, time, leading-zero numbers, status and flags get a data element whose domain carries the semantics (unit / currency reference, conversion exit, fixed values).

## 2. Rules that hold for every object
- Client field: first key of a client-dependent table, named CLIENT, data element MANDT. No field named after a reserved word or SAP system field.
- Every data element: description, heading, all three field labels; every domain value a text; every table / structure a description. Missing labels block.
- Amounts name their currency field, quantities their unit field (reference table + field). Keys first, no gaps.
- Tables: delivery, data class, size, enhancement category, buffering - with reasons. A table users maintain: its maintenance in the same plan (TMG; ABAP Cloud: BC maintenance object).
- Names follow the client's naming policy (constraint card); numbered names: read the highest number first, never reuse a name in any state.
- Text tables, foreign keys, search helps follow the neighbouring SAP tables' pattern; name the model table.

**Rows of a new customizing table**. When the requirement names the values:
- short fixed list only developers change: domain fixed values. On-prem classic packages: DDCDS_CUSTOMER_DOMAIN_VALUE_T returned 0 rows for an active Z domain and DD07T is not released - use a code / text table until test_sql_select proves the view returns rows;
- list users maintain: the table (C / E) with its maintenance (TMG) AND its rows in the same plan: assessment object { kind: "table_rows", name: <table>, action: "create" }, plan step tableRows { table, request (customizing), language, rows } (helper ZCFGAI_ROWS_PUT; the card lists them). Never defer the rows.

Table source and header annotations, delivery classes, technical settings, name rules (table 16, field 30, no `_` at position 2-3 of a table / structure), SAP domain lookup, reserved words: `references/ddic-reference.md` - read it before the first table or field name.

## 3. Order of work
Bottom-up: domains, data elements, structures, tables, table types, then their users (`coreloom-dependency-build` owns layers and activation groups). One group per layer; a failed layer stops the plan.
Before changing an existing table / structure: where-used and impact (`sap_where_used`, `coreloom_knowledge_impact`), rows (`test_sql_select` COUNT), compatibility. A conversion or possible data loss is the developer's decision on the card - never automatic.

## 4. Route
- **ADT has dictionary endpoints** (S/4HANA 2023+; `chg_capabilities`): dictionary steps as in `coreloom-activation`.
- **ADT has none** (ECC, older S/4HANA; `coreloom-release-gate` section 2):
  - **Classic helpers not installed (every system today):** Coreloom writes no dictionary object there: deliver a build sheet (per object in build order: fields, data element, domain, labels, reference fields, technical settings) for SE11; the plan holds only what ADT writes, needs those objects active first, then reads each back (`sap_read_definition`) against the sheet.
  - **Health shows the classic helpers (ZCFGAIC) installed and `chg_capabilities` lists the route:** one step per object, test run first: ZCFGAIC_DOMA_PUT / _DTEL_PUT / _TABL_PUT / _TTYP_PUT save inactive (SAP's field names);
    ZCFGAIC_DDIC_ACTIVATE bottom-up (0 active, 4 read warnings, 8 not active: ask for the SE11 log, no blind retry); read back with ZCFGAIC_DDIC_GET. Unproven until its first test run on a release.
- Three failed activations of one object = stop (`coreloom-ams-orchestrator`). No other write route is ever proposed.

## 5. Evidence on the plan card
Per field: name, data element, its source (rule 1-4) and the object read. Per table: key, technical settings with reasons, row estimate, who writes it. Per changed object: users, conversion yes / no.

## 6. Not done here
Deleting fields or objects, conversions (SE14), pool / cluster tables, appends on SAP tables without a clean-core verdict (`coreloom-clean-core-verdict`), changing SAP's dictionary objects.
Templates for structures (include, append), table types, search helps, lock objects, number range objects, dictionary views: skill `coreloom-object-templates` - read the kind's file before the plan.
Maintenance dialogs (route, generation, events, text tables, calls, transport of entries, logging): `references/maintenance-dialogs.md` - read before planning SM30 maintenance, a text table or a change log.
