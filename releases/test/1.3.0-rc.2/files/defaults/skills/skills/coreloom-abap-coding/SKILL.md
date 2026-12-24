---
name: coreloom-abap-coding
description: Use before writing or changing any ABAP, ABAP SQL, CDS, access control, AMDP, RAP / EML, ABAP Unit, JSON / XML or API-calling code in Coreloom, on any release - how to write it so SAP's syntax check, activation, ATC DEFAULT, SLIN and abaplint pass the first time. Short rules here, one reference file per topic loaded on demand. Complete on its own.
---
# ABAP coding core: right the first time

Release scope: every release Coreloom writes to (SAP_BASIS 7.31 to 7.58, Public Cloud). What the release has: `coreloom-release-gate`; each reference marks a rule proven (seen on 7.58), doc or unverified.

One home per rule: the 7.58 error lessons stay in `coreloom-abap-onprem`, dictionary objects in `coreloom-ddic-build`, reports and screens in `coreloom-classic-ui`, the order of checks in `coreloom-zero-error`.

## 1. Read the reference before the first line of that kind
| You are about to write | Read first |
|---|---|
| any statement on a system below 7.58, or a construct you have not used on this release | `references/syntax-by-release.md` |
| any code that ATC, SLIN or abaplint will see (all of it) | `references/atc-slin-abaplint.md` |
| a class, a method signature, an exception, an authority check, a BAdI call or implementation | `references/clean-design.md` |
| a FORM, a second read of data already read, a reading method, a literal a business user may want to change | `references/reuse-modularization.md` |
| a review, or the question which check (abaplint, ATC variant, code pal) enforces a rule | `references/rule-check-map.md` |
| classic task (upload, Excel, BDC, dynamic table, job, lock, mail) or pasted forum code | `references/classic-patterns.md` |
| SELECT, internal tables, loops over more than a few rows (design, volume) | `references/sql-itab-performance.md` |
| any ABAP SQL beyond a keyed single read: joins, aggregates, array writes, cursors, dynamic SQL, buffered tables | `references/sql-exact-rules.md` |
| FOR ALL ENTRIES, or a read driven by an internal table | `references/sql-for-all-entries.md` |
| conversions, CORRESPONDING, ASSIGN, dates and time zones, templates, regex, table expressions, sorted / hashed tables | `references/data-itab-strings.md` |
| CDS view, access control, table function, AMDP (choice and the common errors) | `references/cds-dcl-amdp.md` |
| CDS on a release below 7.58, expressions, annotations, value helps, analytics | `references/cds-syntax-annotations.md` |
| an AMDP method or a role beyond one PFCG condition | `references/amdp-dcl-rules.md` |
| behaviour definition, behaviour pool, EML, custom entity, service binding | `references/rap-eml.md` |
| numbering, draft, authorization, feature control, actions, messages, side effects, save phase of a RAP object | `references/rap-behaviour-rules.md` |
| a RAP object on a release below 7.58, a binding, a query class, or a RAP error to explain | `references/rap-services-errors.md` |
| any behaviour definition or access control, before it is proposed (no offline check reads them) | `references/selfcheck-bdef-dcl.md` |
| a class with logic (it gets a test), or a fix (it gets a regression test) | `references/unit-tests.md` |
| a call of a BAPI, function module, released business object, RFC or HTTP; COMMIT or ROLLBACK | `references/api-luw.md` |
| JSON or XML in or out | `references/json-xml.md` |
| any new object name (before assess or propose) | `references/object-name-limits.md` |
| code for Public Cloud, BTP ABAP, or a package with language version ABAP for Cloud Development | `references/abap-cloud.md` |

**Templates** (copy, rename, cut what is not needed; never invent the shape). Every object a template names is in it or listed as a prerequisite. Each states at its top how far it is checked; none is activation-proven before its live proof.
| New object | Template |
|---|---|
| global class with interface, exception class and unit test | `references/template-class-test.md` |
| report with selection screen and ALV (7.58) | `references/template-report.md` |
| report on 7.40 / 7.31: classic SQL, FOR ALL ENTRIES | `references/template-report-740.md` |
| CDS stack: table, basic view, roles, value help, consumption view, table function with AMDP, cube | `references/template-cds-stack.md` |
| RAP object with draft - five files, one object: dictionary, tables, views, roles, projection, service | `references/template-rap-bo.md` |
| - its behaviour definitions / message class and carrier / pool / pool tests | `references/template-rap-bdef.md` / `references/template-rap-messages.md` / `references/template-rap-pool.md` / `references/template-rap-test.md` |
Other kinds (function module, interface, DDIC types and views, lock / number range, transaction, text elements, BAdI, custom / abstract entity, interactive report): skill `coreloom-object-templates`.
**Reading lists** - load these and nothing more unless you leave the template's shape:
- RAP reading list: `references/template-rap-bo.md`, `references/template-rap-bdef.md`, `references/template-rap-messages.md`, `references/template-rap-pool.md`, `references/template-rap-test.md`, `references/selfcheck-bdef-dcl.md`, and for the UI `coreloom-ui5/references/template-metadata-extension.md` (under 60 KB together).
- Report: the report template of the release + `references/atc-slin-abaplint.md`. CDS stack with roles: `references/template-cds-stack.md` + `references/selfcheck-bdef-dcl.md`.
A reference is read once per task; a template for each new object of its kind (pre-flight of `coreloom-zero-error`).

