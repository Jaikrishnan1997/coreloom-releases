# RAP extensibility: enabling an object and writing the extension (reference of coreloom-clean-core-verdict)

Status: restated in own words from SAP's help on extending RAP business objects (ABAP Cloud / cross-product documentation, read in full 29 Nov 2026, demo object /DMO/R_AgencyTP); unproven live.
The documentation is written for ABAP Cloud: before generating for S/4HANA 2023 on-premise, check on the system that extension behaviour definitions, extension include views, ancestor associations and provider contracts on service definitions exist (`coreloom-release-gate`; RAP extensibility starts with 7.57).
Which option to choose and the naming rules are in `contracts-repository-extensions.md` sections 6-7; this file is the build detail.

## 1. Model
- Two roles: the enabler (owner of the object) opts in every extension point layer by layer; the extension provider uses only what was opted in - anything else is a syntax error in the extension.
- Three use cases: data model (fields, associations), behaviour (determinations, validations, actions, field behaviour), node (a new child entity with its own table and behaviour).
- An extension refers only to the original's elements and its own, never redefines original behaviour, and is always managed by the framework, also on an unmanaged object. At runtime consumers see one object.
- An extension may itself be extended (by another component): same `extend behavior for` syntax, using the extension node's name.

## 2. Release contracts on the extension points
| Object | Contract |
|---|---|
| extension include structure, extension include view, base / interface / projection views, draft query view, behaviour definition, service definition | C0 (extend), visibility for cloud development; a C0 behaviour definition must have the highest strict level |
| interface behaviour definition, interface views used by consumers | C1 (system-internal use); elements used by extensions cannot be deleted later |
| the extension's own behaviour definition | needs no release; it inherits C0 from the original and must stay stable |
Trap: an interface or projection cannot be draft-enabled once it is released for C0 - decide draft first.

## 3. Enabling: tables
- One extension include structure per node (a structure with one dummy CHAR1 field), included in the active AND the draft table; the extender extends this structure once and both tables get the field.
- Annotations on the structure: `@AbapCatalog.enhancement.category` (`#EXTENSIBLE_ANY`, `#EXTENSIBLE_CHARACTER`, `#EXTENSIBLE_CHARACTER_NUMERIC`, `#NOT_EXTENSIBLE`), `@AbapCatalog.enhancement.fieldSuffix`, `@AbapCatalog.enhancement.quotaMaximumFields`, `@AbapCatalog.enhancement.quotaMaximumBytes` (about 100 bytes per field);
  the tables get the category too. The quota is shared between enabler and extenders and enforced.
- Unmanaged object: the legacy code must carry the include through to the database (MOVE-CORRESPONDING), and change-indicator structures (CHAR1 mirrors used with BAPIs) must be enabled the same way, or extension fields are silently dropped.

## 4. Enabling: CDS views (view entities only)
- Extension include view `E_...`: selects the key from the active table; the `R_` view gets an association `[1]` to it (e.g. `_Extension`) and lists it as data source. C0 then binds only `E_` and `R_`; the views below stay free to change.
- Block `@AbapCatalog.extensibility`: `extensible: true`, `elementSuffix`, `allowNewDatasources`, `dataSources: [...]` (the aliases / associations extenders may use - frozen after release), `quota.maximumFields`, `quota.maximumBytes` (both mandatory for C0), `allowNewCompositions` (needed for node extensions). `@AbapCatalog.viewEnhancementCategory: [#PROJECTION_LIST]` on the `E_` view.
  View quotas should be above the table quota (calculated fields).
- Annotate every layer: `E_`, `R_`, the interface view (provider contract transactional_interface), the projection (transactional_query, plus `@Metadata.allowExtensions: true` so extenders can add UI annotations) and the draft query view.
- Draft: a draft query view on the draft table is mandatory for C0 and is wired in the behaviour definition with `draft table <t> query <view>`; extenders extend it too.

## 5. Enabling: behaviour
- Prerequisites: data model enabled, a behaviour interface (with `use draft;` when drafted), strict(2).
- Header `extensible;` alone allows field behaviour and actions / functions. Determinations, validations and additional save need the block form `extensible { with determinations on modify; with determinations on save; with validations on save; with additional save; }`.
- Mark each node that may be extended `extensible`; `mapping for <table> corresponding extensible` (needed when database and CDS names differ); `draft determine action Prepare extensible` (so extension validations run in Prepare and their messages reach the UI).
- Interface definition: `extensible;` (inherits the base options). Projection: `extensible;` in the header and per node; extenders can only expose base-layer behaviour there, nothing needing an implementation class.
- Standard-behaviour extensions (determinations, validations, additional save, cleanup) exist only for managed objects.
- Node extensions additionally: `allowNewCompositions: true` on `R_`, interface and projection views; the service definition annotated `@AbapCatalog.extensibility.extensible: true` and, for C0, `provider contracts` listing the allowed bindings (odata_v4_ui, odata_v4_webapi, odata_v2_ui, odata_v2_webapi, ina, sql). Managed objects only.

