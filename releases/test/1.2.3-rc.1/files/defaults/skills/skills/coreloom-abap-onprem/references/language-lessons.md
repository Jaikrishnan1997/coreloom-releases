# Core ABAP lessons: memory, dynamic calls, messages, sy-subrc, jobs, parallel tasks, OO (reference of coreloom-abap-onprem)

Status: restated from SAP's ABAP Development wiki review (29 Nov 2026), own wording; rows marked "check" are unproven live. Covers only what the coreloom-abap-coding references (data-itab-strings, sql-*, clean-design, reuse-modularization, unit-tests, classic-patterns, api-luw) and `dynamic-758.md` do not.

## 1. Memory: which store for which job
| Store | Scope | Use for | Trap |
|---|---|---|---|
| SAP memory (SET / GET PARAMETER ID) | one user logon, all its windows | pre-filling a screen field before CALL TRANSACTION (parameter ID from the data element, e.g. MAT, AUN, BES) | not a data channel; GET returns 4 when the ID is unset; SKIP FIRST SCREEN works only if every required field of that screen is filled |
| ABAP memory (EXPORT / IMPORT ... MEMORY ID) | one call sequence (SUBMIT AND RETURN, CALL TRANSACTION) | only when the called program cannot take parameters | always an ID unique per program pair; named form `name = dobj`; FREE MEMORY ID after use; LEAVE TO TRANSACTION starts a new sequence and loses it |
| shared buffer / shared memory (EXPORT ... TO SHARED BUFFER) | one application server, all users | small caches that may be lost | the buffer can be displaced at any time: always handle "not found" |
| shared objects (area in SHMA, generated area class) | one application server | read-mostly data used by many sessions | one area per server, not system-wide; attach for read, detach; write in attach-for-write then commit; catch the attach errors (check on the system) |
| data cluster on the database (EXPORT ... TO DATABASE) | persistent, system-wide | serialised intermediate results between job steps | an own Z cluster table with the INDX layout, not INDX itself; delete old keys |
| capture another report's ALV | one call | reuse of a standard report's result | CL_SALV_BS_RUNTIME_INFO set (no display, data only), SUBMIT AND RETURN, get data ref, then clear_all on every path - otherwise later ALV calls in the session stay hidden |

- IMPORT returns 4 for an unknown ID and leaves targets of missing names unchanged: clear targets first. A type mismatch raises CX_SY_IMPORT_MISMATCH_ERROR.
- Dump TSV_TNEW_PAGE_ALLOC_FAILED means one internal table outgrew the session: read in packages, keep only needed columns, FREE large tables when done (CLEAR keeps the first allocated block).
- References keep objects alive: clear references and deregister event handlers in long jobs, or memory grows per loop pass.

## 2. Dynamic programming beyond RTTS
| Need | Write | Catch |
|---|---|---|
| object of a class known only at runtime | CREATE OBJECT into an INTERFACE reference with TYPE (name); name from customizing, checked against an allowed list | CX_SY_CREATE_OBJECT_ERROR |
| use an object received as generic reference | IS INSTANCE OF test, then cast with ?= to the interface | CX_SY_MOVE_CAST_ERROR |
| method name known only at runtime | avoid: an interface method instead; if unavoidable, CALL METHOD obj->(name) with a parameter table | CX_SY_DYN_CALL_ERROR family (illegal method, parameter missing / wrong type) |
| function module name at runtime | check it exists (FUNCTION_EXISTS, check), then CALL FUNCTION (name) | CX_SY_DYN_CALL_ILLEGAL_FUNC and the parameter subclasses |
| a field of a structure by name | ASSIGN COMPONENT name OF STRUCTURE, test sy-subrc | - |
| sort or key by runtime field | SORT itab BY (sort table); READ / table expression with a dynamic component name | CX_SY_DYN_TABLE_ILL_COMP_VAL (check) |
| line type from DDIC | structure descriptor GET_DDIC_FIELD_LIST only for DDIC types; GET_COMPONENTS for any structure | CX_SY_STRUCT_CREATION / CX_SY_TABLE_CREATION on create |

- Never take a class, method, program or table name straight from user input; generated code (GENERATE SUBROUTINE POOL, INSERT REPORT) stays forbidden (`coreloom-abap-coding/references/classic-patterns.md`).
- Typed beats dynamic: a dynamic call is unchecked until it runs, invisible to where-used, and an ATC finding. Write it only with a reason in the plan.

## 3. Messages: what each type does where
| Context | Behaviour |
|---|---|
| AT SELECTION-SCREEN | E: screen shown again, fields open for correction; W: same, Enter continues |
| START-OF-SELECTION and later report events | E ends the program; to show an error and return, use type S with DISPLAY LIKE 'E', then RETURN / LEAVE LIST-PROCESSING |
| background job | I, S, W go to the job log and processing continues; E and A cancel the job; X dumps |
| function module called with EXCEPTIONS error_message = n | E and A end the module, sy-subrc = n, sy-msgid / msgno / msgv1-4 filled; I, W, S are ignored |
| RFC without error_message | an E or A of the called module ends the remote call as SYSTEM_FAILURE |
| update module | any E / A terminates the update; the whole unit of work is rolled back (SM13) |
| class methods, RAP handlers, BAdIs | no dialog MESSAGE: raise a T100 exception or fill the framework's return / reported |

- MESSAGE ... INTO a dummy variable fills sy-msg* without output: use it to pass a message to the application log; it also keeps the message where-used list working.
- MESSAGE exception_object TYPE 'S' DISPLAY LIKE 'E' shows an exception's T100 text at a report boundary.
- Type X (dump MESSAGE_TYPE_X) only for a state that must never happen; never for user errors.
- Message classes hold numbers 000-999, up to four placeholders &1-&4; one message class per component.

