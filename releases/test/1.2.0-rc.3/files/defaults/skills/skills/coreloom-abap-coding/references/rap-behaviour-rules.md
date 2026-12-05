# RAP behaviour in depth: numbering, etag, lock, draft, authorization, features, actions, messages, save (reference of coreloom-abap-coding)

Status: from SAP's RAP guide for ABAP platform 2023 and the 2023 reference scenario as read by the owner (doc), plus live lessons (proven where said). Valid for 7.58; what each lower release lacks is in `rap-services-errors.md` section 2. Design table, the strict(2) skeleton and the handler basics are in `rap-eml.md` and not repeated.

## 1. Numbering
| Variant | Declaration | Notes |
|---|---|---|
| UUID drawn by the framework | key field numbering managed + readonly | managed objects with a 16-byte raw key; the default |
| key typed by the consumer | key field mandatory on create, readonly on update | uniqueness: the framework checks active instances only - drafts and unmanaged locks need a precheck plus the same check on Resume |
| own early numbering | early numbering on the entity + a FOR NUMBERING method (for children: in the PARENT's handler) | with draft the method runs again at activation: skip instances that already have a number and return them unchanged |
| late numbering | late numbering + the saver's adjust-numbers method | gap-free numbers; managed objects from 7.57; the final key exists only after the save; never the "in place" form |
| business number beside a UUID key | readonly field + determination on save for create | number range, drawn at activation; not gap-free |
- Highest value + 1 from the table is not safe (two users, same number). Acceptable only for child positions under the locked root.
- The number-range runtime returns the HIGHEST number of the interval it handed out: first = number - returned quantity + 1. Return codes for "almost exhausted" and "fewer than requested" are handled; an exhausted range fails the instances with a message.
- A key never changes after create.

## 2. Etag and lock
- Root: lock master, total etag on the BO-wide changed-at field written directly after lock master, etag master on the LOCAL changed-at field. Two different fields - with one field the root's etag changes on every child change.
- Children: lock dependent and authorization dependent by the parent association (declared in the definition), own etag master. Projection: use etag per entity.
- The managed runtime fills the admin fields only when the view carries the admin semantics annotations and the fields are mapped.
- Create does not lock. Instance actions lock unless declared without lock; static actions never lock. The lock lasts to the end of the RAP unit of work.
- Unmanaged lock (lock master unmanaged): the lock handler enqueues; a foreign lock becomes FAILED with cause locked plus a message naming the user; a missing lock object is a dump, not a message.

## 3. Draft
- "with draft" is for the whole object. Every composition child is in the definition; associations carry "with draft"; all draft actions are declared on the root; create / update / delete exist at least as internal.
- One draft table per entity, generated from the definition and REGENERATED after every model change (generation overwrites it). Never read or write a draft table with ABAP SQL - EML only. Field names are the element names.
- Access control of the active view does not protect draft data: a draft query view with its own role where that matters.
- Keys everywhere through the transactional key; code that uses the plain key breaks when draft is switched on.
- A draft object needs an instance-feature method (Edit always asks for features), even an empty one.
- Edit copies active to draft and takes the exclusive lock; from EML pass preserve-changes true or an existing draft is overwritten. Activate runs Prepare and writes the active buffer - the database only at commit. Discard deletes the draft. Resume re-locks after the lock expired.
- Prepare never fails on validation errors (messages only, FAILED empty): after Prepare a commit succeeds - check the FAILED of Activate.
- Saving a draft runs no validation; the UI's save runs Prepare at least twice. Write determinations and validations idempotent and identical for draft and active - "Activate optimized" silently skips them otherwise.
- Delete on a draft fails (use Discard). Create and Edit in one MODIFY statement is a runtime error. Re-locking the active instance in the same transaction after activation conflicts.
- Unused drafts are removed by the life-cycle job after about four weeks.

## 4. Authorization
| Kind | Covers | Called |
|---|---|---|
| global | create, create by association, update, delete, actions | first; answers per requested operation |
| instance | update, delete, create by association, instance actions - never create or static actions | before the change, sees the PERSISTED state only |
| precheck | incoming values | before the buffer changes |
- Answer only what was requested. A draft Edit request is an update request: answer update and the Edit action together, in both methods.
- Denied globally: a message flagged as global (no key). Activities by convention: 01 create, 02 update and all actions, 06 delete.
- Actions follow update with "authorization : update" (then no own entry in the auth methods). Internal actions and functions have no authorization.
- Instance authorization reads the organisational value of the ACTIVE row (one read for all keys) - never the draft table. A new draft has no active row: the create authorization decides.
- A value the user types (plant, company code) is checked in a precheck on create and update, and again on Resume (draft action Resume with additional implementation). The precheck only looks at fields whose control flag is set and returns the content id for creates.
- Activation is not covered by authorization methods: block it with a validation. CREATE plus create-by-association through a content-id reference in one statement skips instance checks: secure with precheck or validation.
- IN LOCAL MODE (own pool only) skips access control, authorization, feature control and prechecks, and may write readonly fields.
- The authority check itself sits behind a small interface held by the handler so a test can replace it; never a hard-coded "granted".
- Allowed in: `AUTHORITY-CHECK` (through that interface) only in the global / instance authorization methods, the precheck, an activation-blocking validation and a custom entity's query class; never in the saver (late save cannot fail). Per-statement table: `rap-eml.md` section 4.
- Read access is the role on the views; a managed object applies it to EML reads too.

## 5. Field and operation control
- Static: readonly, mandatory, mandatory on create, readonly on update. Mandatory is a UI marker only - add the validation. An external EML write to a readonly field is rejected; OData ignores it.
- Dynamic: features instance on fields, update, delete, create by association and actions (create itself cannot be instance-controlled); features global on operations. One operation has instance OR global control. Not together with readonly on the same field.
- The feature method: one read with FAILED passed through, one result per key; an unknown status falls into "enabled".
- A projection can only add restrictions; the opposite of the base is a runtime error.

## 6. Actions, functions, determinations, validations
- Action kinds: instance (locks), static, internal (own logic only), factory (creates; result through MAPPED with the caller's content id; cardinality 1), repeatable (7.57), save actions.
- Check parameters first: FAILED plus a message tied to the action; then modify; then fill the declared result from a re-read (an unfilled result returns initial values). MAPPED stays empty for non-factory actions.
- A result entity other than the own one is redefined in the projection. An instance action with the own entity as PARAMETER dumps.
- Functions read only: implemented FOR READ ... FOR FUNCTION; a MODIFY in a read, function, authorization or feature handler is a runtime error.
- Determination on modify for what the user sees at once; on save for final values. Idempotent; never writes its own trigger fields; writes only rows whose value is stale; one MODIFY per call. A shared calculation is ONE internal action on the root that every entity's determination executes.
- Validation: on save only; no MODIFY inside; one state area per validation, cleared per instance before checking (one row with key and state area and no message); check tables read once for the distinct values; separate messages for "missing" and "does not exist".
- Determine action: on-save determinations and validations bundled for a button or a side effect; its FAILED keys are discarded (messages stay).
- Triggers aggregate over a request: create then update counts as create; anything then delete counts as delete.
- Handler and saver objects are re-created on nested calls: no business data in instance attributes; only stateless helpers.

## 7. Side effects (7.58; effective only in draft-enabled UI services)
- Triggers: field (several fields form a group that fires when focus leaves it), action, determine action "executed on" fields or an entity. Targets: field, all fields, a field of an associated entity, an entity, permissions, messages (OData V4 only).
- One block per entity; exposed with "use side effects" in every projection and interface definition; determine actions used there are also exposed with "use action".
- Declare one for every action (the fields and permissions it changes): newer UI5 versions re-read only what is declared. Child field to parent total: the field of the parent association as target.
- Live validation while typing: a determine action wrapping the validation plus "executed on field ... affects messages".

## 8. Messages
| Kind | Has state area | Lives | Use |
|---|---|---|---|
| state | yes | with the instance (stays until cleared; persisted with a draft) | validations |
| transition | no | in the answer of that request only | actions, authorization, failures |
- A state message carries the transactional key; child messages also the path to every ancestor (keys plus draft flag) or the object page does not show them; the element flags mark the fields.
- Not allowed as state messages: read, function, authorization, feature, lock, precheck, numbering handlers and projection-defined actions (dump).
- One message exception class per object: checked exception class with the T100 and the behaviour-message interfaces, one constant per message, typed read-only attributes, severity defaulting to error, never raised. Unit tests assert the message number against the constant.
- Free-text messages only in prototypes (no translation, no long text). The T100 long text is shown by Fiori elements.
- Every FAILED row has a REPORTED row. An error without FAILED behaves like a warning ("proceed anyway").
- Legacy and BAPI messages: one helper maps type E / A to FAILED with a cause (not found, locked, unauthorized, unspecific) and every row to REPORTED with its own severity - warnings stay warnings.

## 9. Save sequence and what is forbidden where
| Phase | Methods | May | May not |
|---|---|---|---|
| interaction | handlers | change the buffer through EML | database writes, COMMIT / ROLLBACK, update task, background unit, SUBMIT, screens, MESSAGE, CALL TRANSACTION |
| early save | finalize, check before save | last changes and checks; may fail (back to interaction) | EML modify after finalize |
| late save | adjust numbers, save / save-modified | persist; call APIs without their commit; raise events; application log | fail (only a dump is possible) - validate before; COMMIT |
- "with additional save" (framework saves, then your method) for change documents, logs, events, BAPI calls; "with unmanaged save" when existing update modules persist. In save-modified process a field only when its control flag is set; a legacy module that writes all fields gets the current row overlaid with the changed fields.
- Business events (7.57; local consumption and derived events 7.58): declared on the root, raised in the late save only.
- COMMIT ENTITIES return code: 0 saved; 4 early save failed (buffer still open - read the answers); 8 late save failed (roll back). A COMMIT WORK in a non-RAP caller triggers the RAP save: simulate first where failure must not roll back the caller's work.
- The same object must not be changed through two projections in one unit of work.

## 10. strict ( 2 ) in one list
Root is lock master and authorization master, children dependent; every entity has an etag and an authorization implementation; every operation, association and draft action declared; children only by create-by-association; parent key readonly; view entities only as data sources; functions implemented as functions; derived types only for declared operations.
Exceptions where strict(2) is not required: business-configuration objects and objects that call a few released maintenance APIs (number-range intervals, exchange rates, units).

## 11. Closing checklist
- [ ] numbering variant chosen from section 1; no highest + 1 on a root
- [ ] two etag fields; admin semantics annotated and mapped
- [ ] draft: tables regenerated, Prepare complete, feature method present, det / val idempotent
- [ ] authorization: requested-only answers, Edit = update, persisted value for instances, precheck for typed organisational values
- [ ] each mandatory field validated; state area cleared; child messages with path
- [ ] every action: parameter check, result filled, side effect declared
- [ ] nothing forbidden in its phase; late save cannot fail
