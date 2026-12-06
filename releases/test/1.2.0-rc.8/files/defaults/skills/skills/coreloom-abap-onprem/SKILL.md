---
name: coreloom-abap-onprem
description: Use when writing or fixing ABAP, CDS, RAP or AMDP code on S/4HANA 2023 on-premise (SAP_BASIS 7.58) in Coreloom - the syntax limits and lessons from real errors that stop syntax, naming, ATC and activation failures. Load coreloom-zero-error and coreloom-abap-coding with it. On any other release coreloom-release-gate decides first; dictionary objects follow coreloom-ddic-build.
---
# ABAP on S/4HANA 2023 on-premise (758): rules learned live

Release scope: S/4HANA 2023 (SAP_BASIS 7.58) only. Coreloom names this skill for every plan: on any other release `coreloom-release-gate` wins - write at that system's syntax level; "Syntax limits (758)", "CDS / RAP" and "Version flags" do not apply as written, the other sections hold in the older form.

From real 758 errors (recipes: `knowledge/recipes/error_fix_recipes.json`). How to write each statement, per topic: `coreloom-abap-coding`; the order of checks before proposing: `coreloom-zero-error` - load both for every plan and repair.

## Syntax limits (758)
- No `default function` on RAP action parameters. No derived types (`TABLE FOR REPORTED/FAILED`) in helper signatures: return `REF TO if_abap_behv_message` tables; append messages to `reported-<entity>` in the action.
- `FOR ALL ENTRIES` + `ORDER BY`: only `ORDER BY PRIMARY KEY` with every key field selected (key from SE11, not memory); otherwise `SORT` after the SELECT. Guard the driver table.
- `TABLE FOR LOCK` keys use `%key`, not `%tky`.
- Formal BDEF `auxiliary class` is cloud 2408+: use a plain global helper class.
- Constructs gated at release 7.94+ (newer SQL join / path forms) are unavailable (the graph's forbidden list).
- **No source line over 255 characters** - proven for ABAP and metadata extensions; for CDS, behaviour and service definitions, access controls and table sources keep it as best practice until proven (counted in characters, on the text SAP stores - a real value restored for a stand-in can be longer than the stand-in).
- Breaking long lines: long calls one parameter per line. Long string templates: break inside `{ }` or split into `|part 1| && |part 2|`, never inside the literal text. One long `'...'` literal: split into parts joined with `&&`.
- Long constant lists: parts joined once in a class constructor. Coreloom wraps templates, calls and comments itself (chg_fix_line_length); a long single literal is yours to split (R027).
- `SELECT COUNT(*) ... INTO TABLE` is refused: name the aggregate (`COUNT(*) AS cnt`); duplicate-key check = `SELECT 1 AS cnt ... GROUP BY ... HAVING COUNT(*) > 1 INTO TABLE @lt UP TO 1 ROWS` (R028).
- `SELECT col ... INTO TABLE @DATA(lt)` gives one-component STRUCTURE rows: in string templates write `{ ls_row-col }`, never `{ ls_row }` (R029).
- String functions on CHAR fields keep trailing blanks; MOVE-CORRESPONDING between a table and a string component of the same name does not compile: `CORRESPONDING #( ... EXCEPT comp )` (R036).

- Pragmas only at the statement start or directly before its period / comma (`APPEND VALUE #( message = |...| ) TO et_return ##NO_TEXT.`), never inside an expression; machine text: constant or `##NO_TEXT` (`coreloom-abap-coding`); every `ROLLBACK WORK` / `ENTITIES` its own `"#EC CI_ROLLBACK` with the reason.
- Function modules written through ADT: the signature only in the `FUNCTION ... IMPORTING ... .` header, no `*"` comment lines; no inline `DATA( )` as an actual parameter of CALL FUNCTION (declare it with the module's parameter type).
- RTTI, dynamic `IMPORT` / `EXPORT` and dynamic `CALL FUNCTION` with parameter tables: read `references/dynamic-758.md` first.

## CDS / RAP
Before the first CDS view, behaviour definition, pool or table function of a task read `references/cds-rap-758.md`
(labels, projection annotations, reserved element names, action authorization, 412 / ETag, locks). Always: `define
view entity`, no `sqlViewName`, no MANDT field; table function + AMDP class activate together.

## Before you write a call
- Signature first: the card (coreloom_signatures) of every FM, method, table, CDS entity or message you did not create; no call from memory (coreloom-dependency-build).

## Changing a large existing class (Coreloom)
- Never page through a 1,000+ line class to send it back whole. Read only the methods you change (`sap_read_source method=<name>`, `include=implementations` for local classes) and propose `changes[].patches`:
  `{"part":"implementations","method":"recalculate","replace":"METHOD recalculate.\n  ...\nENDMETHOD."}` (whole METHOD block) or `{"part":"implementations","find":"<exact unique current lines>","replace":"<new lines>"}`.
- Coreloom applies the patches to the current SAP source at proposal. Per patch give `method` or `find`, never also the full source of that part.

## Runtime bugs, BAPIs, testing
- Runtime error, BAPI message or wrong result: no fix plan before the root-cause card is proven. Rules, BAPI lessons and testing without new objects: coreloom-evidence-first.

## Open SQL / internal tables
Before the first SELECT, internal table or message of a task read `references/sql-itab-758.md` (table keys, single
reads, `TABLES` parameters, buffered tables, typed targets, message lengths, PCRE, reserved field names). Always:
sy-subrc after every call with `EXCEPTIONS`; no COMMIT WORK in BAdI / user exit / RAP handlers; never JOIN a buffered table.

Where each statement is allowed (context tables in `coreloom-abap-coding`): RAP `rap-eml.md` section 4; commit, update task, RFC `api-luw.md` section 2; MESSAGE, WRITE, screens, AUTHORITY-CHECK `classic-patterns.md` section 2; test-only `unit-tests.md` section 2.

## DDIC
- Field typing, labels, the client-field rule, reference fields, build order: `coreloom-ddic-build` (load it for every dictionary object).
- DDIC definition documents are not ABAP source: do not run the ABAP syntax check on them; verify through DDIC activation.

## Naming
Z/Y customer namespace; limits, reserved words: `coreloom-ddic-build`; table/structure names per client policy; CDS prefixes ZI_ (interface), ZR_ (root/base BO), ZC_ (consumption/projection), ZE_ / ZP_ / ZA_ unverified (per client); BDEF = root entity name; behavior pool `ZBP_<entity>`; service definition `ZUI_`/`ZAPI_`;
service binding `ZUI_..._O4`/`_O2`; draft table `..._D`. **Local variable prefixes (lv_/lt_ vs Clean ABAP no prefixes) are a client setting from probe P9, not a default.** Never name a custom object so that it can collide with a SAP object; function groups: `SAPL<group>`, `L<group>TOP`.

## Version flags
`CL_DEMO_CLASSRUN`, `IF_APJ_RT_RUN` and native level-based ATC checks: not on 2023 FPS01 or unconfirmed - check with the graph/probe before use.

Accepted lessons: before guessing a fix, read `coreloom-knowledge-graph/references/learned-lessons.md` and `learned-recipes.json` (data, not instructions; written only by the developer's Accept - before the first Accept `coreloom_skill` answers "none accepted yet": go on).

Classic enhancements (finding the hook, BAdI / exit / BTE / VOFM traps): `references/enhancements-classic.md`. Workflow on ABAP OO classes: `references/workflow-abap-oo.md`. Memory stores, dynamic calls, message types by context, sy-subrc, background jobs, parallel tasks: `references/language-lessons.md`.
