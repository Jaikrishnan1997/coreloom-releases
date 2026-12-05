# SAP Business Workflow with ABAP OO classes: IF_WORKFLOW, events, tasks, diagnosis (reference of coreloom-abap-onprem)

Status: restated from SAP's ABAP Development wiki review (29 Nov 2026), own wording; the source pages date from NetWeaver 6.20-7.00, rows marked "check" are unproven on S/4HANA 2023.

## 1. Choose the approach first
| Need | Use | Not |
|---|---|---|
| approval of a standard document (PO, PR, invoice...) | SAP's flexible workflow scenario for it (see `coreloom-architect` `coreloom-architect/references/design-method.md`) | a new classic template copying it |
| own approval / process flow on-prem | custom flexible scenario if available (check), else classic workflow built on a Z class with IF_WORKFLOW | a new BOR object type or BOR subtype |
| react to a standard event that only exists as a BOR event | keep the BOR event as trigger, do all logic in a Z class (section 7) | redefining the BOR method by delegation |
| send-mail step, user decision step, GOS attachment links | the SAP BOR types those steps expect (SELFITEM, DECISION, SOFM) | rebuilding them in a class |
Clean-core level: B (`coreloom-clean-core-verdict`). A work item is one shared item (gone from all inboxes once one agent executes it; the flow waits); a mail is a copy per recipient and the flow goes on.

## 2. Make a class workflow-capable
- Implement IF_WORKFLOW in a global class. It brings BI_PERSISTENT (FIND_BY_LPOR static, LPOR, REFRESH) and BI_OBJECT (DEFAULT_ATTRIBUTE_VALUE, EXECUTE_DEFAULT_METHOD, RELEASE). All must be implemented; empty bodies are valid, and even a pure helper class (deadline, agent list) needs the interface to be usable in a task.
- Object reference type SIBFLPOR: CATID = 'CL', TYPEID = class name in upper case, INSTID = the instance key (32 characters at most).
- Key mapping: plant = WERKS, sales order = VBELN, FI document = company code + document number + fiscal year joined. Key longer than 32: create a GUID, store GUID-to-key in a Z table with data elements (`coreloom-ddic-build`), put the GUID in INSTID.
- Build the LPOR once in the CONSTRUCTOR, keep it in a private attribute, return it from BI_PERSISTENT~LPOR.
- FIND_BY_LPOR: static; take INSTID from the passed LPOR, create the instance and return it as the result. The runtime calls it on every step: no heavy work.
- DEFAULT_ATTRIBUTE_VALUE = what the inbox shows; EXECUTE_DEFAULT_METHOD = what a click on the object does. BI_* methods cannot be task methods.

## 3. Attributes and functional methods
- Workflow sees public attributes only. Make them READ-ONLY; fill instance attributes in the CONSTRUCTOR, static ones in CLASS_CONSTRUCTOR. Structures, tables and object references are allowed.
- Only cheap, always-needed values belong in the constructor (it runs for every step and every FIND_BY_LPOR). Anything costing a SELECT that is not always needed: a functional method (RETURNING), never `SELECT SINGLE *` in the constructor.
- Functional methods replace BOR virtual attributes and may have IMPORTING parameters. Limits: one with parameters cannot be used inside a logical condition, and it cannot be used directly in a task long text - compute the value into a container element first (container operation or a background step).
- Single value: functional method; several results or errors to handle: a background task.
- Deep attribute chains are fragile: copy the nested object into its own container element (container operation step).
- Narrowing cast between class references in a binding only works with "handle errors as warning" ticked in the binding.

## 4. Tasks and methods
| Item | Rule |
|---|---|
| create / change a single-step task | PFTC_INS / PFTC_CHG, type TS, object category ABAP class, then class + method |
| dialog method | tick "synchronous object method", or the step never completes; needs possible agents (simplest: general task under agent assignment) |
| background method | background processing flag; usually static (e.g. a CREATE method returning the instance); no dialog, no COMMIT WORK in it (the workflow runtime commits) |
| asynchronous step | synchronous flag off; a terminating event (section 5) ends the work item |
| method parameters | accept "transfer missing elements" so they reach the task container; verify in workflow log -> container |
| method errors | class-based exceptions in the signature, mapped to the method's exceptions in the task; a temporary error lets the work item retry |
| agents | possible (task) minus excluded = allowed; the actual agent from the step must lie in that set, else agent resolution fails; agents by rule or responsibility, never a user name |
| test a task alone | SWUS, key in _WI_OBJECT_ID |

## 5. Events
- Define the event as a public class EVENT; parameters are EXPORTING only and rarely needed - the event container already carries the object reference and the creator.
- An event can start a workflow or a single task, end a waiting task (async pattern), or act on a running flow (wait step, restart, re-evaluate agents).
- Raise from ABAP with CL_SWF_EVT_EVENT=>RAISE (or RAISE_IN_UPDATE_TASK when the business data is written in the update task). Prefer an event to a direct start (configurable trigger, several receivers).
- Nothing is sent before COMMIT WORK of the owner of the unit of work. In a report or job: raise, then the one commit. In a BAdI, exit, update module or RAP handler: raise without committing; the caller's commit sends it (`coreloom-abap-coding/references/api-luw.md`). Whether RAISE inside the RAP save sequence delivers reliably: check on the system.
- Key passed to RAISE = the INSTID that FIND_BY_LPOR understands; object type in upper case.

