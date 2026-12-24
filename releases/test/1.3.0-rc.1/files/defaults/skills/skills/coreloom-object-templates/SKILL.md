---
name: coreloom-object-templates
description: Use before creating a kind without a coding template - function module, interface, structure / append, table type, search help, lock object, number range, transaction, DDIC view, text elements, BAdI implementation, custom / abstract entity, table function + AMDP, interactive report. One self-contained template per kind.
---
# Object templates: one file per kind

Release scope: S/4HANA 2023 (ABAP 7.58) as written; each file names what changes below 7.58 and on ECC. What the connected release has: `coreloom-release-gate`.

Read the template of a kind before the first line of that object, copy it, rename every `ZXX` / `Xx` name, cut what is not needed - never invent the shape. Each file is complete for its kind: objects and order, skeleton, pitfalls, closing checklist. Name limits: `coreloom-abap-coding/references/object-name-limits.md`; field typing and labels: `coreloom-ddic-build`.

Budget the base name first (draft table, pool, binding, handler class, prefix room, names inside sources, per release): `references/name-budget.md`. Each template's step list starts with its own `Name:` line from Coreloom's name table.

Release band (every header): `minRelease` / `maxRelease` as bands (r700, r702, r740a/b, r750, r753, r755, r757, r816) and whether ABAP Cloud allows it.
Proof status (every file states it in its header): ABAP and CDS blocks are checked with abaplint 2.120.135 at syntax v758 with 0 findings; dictionary DDL and form definitions have no offline check. None is activated on a live system yet - live proof pending (real-SAP matrix). SAP's own check on the connected system wins.

## 1. Kind -> template
| Kind (plan object kind) | Template |
|---|---|
| function group + function module (`function_group`, `function_module`) | `references/template-function-module.md` |
| global interface (`interface`) | `references/template-interface.md` |
| structure, include structure in a table (`structure`) | `references/template-structure.md` |
| append structure on a custom table (`structure`, extend type) | `references/template-append-structure.md` |
| table type (`table_type`) | `references/template-table-type.md` |
| elementary search help, CDS value-help alternative (`search_help`) | `references/template-search-help.md` |
| lock object (`lock_object`) | `references/template-lock-object.md` |
| number range object (`number_range_object`) | `references/template-number-range-object.md` |
| transaction code (`transaction`) | `references/template-transaction.md` |
| database / maintenance / help view (`ddic_view`) | `references/template-ddic-view.md` |
| text elements of a program, class or group (`text_elements`) | `references/template-text-elements.md` |
| BAdI implementation, enhancement implementation (`enhancement_implementation`) | `references/template-badi-implementation.md` |
| custom entity + query provider (`cds_view` + `class`) | `references/template-custom-entity.md` |
| abstract entity for action parameters - popup (`cds_view`, abstract BDEF) | `references/template-abstract-entity.md` |
| table function + AMDP (`cds_view` + `class`) | `references/template-table-function.md` |
| interactive report - hotspot / AT LINE-SELECTION (`program`) | `references/template-interactive-report.md` |
| Excel upload in RAP without UI5 code (static action with file parameter / stored file + process action) - pattern by release | `references/template-rap-excel-upload.md` |

Kinds with their template elsewhere (do not duplicate): class with interface, exception class and test, SALV report, CDS stack, RAP object with draft (`coreloom-abap-coding` section 1); metadata extension (`coreloom-ui5/references/template-metadata-extension.md`); domain, data element, table, maintenance dialog (`coreloom-ddic-build`); forms (`coreloom-forms`).

## 2. Rules every template follows
- Order: dictionary types before their users; an object before the objects that name it; mutual references (class <-> table function, query class <-> custom entity) activate as one group (`coreloom-dependency-build`).
- No line over 255 characters: a proven SAP limit for ABAP and metadata extensions; for CDS, behaviour and service definitions, access controls and table sources the same limit as best practice (not yet proven live). One item per line in long lists.
- Form objects (table type, search help, lock object, number range object, transaction, dictionary view): the plan's definition step only where `chg_capabilities` lists the kind; otherwise a build sheet for the person (the template's definition table), read back after it is created.
- Generic names only; every real name, field, parameter and message is read from the connected system first.
- The abaplint rule set: the default rules at v758 without the naming and documentation style rules the pack does not use (abapdoc, cds_naming, description_empty, no_prefixes, prefer_inline, types_naming, xml_bom); SAP APIs that abaplint does not know are stubs of their documented signatures.

## 3. Before proposing
Walk the closing checklist of every template you used against your copy, then the pre-flight of `coreloom-zero-error`. A template that SAP refuses on the connected system: report the message, release and fix as a proposed recipe so the template is corrected.
