# RAP: behaviour definition, behaviour pool, EML, custom entity, service (reference of coreloom-abap-coding)

Status: proven on S/4HANA 2023 (7.58) unless marked. RAP exists from 7.54; strict mode, draft and later features per release are unverified below 7.58 - read the keyword on the system (`coreloom-release-gate`). On ECC there is no RAP: Gateway (SEGW) service or classic code.

## 1. Decide before the object list
| Question | Options | Default |
|---|---|---|
| who saves | managed / managed with unmanaged save / unmanaged | managed for own tables; unmanaged or action-only when a BAPI or SAP document does the posting |
| draft | with / without | with draft for editing UIs (side effects, validation messages while typing); without for APIs and action-only objects |
| key | UUID with managed early numbering / semantic number | UUID key; a business number from a number range in an on-save determination or late numbering - never highest value + 1 |
| read-only data from ABAP | custom entity with query class | when the data is not in a table or view |
Depth: numbering, etag, draft, authorization, messages, save phases -> `rap-behaviour-rules.md`; scenarios, what each release has, bindings, query-class contract, error catalogue -> `rap-services-errors.md`;
an object to copy (five files, checked as one) -> `template-rap-bo.md`, `template-rap-bdef.md`, `template-rap-messages.md`, `template-rap-pool.md`, `template-rap-test.md`; by-eye check of the definition -> `selfcheck-bdef-dcl.md`.
Objects, bottom-up (the layers of `coreloom-dependency-build`): tables + draft tables -> root / child view entities -> behaviour definition -> behaviour pool -> projection views -> projection behaviour -> metadata extensions -> service definition -> service binding -> publish.

## 2. Behaviour definition, strict(2)
```
managed implementation in class zbp_r_order unique;
strict ( 2 );
with draft;
define behavior for ZR_Order alias Order
persistent table zorder_h
draft table zorder_h_d
etag master LocalLastChangedAt
lock master total etag LastChangedAt
authorization master ( global, instance )
{
  field ( numbering : managed, readonly ) OrderUuid;
  field ( readonly ) LocalLastChangedAt, LastChangedAt, CreatedBy;
  field ( mandatory ) Supplier;
  create; update; delete;
  association _Item { create; with draft; }
  action ( features : instance ) release result [1] $self;
  determination setNumber on save { create; }
  validation checkSupplier on save { create; field Supplier; }
  draft action Edit; draft action Activate optimized; draft action Discard; draft action Resume;
  draft determine action Prepare { validation checkSupplier; validation Item~checkQuantity; }
  mapping for zorder_h corresponding { OrderUuid = order_uuid; Supplier = lifnr; }
}
```
Header clause order in the whole pack (its only home): persistent table, draft table, etag master, lock master total etag, authorization master - the order SAP's object generator writes. SAP's reference scenario writes lock, authorization, etag; both are SAP-delivered, so both are taken as valid (doc), the pack writes one. Enforced by SAP: total etag directly after lock master.
Rules strict mode enforces or the runtime punishes:
- Everything is declared: operations, every association with draft, all draft actions, Prepare listing every validation of every entity (else draft users never see the messages).
- Two different time stamp fields: total etag on the root's last-changed, etag master on the local last-changed.
- Children: lock dependent and authorization dependent by the parent association; the parent key field read-only; own etag.
- "mandatory" is a UI marker, not a check: each mandatory field has a validation.
- An action on an authorization-dependent entity needs authorization : update (or its own handler).
- Element names must not be dictionary reserved words: the draft table field carries the element name.
- Explicit mapping where view and table names differ.
- Projection: projection; strict ( 2 ); use draft; use side effects; then use create / update / delete / use action for each exposed item, with use etag.
- Not on 7.58: default function on action parameters, formal auxiliary class, collaborative draft, global side effects.