```abap
TRY.
    cl_swf_evt_event=>raise(
      im_objcateg = cl_swf_evt_event=>mc_objcateg_cl
      im_objtype  = CONV sibftypeid( 'ZCL_WF_PLANT' )
      im_event    = CONV sibfevent( 'CREATED' )
      im_objkey   = CONV sweinstcou( lv_plant ) ).
  CATCH cx_swf_evt_invalid_objtype cx_swf_evt_invalid_event INTO DATA(lx_evt).
    " log lx_evt->get_text( ) in the application log; no COMMIT here
ENDTRY.
```
Parameter types and exceptions come from the signature card (coreloom_signatures), not from this fragment.
- Event parameters: get an empty container with CL_SWF_EVT_EVENT=>GET_EVENT_CONTAINER, fill name/value pairs with its SET method (container exceptions from the card), pass it as IM_EVENT_CONTAINER.
- Linkage: workflow builder SWDD -> basic data -> start events, category CL, generate the binding, activate the linkage. Type linkages are in SWE2 (view SWETYPV); a start linkage has receiver type = workflow. Deactivate linkages you only used for tests.
- Start conditions on linkages: SWB_COND. Events without code: change-document events (SWEC) accept category CL (ECC6 onwards); when the change-document key differs from the class key, write a key-conversion function with the interface of SWE_CD_TEMPLATE_OBJKEY_FB_2 and enter it in SWED. Status-management and message-control events are BOR-only (check on 2023).
- Workflow-local events (basic data, version-dependent) are raised with an event creator step and awaited by a wait step; never wait in one fork branch for an event raised in another branch of the same fork.

## 6. Containers, binding, starting from code
- Five containers: workflow, task, method, rule, event. Binding copies between compatible types: workflow -> task / rule / event (event only for event creator steps); event -> workflow / task; task -> workflow / method / rule; method -> task; rule -> workflow. Correct a wrong automatic proposal in the binding editor.
- Starting a workflow directly from ABAP when there is no event: SAP_WAPI_START_WORKFLOW (task id WS + 8 digits, container as name/value table); read its return code and message table. Not the old SWC macro + EWW_WORKFLOW_START path.
- Other SAP_WAPI_* modules (create event, work item actions) return a status, never raise - always evaluate it. Signature card first.
- Exceptions inside a flow: define in basic data, activate in a block, raise with a process control step; open items of the interrupted block end "logically deleted".
- Deadlines (latest end, requested start) need the deadline job (RSWWDHEX via SWWA; on S/4 the technical job repository, check SJOBREPO); missing job = deadlines never fire.

## 7. BOR objects inside OO code
- Reference a BOR object from a class: attribute of type SIBFLPORB with initial value CATID 'BO', TYPEID e.g. 'BUS2032', INSTID empty; set INSTID at runtime. Without the typed value the workflow only sees a generic OBJECT and offers none of its attributes.
- Calling BOR attributes or methods from a class needs the container macros (include CNTN02 in the class macros section). Keep that in one wrapper method; functional methods directly on BOR objects are unreliable - wrap them.
- Do not mass-convert running BOR flows; new ones on classes.

## 8. Program exits on a step
- Class implementing IF_SWF_IFS_WORKITEM_EXIT, method EVENT_RAISED; the event name is compared with SWRCO constants (before/after creation, execution, status change). Header and work item id through the passed IF_WAPI_WORKITEM_CONTEXT.
- Enter the class in the step's program exits tab. Inside: no COMMIT WORK, no ROLLBACK, no RFC. Typical use: audit timestamps, small container corrections.

## 9. Diagnosis order (nothing fixed before the cause is proven)
| Step | Tool |
|---|---|
| 1 customizing complete (workflow user, jobs, RFC destination) | SWU3 |
| 2 is the event raised at all? switch log on, run business process | SWELS on, SWEL; switch off again (it logs every event) |
| 3 would the event reach a receiver? | SWU0 simulates; SWE2 / SWETYPV linkage active, receiver function SWW_WI_CREATE_VIA_EVENT (check variants) |
| 4 event without the business process | SWUE, tick synchronous receiver to stop at a breakpoint in a receiver or check function |
| 5 task / class alone | SWUS for the task, debugger on FIND_BY_LPOR and the constructor |
| 6 running flow: log, container, agents, errors | SWIA / SWI1 / SWI2_FREQ, workflow log from SBWP; diagnosis entry SWUD |
| 7 background step under the workflow user | external breakpoint for that user (check SWW_BREAKPOINT, note 2197117, on the system); trace SWU8 only briefly |
| 8 binding fields lost on save | SWU_OBUF (buffer) |
A listed event of an object type proves nothing: check that some code or customizing actually raises it.

## 10. Closing checklist
- [ ] Flexible workflow / SAP scenario checked first; classic only for the recorded gap
- [ ] Class implements every IF_WORKFLOW method; LPOR built in the constructor, INSTID <= 32 characters, FIND_BY_LPOR rebuilds from it
- [ ] No heavy SELECT in the constructor; read-only public attributes; costly values as functional methods
- [ ] Event raised with the key FIND_BY_LPOR understands, exceptions caught, exactly one COMMIT by the unit-of-work owner (none in exits, handlers, methods)
- [ ] Dialog methods synchronous with agents by rule; linkage activated, tested with SWUE / SWEL, event log switched off
