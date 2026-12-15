# Debugging, traces, finders and analysis tools - which to use for what (reference of coreloom-code-audit)

Status: restated from SAP's ABAP Development wiki review (29 Nov 2026), own wording; rows marked "check" are unproven live (confirm the object or transaction exists on the release before relying on it).
Read when: an audit or investigation needs runtime or repository evidence. Static checks (ATC variants, SLIN, abaplint) are not repeated here: `coreloom-abap-coding/references/rule-check-map.md`, `coreloom-abap-coding/references/atc-slin-abaplint.md`. Fix order after a finding: `coreloom-atc-repair-loop`, `coreloom-evidence-first`.

## 1. Pick the tool by the question
| Question | Tool (SAP GUI / ADT) | Coreloom tool | Trap |
|---|---|---|---|
| where is this message raised | debugger breakpoint on statement MESSAGE, or watchpoint on SY-MSGNO with a condition | `trace`, `find_in_code` | message text in a long text is not the raising statement |
| what standard code runs in this step | breakpoint on SAPGUI_PROGRESS_INDICATOR, read the call stack (step 2) | `coreloom_program_flow` | only where the step shows a status text |
| why it is slow: ABAP or DB | SAT (ABAP trace, top-down hotspots); ADT ABAP profiler | `sap_profiler_trace(s)` | trace with real volume and a second run (buffers warm) |
| which SQL is slow | ST05 SQL trace, then the execution plan of the statement | `test_sql_select` for row counts | on HANA read the plan (PlanViz / SQL analyzer: check), not "index used" habits |
| both at once for one user, job or task | ST12 (ABAP + SQL trace) | - | part of add-on ST-A/PI: check it is installed |
| expensive SQL across the system | SQL Monitor SQLM, worklist SWLT (check) | - | needs monitoring switched on for a period |
| short dump | ST22 | `sap_dumps` | read the variables section before guessing (section 4) |
| update task failed | SM13 | - | the caller already saw "saved" |
| job failed | SM37 job log | `job_monitor` | spool and log differ from foreground output |
| user-facing log | SLG1 | `application_log` | object / subobject from SLG0 |
| OData / Fiori error | /IWFND/ERROR_LOG, /IWBEP/ERROR_LOG | `gateway_error_log`, `backend_correlate` | the frontend text hides the backend message |
| missing authorization | SU53 right after the failure; ST01 / STAUTHTRACE for a full trace | `coreloom_authz` | SU53 shows only the last failed check |
| memory growth | Memory Inspector (check) | - | compare two snapshots, not one |
| test coverage | ABAP Unit with coverage in ADT (SCOV classic) | `test_abap_unit` | coverage is evidence of execution, not of asserts |
| object differs between systems | version management compare (remote over RFC) | `coreloom_compare_objects` | compare the active version |

## 2. Debugging techniques
- ADT debugger is the normal tool on 2023; /h in SAP GUI still works. Session breakpoints are per user; the ADT Breakpoints view lists them.
- Breakpoint kinds worth knowing: at statement (MESSAGE, COMMIT WORK, CALL FUNCTION, GET BADI), at exception class, at method / FM; watchpoint on a field change with a condition.
- Unknown area: stop on a call the step must make (progress indicator, MESSAGE, application log write, GET BADI or classic exit handler instance creation) and read the stack upward to the first suspect.
- Background job: catch a finished-but-repeatable job from SM37 with command JDBG on the selected job (check); update modules: switch on update debugging in the debugger settings before the commit.
- Static BREAK-POINT and BREAK user are audit findings (ATC reports them); none may reach a transport.
- Checkpoint groups (SAAB) control ASSERT ID, LOG-POINT ID and BREAK-POINT ID per user or server: inactive, log, break, abort. Use them in custom code for diagnostics; an ASSERT is not error handling.
- Batch input behaves differently from dialog: SY-BINPT, SY-BATCH and SY-CALLD change code paths; check the options structure (no-batch-input flag, commit handling, default screen size) before blaming data.
- Global macros in TRMAC (such as BREAK user) are system data: read, never maintain.

## 3. Reading a trace
| Tool | Read it as | Finding it proves |
|---|---|---|
| SAT / profiler | hit list by net time, then call hierarchy | method or FM that owns the time; DB share vs ABAP share |
| ST05 | statements by total time and executions; identical selects | SELECT in a loop (same statement, many executions), missing WHERE fields, buffer bypass |
| execution plan | access path and estimated rows of one statement | full scan on a large table; join order |
| ST12 | combined view of one run | which ABAP caller issued the slow SQL |
A trace on a test client with ten rows proves nothing about volume: state the row counts the audit used (SKILL section 3.4).