## 6. Extending: fields (bottom-up)
1. `extend type <include structure> with <own structure> { <field> : <data element>; }` - the name carries the extender's prefix AND the enabler's suffix; active and draft table get it at once.
2. Extend the `E_` view with the field from its table alias.
3. Extend `R_` through the `_Extension` path; then interface and projection through their data-source alias; then the draft query view from the draft table alias.
No service change: the field reaches OData once every layer has it. Rename only on the interface / projection layer (base layer: case change only). UI annotations go into the projection extension or a metadata extension. A namespace with slashes: association aliases must not start with an underscore.

## 7. Extending: behaviour
- Created on the base definition with "New Behavior Extension" in ADT; header `extension using interface <interface bdef> implementation in class <pool> unique;`, then `extend behavior for <Entity> { ... }`. The extension sees only what the interface exposes (draft fields only if it uses draft).
- Inside: validations / determinations with their field triggers, actions (an extension action must declare its authorization), and `extend draft determine action Prepare { validation <name>; }`.
- Projection layer: `extension for projection;` then `extend behavior for <Entity> { use action <name>; }`, or the action is not in the service. An action shows in Fiori only when a `#FOR_ACTION` UI annotation is attached to a field of the projection extension.
- Fixed by the original, not changeable: numbering, authorization master, concurrency control, draft, etag, strict level; no standard operation the base lacks; prechecks cannot be extended; feature control only on own elements (static only on the projection).
- A mandatory extension field is only a UI hint unless the base enabled validations on save.

## 8. Implementing the extension (ABAP)
- EML in the extension addresses the original through its INTERFACE (`READ ENTITIES OF <interface view>`), never the `R_` view; table types `TABLE FOR CREATE <interface>`, `STRUCTURE FOR MAPPED LATE <interface>`.
- `IN LOCAL MODE` skips only the extension's own authorization and feature control; the original's checks always run.
- Own `%state_area` values (not the original's), and clear the instance's state area in `reported` before adding messages; child messages use `%path` to the parent.
- Two determinations writing each other's trigger fields loop: filter out instances that already hold the target value before MODIFY.
- Factory action creating drafts: `%cid` from the key's `%cid`, `%is_draft = if_abap_behv=>mk-on`, return the MAPPED response.

## 9. Extending: a new node
1. Data model: own table (and draft table), basic and `R_` view with `association to parent` and the parent key, interface and projection views `redirected to parent`. Extend the root `R_` view with `composition [0..*] of <child>`, extend interface and projection with `redirected to composition child` (alias with the enabler's suffix);
  a `#LINEITEM_REFERENCE` facet in the projection for the object page.
2. Behaviour extension: on the root `association <comp> { create; with draft; }` and the node's validation added to Prepare; `define behavior for <child> ... using <interface child> persistent table ... draft table ... lock dependent authorization dependent etag master <field> late numbering` with `association _Parent { with draft; }`; parent key and etag fields read-only;
  late numbering in the pool (adjust_numbers).
3. Deeper than child-of-root: an `ancestor association` (with draft) for every ancestor above the parent, so lock / authorization / etag masters resolve even if the original changes them.
4. Projection extension: `use association <comp> { create; with draft; }` on the root and `use` lines for the node.
5. Service definition of type extension: `extend service <service> with { expose <projection> as <alias>; }` - without it the node is not in OData.

## 10. Activation errors and their usual cause
Missing suffix or namespace prefix; missing quota annotations; missing draft query view; base not strict(2) or no behaviour interface; trigger kind not enabled in the `extensible { ... }` block; EML on the base view instead of the interface; node exposed without the service extension.

## 11. Closing checklist
- [ ] object is released C0 / extensible for this need (`contracts-repository-extensions.md` section 6); availability on this release checked
- [ ] names: own prefix + the enabler's suffix on every field, association and composition
- [ ] every layer extended bottom-up, draft table and draft query view included
- [ ] behaviour extension uses the interface; actions declare authorization; Prepare extended for validations
- [ ] node: composition on all view layers, ancestor associations, projection and service extension
