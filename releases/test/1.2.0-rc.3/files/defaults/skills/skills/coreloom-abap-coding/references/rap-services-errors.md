# RAP: scenarios, release availability, services, query provider, error catalogue (reference of coreloom-abap-coding)

Status: from SAP's RAP guide for ABAP platform 2023, the keyword release news as read by the owner (doc) and live lessons (proven where said). Rows for 7.54 to 7.57 are doc and unverified by Coreloom; the connected system's syntax check decides. On ECC there is no RAP.

## 1. Which scenario
| Situation | Build |
|---|---|
| read-only list on existing data | views + annotations + service; no behaviour definition |
| new transactional app on own tables | managed, with draft for a Fiori elements UI |
| existing function modules own the logic and the buffer | unmanaged |
| managed, but one entity is saved by existing update modules | managed with unmanaged save on that entity |
| managed plus log, event, change document or an SAP API at save | managed with additional save |
| maintain a small table like a maintenance view | singleton root + child, draft, OData V4 |
| API for another system | the same service definition with a Web API binding |
| stable API for other developers and objects | BO interface (transactional interface view + interface definition, 7.57) |
| read-only data computed in ABAP | custom entity + query class (never just to read a table) |
Order of work for managed with draft (its only home). On 7.58, from the template: ONE plan with draft from the start, in the activation groups of `template-rap-bo.md` section 7.
In two steps - managed definition WITHOUT draft and its logic first, then draft tables, total etag, Prepare, use draft - only on a release below 7.58, or when a person develops the logic step by step. A non-draft projection keeps working after draft is switched on.

## 2. Release availability (doc; "newer" = never on S/4HANA 2023)
| Release | Arrives |
|---|---|
| 7.54 (1909) | first RAP: managed / unmanaged, EML |
| 7.55 (2020) | draft, total etag, determine actions, precheck, mandatory on create / readonly on update, managed UUID numbering, virtual elements |
| 7.56 (2021) | strict mode (first version), global authorization and feature control, "authorization : update", augmentation, additional implementation for draft actions, simulation commit, permission requests, save actions |
| 7.57 (2022) | strict ( 2 ) and business events (first release UNVERIFIED - see below the table; proven only on 7.58), BO interfaces, behaviour extensions, late numbering and instance factory actions in managed objects, repeatable actions, "with full data", large objects, draft query views, field suppress, operation and several element targets in messages, filter tree in the query API |
| 7.58 (2023) | side effects, local event consumption and derived events, authorization per action overriding the master, statement-level privileged access in ABAP SQL, leading entity in the service definition, WHERE in transactional projections, static default factory action, "Activate optimized" recommended, managed instance filter |
| newer | collaborative draft, cross-BO draft and associations, default-values functions, factory actions with several results, events on child entities, authorization master on a child, behaviour auxiliary class, READ with changes, change documents in the definition, event-driven and global side effects, recommendations, tree tables from RAP metadata, RAP analytical table |
This table is the only home of "which release has which RAP feature"; other files point here. First release of strict ( 2 ) and of business events: 7.57 by the owner's reading of the release news; a public search on 2026-11-12 found no SAP page naming the release, so it stays unverified - on 2022 read the keyword on the system first.
On 2021 therefore: no side effects, no strict(2), no events, no interfaces, no extensions, no managed late numbering. On 2023 state the "newer" rows as limits: exclusive draft only, factory result 1, no backend default-values function (use the default-value annotation on the parameter entity), change documents through the change-document API in the additional save.
Code from a newer sample or a generator is checked against the "newer" row before it goes into a plan.

## 3. Service definition and binding
- The definition exposes the projection root and children, every value-help and text provider view (also those of action parameters), and names the leading entity (7.58). After a new "expose": activate the definition, publish again.
| Binding | For |
|---|---|
| OData V4 UI | Fiori elements with draft (required), singleton maintenance |
| OData V4 Web API | integration; no UI annotations or value lists in the metadata |
| OData V2 UI / Web API | only when the consumer needs V2: no deep action parameters, omitted mandatory action parameters are NOT rejected (validate in the action), draft not in full scope |
| SQL / InA | ODBC consumers / one analytical query per definition |
- Binding name at most 26 characters; type and category cannot be changed later - recreate.
- A binding is created and published per system: publishing is local to the development system; in the following systems the service is activated with the Gateway tools (V4 service group / V2 service maintenance). It is not delivered by a Git-style import.
- Decimal floating point fields in a V4 service can stop Fiori elements from working: another numeric type in exposed views.
- Labels appear only for languages in which the data elements are maintained.
- Changed action parameters not visible in the metadata: activate the behaviour or service definition again.
- A parameter typed with a CDS simple type is not supported by bindings.