## 4. sy-subrc and other system fields
| Statement | Return code meaning |
|---|---|
| READ TABLE ... BINARY SEARCH | 4 not found, sy-tabix = insert position; 8 not found beyond the last line |
| LOOP ... ENDLOOP | 4 after ENDLOOP when no line was processed; in hashed tables sy-tabix is 0 |
| AUTHORITY-CHECK | only 0 means allowed; never branch on the individual non-zero codes |
| COMMIT WORK AND WAIT | 4 = an update module failed (check SM13); without AND WAIT the code tells nothing |
| CALL TRANSACTION ... USING (BDC) | non-zero = error; read the messages table, not the number |
| OPEN DATASET / READ DATASET | 8 file not opened / 4 end of file |
| CLEAR, assignments, MOVE-CORRESPONDING | do not set sy-subrc: a test after them reads an older value; test sy-subrc only after a statement whose documentation lists it |

- Copy sy-subrc, sy-tabix and sy-index into locals right after the statement when needed later; never pass sy-subrc or sy-repid as an actual parameter.
- sy-index counts DO / WHILE, sy-tabix counts LOOP and is also set by READ TABLE inside the loop body.
- sy-batch = 'X' in a background run, sy-binpt in batch input. sy-datum and sy-uzeit are server values; released code reads user, date and time through the context class (`coreloom-abap-coding/references/clean-design.md`).
- Infinite loops: every WHILE / DO exit must depend on something the loop changes; add a maximum pass count when it depends on data.

## 5. Background jobs from code
- Scheduling: JOB_OPEN (returns the job count) -> SUBMIT program VIA JOB name NUMBER count WITH SELECTION-TABLE or USING SELECTION-SET variant AND RETURN, check sy-subrc -> JOB_CLOSE with immediate start, a date and time, or an event. Check every exception; a job opened but not closed stays scheduled - delete it (BP_JOB_DELETE, check).
- Copy the current selection with RS_REFRESH_FROM_SELECTOPTIONS when a dialog run hands itself to a job; skip the scheduling when sy-batch is already set.
- Step user: the SUBMIT USER addition needs authorization S_BTCH_NAM; default is the scheduling user, whose authorizations the step runs with.
- In a job: no frontend services, popups, GUI controls or file dialogs; list and SALV output go to the spool; business messages into the application log, a summary line into the job log.
- Event-started jobs: event defined in SM64, raised with BP_EVENT_RAISE (check). Monitor in SM37.
- One run at a time: an own lock object keyed by program name, enqueued with scope 1 (scope 2 passes the lock to the update task at the first COMMIT WORK and loses it); on foreign lock, write a job-log message and end.
- Clean core: application jobs (job catalog and template) where released on the system (check; `SKILL.md` version flags).

## 6. Parallel tasks
- Choose: parallel-processing class CL_ABAP_PARALLEL for simple in-system splits (check); asynchronous RFC with a server group for controlled mass work; background processing framework for work after a commit (`coreloom-abap-coding/references/clean-design.md`).
- Server groups come from RZ12 (DESTINATION IN GROUP DEFAULT uses all servers). Size the open tasks from SPBT_INITIALIZE (maximum and free processes), not a fixed number.
- The module is remote-enabled; pass a packet of keys, not full data; results come back through RECEIVE RESULTS FROM FUNCTION in the callback (CALLING method ON END OF TASK, the method imports p_task).
- Start exceptions: SYSTEM_FAILURE and COMMUNICATION_FAILURE with MESSAGE text; RESOURCE_FAILURE = no free process - WAIT until a running task ends (UP TO n SECONDS) and retry the same packet, never drop it.
- The callback runs only while the caller waits: WAIT FOR ASYNCHRONOUS TASKS UNTIL done >= started UP TO n SECONDS; count a task done also when its RECEIVE fails. WAIT is an implicit database commit in the caller.
- Each task is its own session, unit of work and lock owner: commit per packet inside the task; partition so no two packets touch the same document; no SUBMIT, CALL TRANSACTION or dialog; caller globals are not visible. Unique task names (counter).

## 7. OO points
- Public types and constants of a global class are used as zcl_x=>ty_y without an instance.
- Events are synchronous: RAISE EVENT returns after all handlers ran; do not rely on handler order. Register with SET HANDLER ... FOR object (or FOR ALL INSTANCES), deregister with ACTIVATION abap_false.
- Singleton: CREATE PRIVATE, a static get-instance method and a static reference; give tests a way to inject a double (`coreloom-abap-coding/references/unit-tests.md`) - a singleton without a seam blocks testing.
- Calling an interface method found at runtime: create into the interface type and call statically - no dynamic CALL METHOD.
- Old syntax checklist for code moved into a class: no TABLES, header lines, OCCURS, RANGES, ON CHANGE OF; every parameter and field symbol typed; EXPORT / IMPORT to memory with an ID and names.

## 8. Closing checklist
- [ ] memory store chosen by scope; ABAP memory only with a unique ID and FREE afterwards; runtime-info capture cleared on all paths
- [ ] every dynamic create, cast and call catches its CX_SY_ class and uses checked names
- [ ] message types fit the context (no E after START-OF-SELECTION, no dialog message in classes, jobs or update modules)
- [ ] sy-subrc read right after the statement that sets it, copied when needed later
- [ ] jobs: every scheduling exception checked, no GUI in batch, single-run lock with scope 1
- [ ] parallel tasks: sized from free processes, RESOURCE_FAILURE retried, one unit of work per packet
