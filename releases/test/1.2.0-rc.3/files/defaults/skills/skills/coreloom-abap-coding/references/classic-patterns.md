# Classic scenarios and old advice, done the current way (reference of coreloom-abap-coding)

Status: SAP documentation rules as a task map; rows saying "check" are not proven live (confirm the object exists on the release). Read when: a classic task, or forum / wiki code pasted to copy.

Source: review (29 Nov) of SAP's ABAP Development support wiki (help.sap.com SUPPORT_CONTENT/abap, ~1,300 ECC-era
community pages; 400 read in full, the rest by title). Its samples use OCCURS, header lines, TABLES, FORM, REUSE_ALV:
never copy them - take the task, build it as below. Own wording, nothing quoted.

## 1. Old advice that is wrong today
| Old advice | Today |
|---|---|
| avoid joins, use FOR ALL ENTRIES | a join or a CDS view first; FOR ALL ENTRIES only for a driver held in memory (`sql-for-all-entries.md`) |
| avoid SUM / MAX / GROUP BY / DISTINCT in the SELECT | aggregate and de-duplicate in SQL; reading all rows to add them up in ABAP is the slow path |
| avoid ORDER BY, sort in ABAP | on HANA a result without ORDER BY has no order: ORDER BY (or SORT) where code needs one (binary search, AT NEW, DELETE ADJACENT DUPLICATES, UP TO n ROWS) |
| create a secondary index for a slow SELECT | HANA rarely needs one: prove it with an SQL trace first; fix the WHERE first |
| field groups and EXTRACT for big volumes | read in packages (PACKAGE SIZE or a cursor) or push the work into SQL |
| buffer master data in a standard table, READ ... BINARY SEARCH | a sorted or hashed table with that key (or a secondary key); one SELECT before the loop |
| SELECT ... ENDSELECT with APPEND, CHECK inside | INTO TABLE; the condition belongs in WHERE |
| CATCH SYSTEM-EXCEPTIONS | TRY with the matching CX_SY_ class |
| exception texts in OTR | exception class on a message class (T100 interfaces): translatable, RAP / UI can show it |
| CL_ALV_TABLE_CREATE for a dynamic table | RTTS (structure / table descriptor create, CREATE DATA ... TYPE HANDLE): no generated pool, no 36-pool limit |
| GENERATE SUBROUTINE POOL | dynamic tokens on typed data, or BRF+ / customizing; generated code is an ATC security finding |
| WHERE built by concatenating user input | SQL injection: static WHERE with a range; if dynamic, whitelist names, escape values (CL_ABAP_DYN_PRG) |
| reach SAP's local classes in a BAdI (cast to OBJECT, dynamic ASSIGN) | never: internal, breaks with any support package; only the BAdI's parameters and methods |
| a check on sy-subrc somewhere after the statement | check it right after the statement that sets it; any later statement may overwrite it |