## 4. Dumps and known repairs
- ST22: read the error analysis, the source position, the call stack and the variable values; the raising statement is the evidence, not the dump title.
- Runtime errors from dynamic calls, conversions and type checks surface only here: SLIN cannot see them.
- AM 284 (MESSAGE_TYPE_X) in the address persistence class on person deletion: missing where-used entry in ADRVP; repair report RSADRCK1, test run first (check on 2023).
- IMPORT_DECOMPRESS_FAILED on READ_TEXT: corrupt long text in STXL; detect with RSTXSCNL (note 125032, check). Deleting the text is permanent: a person decides.
- A BAPI that returns nothing and does nothing: read RETURN in full and validate the inputs it needs (example: link indexes in cost planning tables); silence is not success.

## 5. Finders (repository evidence)
| Need | Use | Note |
|---|---|---|
| string in a package's source | ADT search / where-used; RS_ABAP_SOURCE_SCAN, RPR_ABAP_SOURCE_SCAN | `find_in_code`; text scans miss dynamic calls |
| what an object uses | SE80 environment; REPOSITORY_ENVIRONMENT_ALL (check) | `sap_where_used` for the reverse |
| where-used the standard list misses | generated code (BW transformations: source scan over GP* programs, map via RSTRAN) | BW only |
| enhancements of a transaction | `sap_enhancement_options`; customer exits CALL CUSTOMER-FUNCTION (SMOD / CMOD, MODSAP), BTE calls, explicit enhancement points / sections, BAdIs via GET BADI | old BAdIs via the exit handler class |
| authorization objects of a tcode | SU24 data (USOBT_C, USOBX_C), TSTCA, then AUTHORITY-CHECK where-used | never parse source text for it |
| tcode for a topic, or its program | SDMO (check), SE93; TSTC (program), TSTCT (text) | - |
| obsolete function modules | RODIR with type FUNC and obsolete flag (check); released state in the Cloudification Repository | `clean_core_check` |
| class structure | RTTI (CL_ABAP_CLASSDESCR) or XCO in code; SEO* tables only for read-only analysis | `sap_read_definition` |
| inactive objects | DWINACTIV (user, object, name) | activate or discard before an audit |
| which transport carried an object | E071 / E070 (object list, request header); SE09 reassign / merge tasks | `coreloom_transport_inspect` |
| transport log of a request | TR_READ_GLOBAL_INFO_OF_REQUEST (check) | - |
| join fields between tables | foreign keys in SE11, CDS associations in ADT | not guesswork |
| program variants dynamic by date | STVARV variables (table TVARVC), variant field of type T | transport variants via RSTRANSP |

## 6. Outdated tool -> current
| Old | Today |
|---|---|
| SE30 runtime analysis, reading its trace files in code | SAT / ADT profiler |
| Code Inspector alone | ATC (`coreloom-abap-coding/references/rule-check-map.md`) |
| SAPlink, home-made package download (READ REPORT + GUI_DOWNLOAD) | abapGit or ADT |
| editor exit (SEUED001) for a header pattern | ADT code templates (TSE05 headers still apply in SE38: check in ADT) |
| edit lock by changing TRDIR, activation by internal FM, deleting by internal FM | object attributes, activation and delete in the IDE with a transport and where-used check |
| diff by generating temporary reports | ADT compare editor |
| home-made upgrade evaluator | ATC readiness variant; custom code migration app (check) |
| changing transport owners by BDC on SE09 | SE09 itself, or a CTS API proven on the system |
| SCAN ABAP-SOURCE in own scanners | abaplint / ATC; the statement is for SAP's internal use |
| SAP GUI scripting as integration | a test helper only; scripting must be enabled on server and client |

## 7. Test helpers
- SE37 test sequences chain a BAPI and BAPI_TRANSACTION_COMMIT (WAIT set), with the X structures filled; in Coreloom `fm_test_data` and `test_case_plan`.
- Demo data: SAPBC_DATA_GENERATOR (flight model); reference programs SBAL_DEMO_* (log), BCALV_* (ALV), BCS_EXAMPLE_* (mail) - read for API use, not for style.
- SAP notes: SNOTE; manual parts (DDIC, screens) are listed in the note and must be done by hand.

## 8. Closing checklist
- [ ] every runtime claim in the audit names the tool run, client and row volume
- [ ] slow-code findings come from a trace or SQL count, not from pattern matching
- [ ] dumps read to the raising statement and variables before a cause is written
- [ ] every "check" object above confirmed on the release before it is cited
- [ ] no breakpoint, global macro or repair report left behind by the investigation
