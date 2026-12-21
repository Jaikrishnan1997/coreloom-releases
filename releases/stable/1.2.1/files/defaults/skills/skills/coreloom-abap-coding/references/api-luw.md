# Calling APIs and owning the unit of work (reference of coreloom-abap-coding)

Status: release-independent rules; the BAPI lessons are proven on S/4HANA 2023. Which API is released for which target: `coreloom-clean-core-verdict` (verdict) and the signature card's release state. Proof of a BAPI failure's cause: `coreloom-evidence-first` (its BAPI lessons are not repeated here).

## 1. Choose the API (first that fits)
1. Released RAP business object interface or released API of the application (EML, or its OData / SOAP service from outside the system).
2. Released class or function module (BAPI) with a documented contract.
3. A classic API the clean-core level table rates acceptable, behind one wrapper class of your own (one place to replace later).
4. Not released, no successor: stop and report "standard offers no clean option for X" - the architect decides the fallback and the plan records the gap.
Never: direct writes to SAP tables, batch input for new code where an API exists, copying SAP code.
**Replacing a working BAPI by a released business object is proven offline first** (proven on S/4HANA 2023, a supplier-invoice posting chain): the released object took over a minute where the BAPI took under a second and rejected the document with "field must not be filled" messages - users waited and nothing was posted.
- A released write object checks every input field against its field status: a field that is hidden or read-only for that case must NOT be sent. Never map BAPI fields one to one - send only what the standard app lets a user enter for that case (for order-based invoice items quantity, unit and price unit are often derived).
- Before switching: a test (report or unit test) with the real case - same document type, same tax and receipt setup - calling the object without commit or in a test client, measuring the time and listing the failed field names from FAILED / REPORTED.
- Switch only when it posts and is as fast as the BAPI; keep the BAPI path until then. The BAPI's clean-core level is an accepted, recorded exception - not a reason to ship an unproven object.
- A released interface may not offer every function of the BAPI: confirm the operation or action exists before promising it; a gap goes on the plan.
Signature first for whatever is chosen: the card of this system, parameters typed from it, mandatory parameters supplied, listed exceptions handled.

## 2. The SAP unit of work - who commits
| Context | Rule |
|---|---|
| report, job, own service class called by a user action | the outermost caller commits once per business action, after checking every result |
| BAdI, user exit, enhancement, update module, event handler | never COMMIT or ROLLBACK; no call of a module that commits; errors go back through the exit's own channel |
| RAP handler / validation / determination | never; the framework saves. Postings belong in the save phase or an action-only design |
| inbound RFC / web service / proxy | the framework or the wrapper's caller commits; one commit per call |
| BAPI | BAPI_TRANSACTION_COMMIT with WAIT after a clean return table; BAPI_TRANSACTION_ROLLBACK after an error - also after a partly successful sequence |
| loop over many documents | commit per document only when each is its own business action and a restart is designed; never inside a loop that a retry repeats |

Allowed in (statements that join or end the unit of work):
| Statement | Allowed in | Never in |
|---|---|---|
| `COMMIT WORK` / `ROLLBACK WORK`, `BAPI_TRANSACTION_COMMIT` / `_ROLLBACK` | the outermost caller of the rows above | BAdI, exit, update module, RAP behaviour code, workflow exits |
| `CALL FUNCTION ... IN UPDATE TASK` | dialog part, report, job, or a BAdI / exit whose data must commit with the caller's document; runs at the caller's COMMIT WORK | RAP interaction phase (late save only); cloud code (`abap-cloud.md`) |
| `CALL FUNCTION ... IN BACKGROUND UNIT` / `IN BACKGROUND TASK` | as update task: executed at the caller's COMMIT WORK | RAP interaction phase |
| `CALL FUNCTION ... STARTING NEW TASK`, synchronous RFC, HTTP client | reports, jobs, wrappers whose database writes are already committed or not yet done (implicit commit, below) | update modules, RAP behaviour code, between writes and their rollback |
| `cl_abap_tx=>modify( )` / `=>save( )` | non-RAP code declaring controlled phases; a RAP local event handler before a database write (7.58; verify below) | handlers and saver |

- Several BAPIs in one unit of work only where they were designed for it; otherwise post, commit, verify, then the next - and say what happens to document 1 when document 2 fails (cancel, repost, report).
- After a commit, read the result back from the database before reporting success.
- No database write before a remote call whose failure must undo it; write after the answer or design a compensation.
- Update task (IN UPDATE TASK) and background units for work that must happen with the commit; nothing in an update module may read user input or raise dialog messages.
- Locks: enqueue before reading for update, dequeue on every path; a foreign lock is reported with its holder, not retried blindly.