## 2. The rules that prevent most refusals
**Names and types**
1. Nothing from memory: every table, field, parameter, method, message and annotation target is read from this system first (signature card, definition). A guessed length or key is the most common activation error.
2. A data object passed to a fully typed parameter has exactly that type: no implicit conversion between packed lengths, between packed and DECFLOAT, or from a character literal to a NUMC row. Convert with CONV at the call.
3. SELECT targets and FOR ALL ENTRIES driver columns are typed from the table field itself, never shorter or longer.

**Statements**
4. Syntax level = the system's release. On 7.58 write modern forms; below it the older form the release gate names, never a newer construct.
5. No line over 255 characters (text SAP stores): proven for ABAP and DDLX; CDS, BDEF, SRVD, DCL, table source: best practice. Break calls per parameter, templates in the braces, literals into joined parts.
6. No obsolete statement: header lines, OCCURS, TABLES work areas, MOVE, COMPUTE, REFRESH, RANGES, CALL METHOD for a static call, SELECT ... ENDSELECT, POSIX regex on 7.55 and later.
7. A pragma stands at the statement start or directly before its period or comma, never inside an expression. User text is a text symbol or a message; machine text is a typed constant or its statement carries the no-text pragma (the one text rule: `references/atc-slin-abaplint.md` section 1).

**SQL**
8. Field list, never SELECT *. A WHERE on leading key fields for every transactional or large table. ORDER BY (or SORT) whenever order matters or a row limit is used.
9. FOR ALL ENTRIES: driver checked not initial, de-duplicated, full primary key selected, and no ORDER BY other than PRIMARY KEY. Prefer a join or the internal table as a data source where the release has it.
10. SELECT SINGLE only with the complete key. Otherwise ORDER BY ... UP TO 1 ROWS into a table. Text and header tables: include the language.
11. No database access, COMMIT or EML inside a loop, also not via a method the loop calls. Read once into a sorted or hashed table, write once from a table.
12. Buffered tables are read alone by their full key. Never join them; a deliberate partial-key read says so in the statement.

**Return codes and errors**
13. After a call WITH the EXCEPTIONS addition, sy-subrc is always evaluated - cleanup calls too. After a call WITHOUT it, never. After READ TABLE, ASSIGN, SELECT SINGLE: checked, or the form that needs no check.
14. BAPI return tables are scanned for types E, A and X before anything else happens. No empty CATCH. A caught exception is handled, re-raised with the previous one, or logged.
15. COMMIT and ROLLBACK belong to the outermost caller. Never in a BAdI, user exit, update module, RAP handler or a method that may be called in a loop.

**Safety**
16. An authority check (or access control on the view) before data is read or changed for a user; dynamic SQL and dynamic calls only from an allow-list.
17. Tables passed to TABLES parameters of function modules carry the dictionary table type or the default key.

**Proof**
18. New logic with a branch, a calculation, a posting or a parser leaves an ABAP Unit test with risk level and duration; a fix leaves the test that failed before it.
19. One change does one thing: no reformatting, renaming or "while I am here" edits in the same plan (`coreloom-lean-change`).
20. A fix for a finding is new code: it goes through the same checks before it is proposed.

**Structure and reuse** (`references/reuse-modularization.md`)
21. No new FORM for new logic (any release): methods; events, modules, exits, function modules stay thin shells.
22. Read once per run: no second SELECT with the same table and WHERE; reuse the package's reader or a released view.
23. One home per value: user text = message / text symbol, fixed technical = constant, business, org values, names = customizing/TVARVC. INSERT INTO TABLE, CASE over ELSEIF, low nesting, no TODO.

## 3. Before proposing
Run the pre-flight of `coreloom-zero-error` in its order. For each reference you loaded, walk its closing checklist against the diff, not your memory of it.

## 4. When SAP disagrees with this skill
SAP's own check on the connected system always wins. Report the difference as a proposed recipe (message, check, release, fix that worked) so the rule is corrected; never edit the installed skill files.
