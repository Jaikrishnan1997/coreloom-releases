# Self-check by eye: behaviour definitions and access controls (reference of coreloom-abap-coding)

Status: 7.58. No offline tool reads these two kinds of source: abaplint accepts a broken behaviour definition and a broken role without a message (tried with broken sources, 2026-11-12), and no gate line checks them before the card - SAP reports their errors only at activation.
So walk this list on the text you are about to send. Rules proven live are marked; the rest is doc.

## 1. Behaviour definition - header and entities
1. First statements in this order: implementation type (`managed implementation in class zbp_... unique;` / `unmanaged ...` / `projection;`), `strict ( 2 );`, then `with draft;` (base) or `use draft;` (projection) when any entity has a draft table. Every statement ends with a semicolon; a closing brace has none.
2. `define behavior for X alias Y`: X is the entity name exactly as its view declares it; one block per entity of the composition tree, none missing, none extra.
3. Root: persistent table, draft table, etag master, `lock master total etag F`, authorization master ( global and / or instance ). `total etag` stands directly after `lock master` (proven: error otherwise). The total etag field and the etag master field are two different elements.
4. Child: `lock dependent by _P`, `authorization dependent by _P`, own etag. _P is the child's to-parent association, and the child block declares `association _P { with draft; }`.
5. Table names: the persistent table is the view's data source; each draft table name is unique, at most 16 characters, and its table is in the plan with one field per view element.
6. Every name in `field ( )`, in a trigger list, in side effects and on the left of a mapping is an element of THAT entity's view; the right of a mapping is a field of the persistent table. Each persisted element whose name differs from its table field is mapped.
7. `numbering : managed` only on a single key element of the 16-byte UUID type, and that element is readonly.
8. `create;` only on the root. A child is created through `association _C { create; with draft; }` in its parent - the parent block has one such line per composition.
9. An action on an authorization-dependent entity, and a create by association that should follow the parent's update check, carry `authorization : update` (proven).

## 2. Behaviour definition - logic and draft
10. Validations are `on save` only; determinations `on modify` or `on save`; each trigger list holds `create;` and / or `update;` and / or `field A, B;` with real elements.
11. Each `field ( mandatory )` element has a validation: mandatory is a UI marker.
12. With draft: `draft action Edit; Activate optimized; Discard; Resume;` and `draft determine action Prepare { ... }` exist on the root. Prepare lists EVERY validation of EVERY entity, a child's as `Alias~name`.
13. One `side effects { }` block per entity (a second one is refused - proven); every action and every derived field appears in it.
14. Nothing from the list "newer than 7.58" (`rap-services-errors.md` section 2); below 7.58 the release's subset.
15. Element names: at most 30 characters, no dictionary reserved word (the draft field carries the name), compound words rather than single ones.

## 3. Behaviour definition against the pool (the most common activation error)
Write two lists and compare them line by line:
| In the definition | Must exist in the pool as |
|---|---|
| authorization master ( global ) | METHODS ... FOR GLOBAL AUTHORIZATION ... FOR Alias |
| authorization master ( instance ) | METHODS ... FOR INSTANCE AUTHORIZATION ... FOR Alias |
| any `features : instance` | METHODS ... FOR INSTANCE FEATURES ... FOR Alias |
| any `features : global` | METHODS ... FOR GLOBAL FEATURES ... FOR Alias |
| action a | METHODS a FOR MODIFY IMPORTING keys FOR ACTION Alias~a (with RESULT when the action has one) |
| determination d on modify / on save | METHODS d FOR DETERMINE ON MODIFY / ON SAVE IMPORTING keys FOR Alias~d |
| validation v | METHODS v FOR VALIDATE ON SAVE IMPORTING keys FOR Alias~v |
| precheck on an operation | METHODS ... FOR PRECHECK |
| draft action with additional implementation | METHODS ... FOR MODIFY ... FOR ACTION Alias~Resume (or the action named) |
| unmanaged save / additional save, late numbering | a saver class (inherits from the saver base class) with the matching method |
Nothing for: draft actions without additional implementation, determine actions, create / update / delete in a managed object, managed numbering. One handler class per entity (lhc_ + alias); every declared method is implemented, and never empty.

## 4. Projection behaviour
16. `projection; strict ( 2 ); use draft;` (+ `use side effects;` on 7.58) - draft and side effects only when the base has them.
17. Every `use` names something the base definition declares, with the same spelling; the determine action is used when the UI calls it; draft actions: Edit, Activate, Discard, Resume, Prepare.
18. Same aliases as the base; `use etag` on each entity; `use association _C { create; with draft; }` only where the base allows the create.
19. The projection views redirect every composition and to-parent association the definition uses.

## 5. Access control (role)
20. Header: label (plain English describing the access, e.g. 'Access to requests' - no object names or placeholder-looking values), `@MappingRole: true`, `define role` with the SAME name as the entity, `grant select on` the entity's exact name, the grant ends with a semicolon inside the braces.
21. The view carries the authorization check #CHECK. Value-help views on fixed values: not required. An analytical query and a custom entity take no role.
22. PFCG condition: `where ( E1, E2 ) = aspect pfcg_auth( OBJECT, FIELD1, FIELD2, ACTVT = '03' )` - the object exists and has exactly these fields (read it; a wrong field is an activation error); the number of elements on the left equals the number of fields without a literal, in the same order; each element exists in the entity, or is reached by a to-one association path.
23. No rule without a condition and no "or true" left from a test: either gives everybody everything.
24. Inheriting role: `where inheriting conditions from entity B;` - B has an active role, and B's role is activated BEFORE this one. Proven: in the same activation the inheriting role gets no conditions and only a warning; activate it once more alone and read the warning again.
25. A condition on a field the user fills later (draft with an empty plant): decide whether an initial value must pass, and test it.
26. Proof after activation: row count as an unrestricted user against the count as a restricted user; a role that changes nothing is a finding.

## 6. Closing checklist
- [ ] sections 1 to 4 walked for every behaviour definition in the plan, section 5 for every role
- [ ] the two lists of section 3 were written out and match in both directions
- [ ] the plan's reason says: "behaviour definition and roles checked by eye - no offline check exists"
- [ ] activation messages are read bottom-up: one inactive root invalidates every derived-type line of the pool
