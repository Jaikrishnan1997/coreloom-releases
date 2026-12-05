# Dictionary reference: table source, settings, limits, reserved words (reference of coreloom-ddic-build)

Status: **proven** = seen on S/4HANA 2023 (7.58); **doc** = a public source of section 6; **unverified** = from memory. Rules stay in the skill; this file is what to type and the limits.

## 1. Table source (S/4HANA systems whose ADT has dictionary endpoints; on ECC a build sheet)
<!-- file: zxx_tol.tabl -->
```ddl
@EndUserText.label : 'Tolerance per plant'
@AbapCatalog.enhancement.category : #NOT_EXTENSIBLE
@AbapCatalog.tableCategory : #TRANSPARENT
@AbapCatalog.deliveryClass : #C
@AbapCatalog.dataMaintenance : #ALLOWED
define table zxx_tol {
  key client   : mandt not null;
  key werks    : werks_d not null;
  @Semantics.quantity.unitOfMeasure : 'zxx_tol.meins'
  tol_qty      : menge_d;
  meins        : meins;
  @Semantics.amount.currencyCode : 'zxx_tol.waers'
  tol_value    : netwr;
  waers        : waers;
  changed_by   : abp_lastchange_user;
  changed_at   : abp_lastchange_tstmpl;
}
```
| Line | Rule | Status |
|---|---|---|
| label | at most 60 characters in the table source; 40 in a CDS view label | proven (40 in views); doc |
| enhancement category | NOT_EXTENSIBLE, EXTENSIBLE_CHARACTER, EXTENSIBLE_CHARACTER_NUMERIC or EXTENSIBLE_ANY - never "not classified" (activation warning, ATC). Customer fields to come or a RAP draft table: EXTENSIBLE_ANY | doc |
| table category | TRANSPARENT (GLOBAL_TEMPORARY only for a temporary table) | doc |
| delivery class | A application data; C customizing (client-specific, transported); L temporary; G customizing protected against SAP updates; E control table; S / W system - never for customer tables | doc |
| data maintenance | RESTRICTED (default: display only), ALLOWED, NOT_ALLOWED - ALLOWED only for customizing tables that need it | doc |
| key fields | first, no gaps, all `not null`; the client field first | proven |
| field type | a data element (never a built-in type; the engine's gate refuses `abap.` types except for the client) | proven (gate) |
| amount / quantity | the annotation above the field names `table.field` of its currency / unit field in lower case | proven |
| include | `include zxx_structure;` or with a group name; a suffix makes changes incompatible | doc |
The source holds no data class, size, buffering, index or foreign key screen check. Domains and data elements have no source form on 7.58: the plan gives them as properties.

## 2. Technical settings (a separate object - on the plan as `technicalSettings` of the table)
| Setting | Values | Choose |
|---|---|---|
| data class | APPL0 master data, APPL1 transaction data, APPL2 organisation and customizing | by content; SAP creates a new table with APPL0 when the plan says nothing (proven) |
| size category | 0 to 9: expected rows, 0 the smallest | from the row estimate on the plan; it only sizes the first extent |
| buffering | not allowed / allowed but off / on: single records, generic (key fields), full | only small, rarely changed customizing read by key; never transaction, RAP or draft tables; never joined in ABAP SQL (a CDS value help / text association is fine) |
| small code / text table (delivery class C or G) | data class APPL2, size category 0, buffering on - full | unless large or changed often (else ATC Table Attributes Check: buffering initial for class C / APPL2). Coreloom fills what a plan leaves out for a new C / G table; another choice goes in `technicalSettings` with the reason. |
| logging | not in the plan's settings object | the developer sets it when change logging is needed |
The settings are written after the table source and activated with it; read them back ("a table without technical settings" is an ATC finding).

## 3. Names and lengths
| Object or text | Limit | Status and source |
|---|---|---|
| database table name | 16 characters | doc: keyword documentation "Database Tables" (7.51); the engine's plan refuses longer names |
| table field name | 30 characters on 7.40 and later (classic 16, raised by a correction for 7.02 / 7.31 / 7.40) | doc; SAP's RAP tables on 7.58 have 21-character fields (proven). Keep 16 if a classic-stack tool or release reads it |
| structure component, CDS element, view entity, class, interface, data element, domain, table type, method, function module | 30 characters | doc |
| draft table name | 16 (it is a database table); its fields are the view's element names | proven |
| RAP element name | 30, no reserved word (section 4) | proven (lesson) |
| data element labels | short 10, medium 20, long 40, heading 55; description 60 | proven (plan schema) |
| domain fixed value | 10 characters; text 60 | proven (plan schema) |
| message short text | 73 characters; a message variable 50 | proven |
| selection text | 30 characters; text symbol: its declared length | proven |
| service binding name | 26 characters | doc |
| CDS `@EndUserText.label`; table / structure short description | 40; 60 | proven: 7.58 activation "length (44) too long. Type must be String(40)"; the gate refuses longer labels before the card |
A name that exists in any state (active, inactive, deleted but in a transport) is taken: read first.

**Underscore rule (structures and database tables only).** SAP refuses `_` at position 2 or 3:
"Underscore not permitted at 2nd or 3rd position" (proven on 7.58, 13 Nov, `ZS_XXT_LINE`). Use letters there (`ZXX_REQ_HDR`, `ZSXXT_LINE`); the gate refuses such a name before the card. Data elements, domains, table types, classes and CDS names may have it.

**SAP domains and data elements exist (field typing, rule 1-3 of the skill).** A data element on an SAP domain, a domain value table, a table / structure field on an SAP data element: the referenced name must exist in SAP with that KIND. 
A data element name is not its domain name - data element MBLNR is on domain BELNR, ESART on BSART; there is no domain MBLNR or ESART (proven: 7.58 activation "No active domain MBLNR available"). 
Read the SAP data element first (`sap_read_definition` data_element) and take its domain; the gate refuses a name SAP does not have ("domain MBLNR not found; the SAP data element MBLNR uses domain BELNR"). An unanswered lookup is "not checked" - never a pass.

**DATS / TIMS on a built-in type** carry their length (8 / 6) in the source, or SAP corrects it with a warning "Number of positions is corrected to 8" (proven on 7.58).

## 4. Reserved words
A field or element named after a database or dictionary keyword is refused at activation ("... is a reserved word"). The system's own list is table TRESE: check a candidate there before proposing it (one keyed read).
- Refused by Coreloom's gate before the card: SELECT, FROM, WHERE, ORDER, GROUP, BY, HAVING, TABLE, KEY, INTO, UNION, JOIN, AND, OR, NOT, NULL, AS, ON, IN, IS, LIKE, BETWEEN, DATA, TYPE, VALUE, DEFAULT, LOOP, CASE, WHEN, END, INDEX, DISTINCT, ALL, ANY, EXISTS, UPDATE, DELETE, INSERT, MODIFY.
- 7.58 lessons (activation stopped or was at risk): MODULE, FORMAT, LEVEL, ORDER, STATUS as table fields; a RAP element LineNo (its draft field LINENO).
- Avoid as well (typical database keywords, unverified per word - check TRESE): DATE, TIME, TIMESTAMP, USER, NUMBER, SIZE, MODE, OPTION, ROW, ROWS, COUNT, SUM, MIN, MAX, CHECK, COMMENT, START, RANGE, SESSION, CURRENT, RESOURCE, ACCESS, FILE, LOCK, UID, VIEW, SET, VALUES.
- Never an SAP system field name (SY fields such as DATUM, UNAME, SUBRC, TABIX, INDEX) and never CLIENT for anything but the client field.
Safe: a compound name with a meaning prefix (REQ_STATUS, APPL_MODULE; element RequestStatus), or SAP's own name of the same meaning (WERKS, MATNR) with its data element.

## 5. Closing checklist
- [ ] table source carries all five header annotations; enhancement category classified; delivery class fits the content
- [ ] `technicalSettings` on the plan for every new table, with the row estimate behind the size; a code / text table (delivery class C / G): APPL2, size 0, fully buffered
- [ ] a code / text table whose values the requirement names (status N / A / R ...): the rows are planned with the table (see SKILL.md "Rows of a new customizing table")
- [ ] every name within its limit; no name taken; no reserved word (gate list, lessons, TRESE); no `_` at position 2 / 3 of a structure or table name
- [ ] every SAP domain / data element referenced read live (data element name is not its domain name)
- [ ] amounts and quantities reference their currency / unit field
- [ ] after activation: definition and settings read back and compared with the plan

## 6. Sources (read 2026-11-12)
- ABAP keyword documentation 7.51 "Database Tables": table names at most 16 characters - https://help.sap.com/doc/abapdocu_751_index_htm/7.51/en-US/abenddic_database_tables.htm
- ABAP keyword documentation 7.40 "Technical Attributes of Structures": component names at most 30; components of a structure included in a table at most 16 (public 7.40 mirror; the 7.58 page was not readable).
- SAP community blog "Data dictionary supports field's name up to 30 bytes length" (2013): 30 with the correction for 7.02 / 7.31 / 7.40 (note not read).
- Technical settings as a separate ADT object, defaults APPL0 / size 0 / no buffering: observed on 7.58 (2026-11-02).