## 3. Determination, validation, action - which one
| Need | Use | Rule |
|---|---|---|
| derive a value | determination (on modify for what the user should see at once, on save for numbers and final values) | idempotent; change only rows whose value really differs; never trigger itself |
| refuse wrong data | validation on save | set-based (one read for all keys), fills FAILED and REPORTED with the element named, clears its state area first |
| a user command | action (instance / static / factory), with feature control when it is not always allowed | result declared; messages in REPORTED |
| an explicit check button | determine action | listed in side effects for messages |
| refuse before the buffer changes | precheck | for entered values that authorization or existence decides |
Numbering: early managed (UUID), early unmanaged (handler FOR NUMBERING), late (adjust numbers in the saver; the final key exists only after save - read it back through the released view or the mapped result of the commit).

## 4. Behaviour pool
- Read and write the own object with EML IN LOCAL MODE; address instances with the transactional key (%tky); a lock handler's keys use %key.
- One READ ENTITIES for all keys at the top of a handler; loop over the result; one MODIFY ENTITIES at the end. No EML, SELECT or call per instance inside the loop.
- Messages: a message class object per business object; severity error only together with FAILED. An error reported without FAILED opens the "proceed anyway" dialog (HTTP 412) like a warning.
- Failures of a remote or BAPI step that must still be recorded: persist them as information plus a status field, not as an error without FAILED.
- No COMMIT WORK, ROLLBACK WORK, dialog statement, or call of a commit BAPI in handlers. BAPIs that must run are called in the save phase (unmanaged save / additional save), or the object is action-only with its own design for the unit of work.
- Never enqueue an SAP document in the lock handler when the posting BAPI runs in another session (destination NONE) and takes the same lock: the user locks himself out.
- No derived types in helper method signatures: declare a named type (TYPES ... TYPE TABLE FOR ...) first, or return message references and fill REPORTED in the handler.
- Writing OTHER instances (header totals, siblings) changes their etags. With draft: declare side effects (field X affects field _Parent.Total / entity _Parent). Without draft, side effects are not effective on 2023: write only changed instances, make the UI re-read, and test two consecutive changes on two different children plus the action.
- Use the context-info class for user and date instead of system fields where the object may become cloud code.

### Allowed in (RAP statements - check before the first use)
| Statement / component | Allowed in | Never in |
|---|---|---|
| EML `IN LOCAL MODE` | the BO's OWN behaviour pool (its handler and saver classes) | consumers, other BOs' pools, global helper classes |
| responses of `READ` / `MODIFY ENTITIES` | handler: pass the results on into the method's own `failed` / `reported` / `mapped` parameters; consumer: own `FAILED` / `REPORTED` / `MAPPED DATA( )` on each statement | derived response types in helper signatures (above) |
| `COMMIT ENTITIES` / `ROLLBACK ENTITIES` | the outermost EML consumer outside the RAP transaction (report, class, job, inbound wrapper); ROLLBACK only as in section 6 | handlers, saver, determinations, validations, actions, a pool's unit test |
| `%tky` | keys and results of every handler except lock; carries `%is_draft` in draft BOs | lock handler |
| `%key` | lock handler (`FOR LOCK`), mapping to the persistent table | addressing draft instances |
| `%cid` / `%cid_ref` | CREATE and factory actions inside ONE EML request; `%cid_ref` for create-by-association or later operations on that new instance in the same request | a later request (use the mapped key) |
| `%control` | `CREATE` / `UPDATE ... FROM` (flag per supplied field; `FIELDS ( ... ) WITH` sets it for you); read in precheck and save-modified (which fields changed) | - |
| `%pid` / `%pky` | late numbering, until `adjust_numbers` in the saver (verify on your release) | early numbering |
| determination `on modify` | interaction phase, right after the triggering change; may `MODIFY ENTITIES ... IN LOCAL MODE` own instances (e.g. an initial status on create) | database writes, COMMIT, MESSAGE |
| determination `on save` / validation | save sequence, determinations before validations; also in draft Prepare / determine actions where listed; a validation never modifies | values a draft user must see while typing (use on modify) |
| database writes, `RAISE ENTITY EVENT`, update task, background unit | late save only (saver `save` / `save_modified`, additional or unmanaged save) | interaction phase, early save |
| `new_message( )` / `new_message_with_text( )` | local handler / saver classes of the pool | test, helper or global classes (`template-rap-pool.md`) |
| `cl_abap_behv_aux` (current context / phase) | behaviour implementation code that must branch on the RAP context (verify on your release) | consumer code |
| `cl_abap_tx` (phase class) | non-RAP code only (`api-luw.md` section 2) | handlers and saver - RAP sets the phase |