## 2. Scenario -> how to build it (S/4HANA 2023; ECC: same shape, declare up front)
| Scenario | Build | Avoid |
|---|---|---|
| list report | class with SALV (`template-report.md`); events call one method each | REUSE_ALV, WRITE lists, FORM |
| editable grid | CL_GUI_ALV_GRID in a class, data changed event, save through the owning API | editing a SALV, writing the table directly |
| hierarchy / tree | SALV hierarchy or tree classes | list tricks |
| group totals | LOOP AT ... GROUP BY, or SQL GROUP BY | AT NEW on unsorted data (left fields count) |
| upload from the PC | frontend services GUI upload (dialog only), validate every row | WS_UPLOAD; in a background job |
| Excel | .xlsx via a library on the system (check the XCO XLSX module; abap2xlsx: Apache 2.0, name the licence) | OLE, ALSM_EXCEL_TO_INTERNAL_TABLE (foreground, need Excel, slow) |
| file on the application server | logical file name / path, name validated before OPEN DATASET, encoding stated, CLOSE on all paths | a user-typed physical path (directory traversal) |
| create or change documents | released API / BAPI first (`api-luw.md`); one commit by the owner of the unit of work | BDC when an API exists |
| BDC (last resort, no API) | CALL TRANSACTION with an options structure, messages into a table and logged, mode N in jobs | BDC on a transaction S/4 replaced |
| many independent documents fast | parallel tasks with a server group, or the background processing framework (check); one unit of work each | parallel writes on one object |
| long job | job class with selection variant, progress in an application log, restart from the last done key | one huge commit at the end |
| lock | generated ENQUEUE / DEQUEUE of a lock object, scope stated, released on every path | own lock rows |
| log for users | application log (check the released log API on 2021+), message class texts | WRITE, free text |
| mail | BCS classes (check the released mail API, 2022+), recipients in customizing | SO_* send modules |
| pass data to another program | SUBMIT with parameters / selection table, or a class method | EXPORT TO MEMORY, SET / GET PARAMETER as data channel |
| dates and months | date arithmetic and the factory calendar (`data-itab-strings.md` section 4) | self-written leap-year or month-end code |
| amount in words, conversion exits | the standard function / conversion routine | own word tables |
| dynamic columns or table name | RTTS + ASSIGN COMPONENT; table name checked against the dictionary | GENERATE, unchecked names |
| enhance a standard process | released BAdI / extension point, then classic BAdI, then CMOD; no commit inside (`clean-design.md`) | modification; implicit enhancement where a BAdI exists |
| table maintenance with logic | generated dialog + its events; table log or change documents | own maintenance screens |

### Allowed in (classic statements)
| Statement | Allowed in | Never in |
|---|---|---|
| `WRITE` lists and list events | executable reports with a classic list (new code: SALV) | classes behind RAP / OData / RFC, update modules, cloud code |
| `CALL SCREEN`, `CALL SELECTION-SCREEN`, popups, GUI controls, frontend services | dialog runs only (`sy-batch` initial) | background jobs, RFC / OData / RAP calls, update modules |
| `MESSAGE` with dialog types (S, I, W, E) | report events, selection-screen checks, PAI; in a job S / I / W go to the job log and E / A end the job | RAP behaviour code (REPORTED), update modules (type A only, to stop the update), RFC / service code (return table or exception), global classes (raise an exception; `MESSAGE ... INTO` is fine) |
| `SUBMIT`, `CALL TRANSACTION` (`WITH AUTHORITY-CHECK`) | reports and dialog code | RAP (every phase), update modules, cloud code |
| `AUTHORITY-CHECK` | before the read or change: selection-screen check / start of the read in reports, the dialog part before update registration, RAP authorization methods and precheck, query classes | update modules (always 0, `sql-exact-rules.md` section 7), SQLScript (no checks, `amdp-dcl-rules.md`) |
| `SELECT *` | nowhere in new code (ATC "SELECT * analysis"); never in CDS or SQLScript | - |

## 3. Reading pasted old code (convert, never copy)
| Old form | Write |
|---|---|
| OCCURS n, WITH HEADER LINE, BEGIN OF ... OCCURS | a typed table with a key and a separate work area or inline target |
| TABLES statement | nothing (only a classic dynpro may still need it for its fields) |
| MOVE a TO b, CALL METHOD x->y, CREATE OBJECT | b = a, x->y( ), NEW |
| CONCATENATE, REFRESH | string template, CLEAR |
| FORM / PERFORM in a new program | methods (`reuse-modularization.md`) |
| SELECT *, INTO CORRESPONDING FIELDS | the used fields into a target typed from the field list |

## 4. Checks
Syntax, extended check, Code Inspector and security scan run as ATC variants (`rule-check-map.md`); runtime: ST05 /
SAT on real volume, ST22 for dumps.

## 5. Closing checklist
- [ ] the scenario row used is named in the plan's reason; no line of pasted old code kept as it was
- [ ] every SELECT whose order matters has ORDER BY or a SORT; no WHERE text built from user input
- [ ] no generated program, no access to SAP-internal classes; every "check" object confirmed on the release