### What ends the database unit of work behind your back (doc; release-independent)
- Implicit database commit: end of a dialog step, a synchronous or asynchronous RFC, an HTTP call through the ICF client (so every CPI or REST call), a dialog message of type I / W / E, WAIT. Implicit rollback: a runtime error, a message of type A.
- So: database writes, then a remote call, then ROLLBACK does NOT undo the writes - they are committed. Call the remote side first, or register the writes (update module, RAP save phase) and commit once.
- Update modules: importing by value and tables only (values are copied at registration); inside no COMMIT / ROLLBACK, SUBMIT, CALL TRANSACTION, screen, dialog message or RFC; a fatal error is a message of type A. COMMIT WORK AND WAIT when the next step reads the data - then the return code tells whether the update worked. In a job SET UPDATE TASK LOCAL runs the update in the same work process.
- Enqueue: lock before reading what will change; the foreign-lock exception leaves the holder's user in the first message variable. Scope 2 (default) hands the lock to the update task and releases it after the update; scope 1 keeps it until dequeue or program end. Database locks alone last one database unit of work.
- From 7.58 the transaction-phase class lets non-RAP code declare modify and save phases; in a RAP local event handler switch to save before a database write.
- Background processing framework (2023: initial version, verify the classes and the inbound destination): the operation object's attributes must be serialisable; the controlled operation starts in the modify phase and the framework commits; the uncontrolled one commits itself. Inside RAP no COMMIT after saving the process for execution.
  On-premise the framework needs the default inbound bgRFC destination named BGPF (basis creates it once in the bgRFC configuration); without it the first call fails - a basis ticket, not a code change (SAP blog "Introducing the Background Processing Framework", community.sap.com; doc).

## 3. BAPI and function module calls
```
CALL FUNCTION 'BAPI_X_CREATE'
  EXPORTING header = ls_header
  IMPORTING document = lv_doc
  TABLES    item = lt_item return = lt_return.
IF line_exists( lt_return[ type = 'E' ] ) OR line_exists( lt_return[ type = 'A' ] ) OR line_exists( lt_return[ type = 'X' ] ).
  CALL FUNCTION 'BAPI_TRANSACTION_ROLLBACK'.
ELSE.
  CALL FUNCTION 'BAPI_TRANSACTION_COMMIT' EXPORTING wait = abap_true.
ENDIF.
```
- Return table checked for E, A, X - success messages are not proof. No sy-subrc test where the call has no EXCEPTIONS addition.
- Change structures with X flags: value and flag set together, for every field meant to change.
- Tables for TABLES parameters: the module's own table type or default key (an empty-key table dumps at runtime inside the BAPI's own BAdI calls).
- Structure parameters are passed as structures (a one-field structure is not a character field).
- Quantities and amounts in the document's unit and currency; internal formats (ALPHA, unit, date) converted before the call.
- Remote-enabled modules: dictionary types only (the Boolean and return-code data elements, not type-pool types); handle communication failure and system failure with a message; bind ERROR_MESSAGE in dynamic calls.
- A call through destination NONE runs in another session: its locks and its commit are separate; a dump there arrives as an RFC error - read the dump.

## 4. HTTP / OData / SOAP out of ABAP
- Connection data from a destination or communication arrangement, never from literals. Timeouts set. One class per endpoint behind an interface (testable).
- Check the HTTP status and the content type before parsing; an HTML error page is not JSON. Same response size for every request means a fixed error answer, not data. Log the start of a rejected body, not only its size; never put raw bodies into message variables.
- Trailing CR / LF / tab are stripped explicitly before "ends with" checks.
- Idempotency: a business key or request id so a retry does not post twice; retries bounded, outside any EML or commit loop.
- Before designing a per-plant / per-day call, check what the endpoint really filters by; filter in ABAP where it does not.

- By context: classic code uses a destination (never a URL with host and credentials in code) and the classic HTTP client, closed after the call; cloud-language code uses an outbound service with a communication arrangement and the released HTTP client classes. Consuming OData: a generated service consumption model (typed client proxy) instead of hand-built URLs where the release has it.
- Inbound without OData: an ICF handler class that checks authorization itself and rejects modifying requests without the custom header or token; prefer a RAP Web API where the release has RAP.
- A remote-enabled call from RAP code never starts a new task; follow-up work goes through the background processing framework or a business event.

## 5. Logging and messages
Application log (released log API on 7.55+ where available, the classic log function modules otherwise) with an object / sub-object, one log per business action, saved by the caller's unit of work. Messages from a message class; an exception class carrying the message for errors that cross layers.

## 6. Closing checklist
- [ ] API chosen by section 1; release state from the card; gap recorded when not released
- [ ] exactly one owner of COMMIT / ROLLBACK named in the plan; none in exits, handlers, loops
- [ ] every return table and sy-subrc evaluated as section 3 says; result read back after commit
- [ ] failure of step n: what happens to steps 1..n-1 is written down
- [ ] remote calls: destination, timeout, status and content check, bounded retry, idempotency key
