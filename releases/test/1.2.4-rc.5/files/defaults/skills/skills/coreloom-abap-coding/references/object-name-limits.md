# Object name limits (S/4HANA 2021-2023 on-premise, ABAP 7.56-7.58)

Status of each row: researched 5 Dec 2026 (ABAP keyword documentation + read-only key-field and name-count checks on a 7.58 system, see Sources); a disputed row names the limit the plan keeps.

Check every NEW object name against this table before `coreloom_assess`, `chg_draft_put` or any plan propose. Too long: shorten the descriptive part, keep the prefix (ZXX_, ZCL_, ZBP_, EZ ...), and propose once - never let activation find it.

Rules for every row:
- A namespace prefix `/NS/` (at most 10 characters with both slashes) is part of the name and counts toward the limit: a 16-character table in `/ABCDEFGH/` leaves 6.
- Characters: A-Z, 0-9 and `_`; first character a letter (Z or Y for customer names); `/` only as the namespace delimiters. Stored upper case (CDS / RAP source may use CamelCase).
- A name that exists in any state (active, inactive, in a transport) is taken - read first.
- Tables and structures: no `_` at position 2 or 3 in the customer namespace (`ZXX_A`, not `Z_A`, not `ZX_A`); dictionary detail in `coreloom-ddic-build` (ddic-reference section 3).

| Object kind | Max | Prefix / rule |
|---|---|---|
| transparent table, RAP draft table | 16 | Z/Y; draft table is a normal table |
| database view (SE11), classic CDS SQL view (sqlViewName) | 16 | SQL view name differs from the entity name; new work: view entity (no SQL view) |
| structure, table type, data element, domain, search help | 30 | |
| lock object | 16 | starts with E: EZ* / EY*; namespace /NS/E*; generates ENQUEUE_ / DEQUEUE_<name> |
| table field / structure component / CDS element | 30 | no reserved word (TRESE); customer append fields ZZ* / YY* |
| CDS view entity, abstract / custom entity, table function (DDL source) | 30 | DDL source name = entity name |
| access control (DCL) | 30 | usually the entity name |
| metadata extension (DDLX) | 30 | own name per DDLX; SAP content has longer ones - do not copy |
| behavior definition | 30 | name = root entity name (projection BDEF = projection root) |
| service definition | 30 | |
| service binding | 26 | repository allows 30, RAP service-name generation is limited to 26 - plan 26 |
| class, interface, exception class | 30 | ZCL_ / ZIF_ / ZCX_ |
| behavior pool | 30 | ZBP_<root>: shorten the root part; local classes LHC_ / LSC_ at most 30 |
| program, include | 40 | |
| function group | 26 | main program SAPL<fg>, includes L<fg>TOP / L<fg>UXX / L<fg>F01; namespace /NS/SAPL<fg>, /NS/L<fg>TOP |
| function module | 30 | Z/Y or /NS/ |
| message class / message number | 20 / 3 digits | numbers 000-999; text 73, variable 50 |
| transaction code | 20 | |
| authorization object / authorization field | 10 / 10 | a field over 10 cannot be used in an object |
| number range object | 10 | |
| package | 30 | Z/Y; local $* |
| UI5 app / BSP application in the ABAP repository | 15 | new names over 15 are refused by the BSP / UI5 repository tools |
| ICF node | 15 per node | each path segment; UI5 apps under /sap/bc/ui5_ui5/<ns>/ |
| enhancement implementation, BAdI implementation (new) | 30 | |
| classic BAdI implementation (SE19) / definition | 20 | |
| Smart Form, Smart Style, Adobe form, form interface | 30 | |
| application log object / subobject | 20 / 20 | |

Budget the base name first (draft table 14, root view 27, binding base 23, alias 26, prefix room, names inside sources, per release): `coreloom-object-templates/references/name-budget.md`.

Sources: ABAP keyword documentation (Database Tables; CDS general syntax rules: 30 characters; DEFINE VIEW ENTITY: DDL source = entity name; FUNCTION-POOL), SAP Help "Lock Objects", SAP Q&A on the RAP 26-character service name, BSP tool messages SO2_TOOL 170 / BSP_WD_TOOLS 357.
Proven live on 7.58: repository key-field lengths (TSTC, T100A, TOBJ, TNRO, TDEVC, ICFSERVICE, BALOBJ, SXC_ATTR, TLIBG, TFDIR, TRDIR) and no existing name over the limit for tables, DB views, lock objects, CDS, BDEF, SRVD, function groups.

## 1. Closing checklist

- Every NEW name of the change (objects, the draft table <table>_D, a sqlViewName, table fields) is within its row - checked before `coreloom_assess`.
- The prefix is kept; only the descriptive part is shortened, and the same new name is used in every object that refers to it.
- A lock object starts with E (EZ / EY, or /NS/E).
