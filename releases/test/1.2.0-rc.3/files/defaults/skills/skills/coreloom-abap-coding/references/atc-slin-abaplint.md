# ATC DEFAULT, SLIN and abaplint: how to write it right the first time (reference of coreloom-abap-coding)

Status: messages in quotes were seen on S/4HANA 2023 with variant DEFAULT (proven); other releases run the same check classes with their own rule set - unverified. Each row: what the check reports, the form that never triggers it, and the abaplint rule that catches it before SAP does (plain names; "-" = no offline rule, check by hand). The check classes are SAP's Code Inspector test classes.
The client's variant and blocking priority are read from the system, never assumed. ATC exemptions may be switched off on a system: then clean code is the only way.

## 1. Extended program check (SLIN)
| Finding | Write it this way | abaplint |
|---|---|---|
| "Strings without text elements are not translated" | THE text rule of the pack (its only home). User-visible text: text symbol or message class. Machine text (names, codes, patterns, log and JSON templates, WHERE fragments): a typed CONSTANTS declaration, or the no-text pragma before that statement's period - one per statement; in a chained declaration per chain part | check text elements |
| - what is reported | proven live: string templates, backquote literals, text literals with words. Not reported: CONSTANTS declarations (as in SAP's generated exception classes); literal operands of AUTHORITY-CHECK and MESSAGE ... TYPE / DISPLAY LIKE - keep those literal, SAP checks them. Unverified: a one-word literal ('EQ') in a statement - write the constant anyway | - |
| unused variable, type, method; unreachable code | delete it in the same change | unused variables, unused types, unused methods |
| "SY-SUBRC is always 0" | no sy-subrc test after CALL FUNCTION without EXCEPTIONS (modules with class-based exceptions or none) | - |
| "The return code of the EXCEPTION addition is not processed" | every CALL FUNCTION with EXCEPTIONS is followed by a sy-subrc evaluation, cleanup calls included: store it, report it | check subrc |
| "The exception ... is not caught or declared in the RAISING clause" | catch it where it occurs or declare it; with a signature fixed by an SAP interface, catch | uncaught exception |
| "Do not use EML statements in loops" | collect instances, one MODIFY / READ ENTITIES after the loop. SLIN follows calls: a method that contains EML and is called in a loop is the same finding, without a line number | - (Coreloom's offline rule covers the same source) |
| "... is a table with an empty primary key" on SORT or DELETE ADJACENT DUPLICATES | elementary-line tables that are sorted or de-duplicated: default key. Structured work tables: empty key and an explicit BY / COMPARING | sort empty key |
| "No ABAP Doc comments possible for the current statement", "HTML tag ... is not supported in ABAP Doc" | ABAP Doc only directly before one declaration; plain comments before DEFERRED, LOCAL FRIENDS and chained declarations; no angle brackets inside ABAP Doc | abapdoc html tag, wrong abapdoc position |
| obsolete statement | see the coding skill, rule 6 | obsolete statement |
SLIN findings shown in the editor are not refreshed by activation: run the check again before deciding a fix failed.

## 2. SELECT checks
| Check | Finding | Write it this way | abaplint |
|---|---|---|---|
| SELECT * analysis | every SELECT * | field list of the columns used | select performance |
| WHERE analysis | "Large table X: No WHERE condition", "Table X: No WHERE condition" | WHERE on leading key or index fields - also for "read all" (a positive range of the values handled). Guard empty select-options so a blank screen cannot read a master table | - |
| ORDER BY | "SELECT SINGLE is possibly not unique"; "LOOP AT itab. EXIT ... for result of statement at line N" | full key or ORDER BY ... UP TO 1 ROWS into a table; SORT or ORDER BY before first-hit loops, BINARY SEARCH, AT NEW, adjacent-duplicate deletes. SELECT SINGLE cannot take ORDER BY | select add order by, select single full key |
| FOR ALL ENTRIES | empty driver; could be a join | guard, de-duplicate, full primary key in the field list; only ORDER BY PRIMARY KEY (key list read from the dictionary). Driver column not longer than the database column (syntax error in SAP only). Example: `sql-for-all-entries.md` | unsecure fae (reports EVERY such SELECT, guard or not: a note) |
| buffer bypass | "Buffered table X in a JOIN"; "Access to single record buffered table X cannot use buffer" | read buffered tables alone by full key; combine in ABAP. Intended partial-key read: BYPASSING BUFFER or the generic-buffer pseudo comment on every line of the statement, with the reason | - |
| DB changes | writes without key, writes in a loop, writes to SAP tables | own Z tables only, WHERE on the key, array form FROM TABLE, then compare sy-dbcnt with the line count | db operation in loop, modify only own db tables |
| SQL security | dynamic WHERE from input | allow-list through the dynamic-programming check class; host variables escaped | sql escape host variables, strict sql |

## 3. Critical statements
| Finding | Write it this way | abaplint |
|---|---|---|
| "Use of ROLLBACK WORK" (ROLLBACK ENTITIES counts) | leave it to the caller. Where a technical boundary must undo a partial write: the rollback pseudo comment plus the reason on EVERY occurrence; outside a RAP handler reuse the object's existing BAPI rollback wrapper. ROLLBACK ENTITIES: the two allowed places are in `rap-eml.md` section 6 | dangerous statement |
| "Use of COMMIT WORK" | only the outermost caller commits; not in exits, handlers, update modules or loops | - |
| native SQL, kernel calls, generated programs, INSERT REPORT | ABAP SQL or AMDP | dangerous statement |
| breakpoints | never in a proposed source | (Coreloom's offline rule) |
| CALL TRANSACTION without the authority addition | WITH AUTHORITY-CHECK (from 7.40); a missing authorization raises the catchable authorization exception - catch it (doc: keyword documentation 7.40 / 7.54, read 2026-11-12) | call transaction authority check |

## 4. Internal table performance
| Finding | Write it this way | abaplint |
|---|---|---|
| "Possible sequential read on a sorted table / hashed table" (priority 2 on 7.58) | key reads use the table type's real key, left-aligned (read it, never guess). Otherwise a secondary sorted key and USING KEY, or an own hashed helper table. A key expression naming the primary key of a sorted type with other components does not compile | - |
| READ on a standard table in a loop; nested loops | sorted or hashed table, or secondary key; LOOP ... ASSIGNING for wide rows | - |
| DELETE by index inside the same loop; change of a sorted line's key | DELETE ... WHERE after the loop | delete index in loop, changing sorted line |
| expensive pass by value | tables, strings, structures by reference; VALUE( ) only for RETURNING and small scalars | slow parameter passing |

## 5. Dictionary and screens
New table: delivery class, data class, size category, buffering decided (a small customizing table read whole is fully buffered), enhancement category - `coreloom-ddic-build`. Field names that are SQL keywords are refused ("X is a reserved word"): the list and the safe form are in coreloom-ddic-build/references/ddic-reference.md section 4.
Screens and GUI: every input field labelled, selection texts at most 30 characters (less on tabbed subscreens), function texts on statuses - `coreloom-classic-ui`.
BAdI calls: GET BADI / CALL BADI, not the old exit handler class.

## 6. Activation errors no linter sees (proven on 7.58)
| SAP's message (short) | Cause | Right form |
|---|---|---|
| "... is not type-compatible with formal parameter ..." | actual and fully typed formal differ in length, decimals or kind | generic formal types (numeric, csequence) with conversion inside, or CONV at the call |
| "'00030' and the row type of ... are incompatible" | literal row for a table with an elementary NUMC / packed line | VALUE tt( ( CONV type( '00030' ) ) ); same for exp in asserts |
| "The inline declaration ... is not possible in this position" | DATA( ) as actual parameter of CALL FUNCTION | declare with the module's parameter type |
| "Parameter comment blocks are not allowed" | own comment lines in the signature block of a function module written through ADT | signature only in the FUNCTION header |
| "The pragma ... cannot be in this position" | pragma inside an expression | before the period |
| "Unable to interpret ACTION" | derived RAP type directly in a METHODS signature | named TYPES first, parameter typed with it |
| "The field X from the ORDER BY clause is missing in the SELECT list" (with FOR ALL ENTRIES) | ORDER BY fields with FAE | ORDER BY PRIMARY KEY with all key fields, or SORT afterwards |
| "... is not a reference to the class CL_ABAP_DATADESCR" | type handle from the general type-description class | check kind, then cast down |
| "The line N exceeds 255 characters" | source line length | break it (rule 5) |
| "The data type of the component ..." on INTO TABLE | target typed from memory | type each component from the table field |
| authorization field unknown | AUTHORITY-CHECK with an ID the object does not have | read the authorization object first |
Function modules: ATC and activation line numbers sit two below the ADT source; match the statement SAP quotes.

## 7. What abaplint cannot see (so SAP's check stays mandatory)
Dictionary objects, custom classes of other packages, SAP class signatures, actual-to-formal type fit, behaviour-definition and CDS semantics, EML names, runtime types, buffer settings, authorization objects. A "not found" for those is expected; everything else is fixed.
abaplint does not read behaviour definitions or access controls at all - a broken one passes: `selfcheck-bdef-dcl.md`. Its rule "check sy-subrc" also fires after SELECT ... INTO TABLE, which SAP's checks do not ask for: handle the empty result where it matters, do not add a dummy check.
abaplint reports only the first syntax error per file: after fixing one, run again. Some valid 7.58 statements are refused by its parser (COMMIT ENTITIES BEGIN ... END, CONVERT KEY): when SAP's syntax check of the same source passes, Coreloom shows the lint line as a warning - prefer the plain form anyway.

## 8. Closing checklist (walk it on the diff)
- [ ] no SELECT *; every SELECT has a keyed WHERE; order made explicit where it matters
- [ ] every FAE: guard, de-duplication, full key, no field ORDER BY, driver column types = database types
- [ ] no buffered table in a join; partial-key reads marked
- [ ] sy-subrc: checked after every call with EXCEPTIONS, never after one without
- [ ] user text is a text element; machine text is a typed constant or its statement carries the no-text pragma (section 1); pragmas only at statement end
- [ ] no DB access, COMMIT, ROLLBACK or EML reachable from a loop, also through calls
- [ ] every COMMIT / ROLLBACK is the caller's, or marked with its reason
- [ ] key reads use real keys; tables for TABLES parameters have the default key
- [ ] actual parameter types equal formal types; no line over 255 characters
- [ ] nothing unused, nothing obsolete, no breakpoint