## 4. Projection and interface
- Projection view: provider contract transactional query on the root; compositions redirected (child to parent first). Projection behaviour: "projection; strict ( 2 ); use draft; use side effects;" then use etag and use every operation, action, determine action, draft action and association (with draft) the role needs - delete what it must not have.
- Locking, authorization and feature control of the base always apply. Only the projection is exposed.
- Texts: projection = `@ObjectModel.text.element: [ 'XText' ]` on the code + `_X.Text as XText` (to-one, read-only, no BDEF mapping); not `@ObjectModel.text.association` there.
- Virtual elements: projection only, never key, filled only through OData (ABAP SQL and EML do not see them); the calculation class raises an own subclass of the exit exception (the base class is abstract) and uses upper-case element names.
- Aggregation annotations in a transactional projection are a service error.

## 5. Custom entity query class - the contract
- When data is requested, set the data exactly once; when the count is requested, set the total exactly once (0 if none). A Fiori list always requests both, always with paging.
- Always apply the offset and page size and the sort elements; give a default order by key for stable pages; "unlimited" page size means all rows.
- Filters arrive as ranges with upper-case names and string values - convert to typed ranges. A filter that cannot become ranges (OR across fields) raises an exception that is NOT a subclass of the provider exception: catch it in a helper and return an empty or unfiltered-by-that-part result deliberately.
- Nothing leaves the select method: the provider exception class is abstract. Helpers called from it declare no exceptions.
- A mandatory filter (plant, date) that arrives empty returns an empty result - never a full read.
- Every field the UI filters or sorts on is an element of the entity. Fill only requested elements if the system complains.
- Authorization inside the class or by reading a protected view; no role on a custom entity.
- One class may serve several entities by entity id.

## 6. Errors: symptom -> cause -> fix
| Symptom | Cause | Fix |
|---|---|---|
| "no draft persistence available" | draft table missing | declare and generate one per entity |
| error on total etag | not directly after lock master | reorder |
| second side-effects block refused | one per entity | merge |
| unknown keyword in the definition | newer than the release (section 2) | the release's alternative |
| child defined, parent lacks the association | strict needs explicit associations | declare it in the parent |
| direct create on a child | children only by association | association with create |
| function implemented FOR ACTION | strict | FOR FUNCTION |
| data source is a classic DDL view | strict allows view entities only | migrate the view |
| "Unable to interpret ACTION" in a helper signature | derived type in METHODS | named TYPES first |
| runtime error on COMMIT / ROLLBACK / MESSAGE / update task in a handler | forbidden there | move to the save phase or outside |
| runtime error: MODIFY in a read-type handler, or after finalize | phase contract | action / determination; finalize |
| dump on save: duplicate key | own numbering returned the same key | number range; idempotent mapping |
| dump in adjust numbers or save | late save must not fail | check in check-before-save |
| member data lost between handler calls | handler re-created on nested EML | no state in handlers |
| ids overwritten at activation | numbering method ran twice | skip instances that have a number |
| validation errors in Prepare but commit succeeds | Prepare never fails | check Activate's FAILED |
| validations skipped with Activate optimized | not identical for draft and active | make them kind-independent |
| old validation messages stay | state area not cleared | clear row first |
| child messages missing on the object page | no path | fill the path |
| root etag changes with every child change | one field for both etags | two fields |
| Edit allowed without update authorization | Edit not answered in the auth methods | answer Edit like update |
| changed organisational value passes | instance check sees the persisted state | precheck + Resume |
| mandatory field saved empty | marker only | validation |
| Edit button disabled or errors in a draft app | no instance-feature method | implement it |
| action returns initial values | result not filled | re-read and fill |
| mixed results / OData errors on repeated action | same instance twice | repeatable |
| value help or text missing | provider view not exposed | expose it |
| new entity set missing from metadata | not re-published | activate definition, publish |
| 412 / etag mismatch | etag field not updated | admin semantics (managed); update it in every modify (unmanaged) |
| "$batch failed", app empty | one request inside returned 500 | replay the entity sets one by one, read the dump |
| "Error occurred during execution of query provider" | paging or sort not consumed, count not set | section 5 |
| "Instances of the abstract class ... cannot be generated" | raising the abstract provider exception | never raise from select |
| memory dump behind a custom entity | mandatory filter empty, full read | empty result without the filter |
| 403 on metadata after publishing | authorization or service-group setup | not a code error - report it |
Diagnosis order for an OData error: Gateway error log -> replay the single request -> dump analysis; the generic RAP message hides the cause (`coreloom-evidence-first`).

## 7. Closing checklist
- [ ] scenario from section 1 named in the plan; nothing from the "newer" row for this release
- [ ] binding kind matches the consumer; name within 26 characters; publish step and the per-system activation named
- [ ] every provider view exposed; leading entity set where the release has it
- [ ] projection uses exactly what the role needs, including determine actions and side effects
- [ ] custom entity class meets every line of section 5