## 5. Side effects and events (7.58)
```
side effects {
  field Quantity affects field TotalAmount;
  action release affects field Status, permissions ( action release );
  determine action checkOrder executed on field Supplier affects messages;
}
```
One block per entity; effective only in draft-enabled UI services; exposed with use side effects in the projection. Business events (event, RAISE ENTITY EVENT in the saver) for decoupled follow-up work.

## 6. EML from outside (reports, classes, tests, integration)
- Prefer a released business object interface; read its definition first (no signature card kind for behaviour definitions).
- MODIFY ENTITIES OF bo ENTITY e CREATE / UPDATE FIELDS ( ... ) WITH ... / EXECUTE action FROM ... MAPPED m FAILED f REPORTED r; check FAILED before going on.
- Then COMMIT ENTITIES RESPONSE OF bo FAILED cf REPORTED cr - once, by the outermost caller, outside any loop or retry (SLIN and Coreloom's offline rule follow calls). Check both FAILED results.
- ROLLBACK ENTITIES is reported as "Use of ROLLBACK WORK". The rule (its only home): never in a handler or saver. Allowed in two places, each occurrence marked with the rollback pseudo comment AND its reason on the same line:
  (1) the teardown of a test of an EML CONSUMER that wrote to the buffer (never a pool's own test include: Coreloom rule); (2) an outermost caller owning the unit of work with no other rollback path. Elsewhere the caller's rollback path. COMMIT ENTITIES never in a unit test.
- Draft from outside: create with %is_draft, then execute Activate; or write active instances directly when no user edits them.
- The plain COMMIT ENTITIES form passes Coreloom's lint; the BEGIN ... END form and CONVERT KEY are valid 7.58 but refused by the lint parser - avoid them unless needed.

## 7. Custom entity and query class
- Entity: define custom entity with the query-implemented-by annotation naming the class in upper case; every element ends with a semicolon; no access-control annotation.
- Class implements the RAP query provider interface. In select: honour is-data-requested and is-total-number-requested; ALWAYS consume paging (offset, page size) and sorting when the request carries them - a UI list always sends them and an unconsumed request ends in a runtime error; read filters as ranges (names in upper case, values as strings: convert to typed ranges).
- Nothing may leave select except the provider's own exception: the general provider exception class is abstract - raise a concrete own subclass or catch and report.
- Authorization inside the class (authority check) since no access control applies.

## 8. Service definition, binding, publish
- Service definition exposes the projection root, children and every value-help view. Binding type by consumer: OData V4 UI for Fiori elements with draft; V4 Web API for integration (no UI annotations, no value-help annotations); V2 only when the consumer needs it.
- A binding is created and published in the system, never delivered as a transported file; publishing a V4 service group in a customizing client can be refused - Coreloom handles the publish step and reports it.
- After publish: metadata answers and one GET per entity set (`test_odata_get`). A 403 on metadata after "published" is an authorization or service-group question, not a code error.
- Mandatory filters for big data sets (plant, date) so a list cannot read everything.

## 9. Closing checklist
- [ ] scenario table of section 1 answered in the plan; strict ( 2 ); every operation, association and draft action declared
- [ ] Prepare lists all validations; each mandatory field has one; validations set-based with FAILED + REPORTED
- [ ] no COMMIT / ROLLBACK / commit BAPI in handlers; no EML in loops; lock handler does not block the poster
- [ ] actions of dependent entities have their authorization; feature control where an action is conditional
- [ ] side effects (draft) or re-read design (no draft) for every cross-instance write; two-save test planned
- [ ] projection exposes exactly what the UI uses; value helps exposed; binding kind matches the consumer
- [ ] test class for the pool (`unit-tests.md`); EML consumers tested with a double
