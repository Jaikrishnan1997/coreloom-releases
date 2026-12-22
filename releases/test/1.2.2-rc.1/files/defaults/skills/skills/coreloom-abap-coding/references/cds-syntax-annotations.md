# CDS: syntax by release, expressions, annotations that are not UI (reference of coreloom-abap-coding)

Status: from the owner's reading of the CDS keyword documentation and release news for 7.58 (doc); rows marked proven were seen on S/4HANA 2023. Anything marked unverified is confirmed by the syntax check before use. Entity choice, the most common activation errors and the table-function decision: `cds-dcl-amdp.md`. UI annotations: `coreloom-ui5`.

## 1. What exists where
| Element | From | 2021 (7.56) | 2023 (7.58) | ECC (7.40 / 7.50) |
|---|---|---|---|---|
| classic DDL view with SQL view name | 7.40 SP05 | allowed | obsolete (still works) | the only kind |
| table function | 7.50 | yes | yes | 7.50 only, HANA |
| view entity, root view entity, composition, projection view | 7.54 / 7.55 | yes | yes | no |
| custom entity, abstract entity | 7.54 / 7.53 | yes | yes | no |
| typed literals, reuse of a list element through the projection prefix, UNION / EXCEPT / INTERSECT in a view entity, provider contract transactional query | 7.56 | yes | yes | no |
| CASE ... ELSE NULL, transactional interface, analytical query as transient projection, view entity buffer, string parameters | 7.57 | no | yes | no |
| cardinality in words (many to one), join cardinality, simple and enumeration types, SQL-based scalar function, access-control projection rule | 7.58 | no | yes | no |
| table entity, writable view entity, aspects, GREATEST / LEAST / logarithm / power | later | no | no | no |
On 2021 and ECC write numeric cardinality ([0..1], [1..1], [0..*]). Never mix word and numeric cardinality on one association.

## 2. Grammar traps
- No SELECT *, no ORDER BY in a view. One statement per source; the source name equals the entity name and cannot be renamed after transport.
- WHERE must not start with a parenthesis. The projection prefix is not allowed in WHERE, GROUP BY, HAVING or path filters.
- GROUP BY lists every non-aggregated element by its SOURCE name, also fields used inside an expression. HAVING: no BETWEEN, no IS INITIAL.
- AVG needs a result type. COUNT gives a 4-byte integer.
- CASE branches may be evaluated in any order on the database: a "guarded" division by zero can still fail - use the NULL-if pattern or filter earlier. CASE loses the data element unless every branch has it: cast with preserving type.
- A cast to the identical type without preserving type is a warning. Character to date is not validated. Projection views allow only the preserving-type cast.
- Untyped decimal literals are floating point: use a typed decimal literal. An untyped digit string in quotes is NUMC.
- UNION in a view entity needs the header annotation that ignores propagated annotations; same aliases, key elements and types per position; amount / quantity references repeated in the first branch.
- Association ON: source fields with the source alias, list elements through the projection prefix, target fields through the association name; no functions or paths on the right side. Target custom entity: equality and AND only.
- Composition: the child already has its association to parent; no ON; exposed once without alias. Association to parent: all parent keys, equality only, from list elements.
- Path filter: with a join type the word WHERE is mandatory; with a cardinality the filter is mandatory. Text pattern: text association filtered to one language with cardinality one.
- Parameters: no optional ones, no defaults; a system-field annotation lets ABAP SQL fill date, user, language. Use a parameter only for a value needed INSIDE the view (before aggregation, in a join, a conversion date) - otherwise the consumer filters.
- Session variables for user, client, language, system date (user date and time zone from 7.55); there is no time variable.
- Outer-join misses are NULL: wrap in COALESCE (two arguments in CDS) before calculating.
- Amount arithmetic: amount plus / minus amount stays an amount; multiplying or dividing needs the amount converted to decimal float first; results get their own reference annotation (a calculated unit where units combine).
- Functions: integer division, division with decimals, MOD (can be negative), ROUND; string concat (trailing blanks dropped), padding, trim of one character, substring; date add / between with an error mode; unit and currency conversion with an error-handling argument. Regex replace exists; other regex functions are ABAP SQL only.
- Enumeration and simple types (7.58): usable in CDS and ABAP types; not in AMDP signatures; a service binding does not support parameters typed with simple types.
- Hierarchy: a self-association with equality only; sibling order mandatory; start condition for UUID parents.
- Projection view: provider contract only on the root; header annotations are NOT inherited (access control, label, extension allowed are written again), element annotations are; an annotation that names an aliased element is redefined with the new alias; virtual elements are filled only through the RAP query, ABAP SQL returns initial;
  child redirects to parent before the parent redirects to the child.
- Custom and abstract entities: a semicolon after every element; never a data source; association element name is the association name.

## 3. Where an annotation is allowed
| Annotation family | Place |
|---|---|
| catalog, access control, client handling, environment, object model (text, foreign key, semantic key, usage type, query implemented by, virtual element), semantics (amount, quantity, admin fields), aggregation, analytics core, OData, VDM | the view source only - a metadata extension refuses them |
| UI, end-user label / quick info, search, most consumption annotations (value help definition, filter, hidden, semantic object, default value) | view source or metadata extension; UI always in the extension |
| DDIC-based view only (`define view`): SQL view name, compare filter, preserve key, client handling, buffering | not allowed in a view entity - client handling is implicit; buffering is a separate view entity buffer (7.57); migration: `cds-dcl-amdp.md` section 6 |
| table function: client handling | verified on 7.58 (live test 5 Dec): first parameter `p_clnt` with `@Environment.systemField: #CLIENT`, no `@ClientHandling.algorithm` (`cds-dcl-amdp.md` section 5) |
| query implemented by | custom entity only; no access-control annotation there |
- A metadata extension needs "allow extensions" on the entity and a layer; arrays in square brackets; a semicolon after every element; no double-dash comments; unknown element names are only a warning. It never changes activation or ABAP SQL - only what annotation consumers read. Not possible for table functions and simple types; custom entities carry their annotations in the source.
- A classic or table-function source does NOT check framework annotation spelling (a typo is silently ignored); a view entity checks element annotations strictly; extensions and roles are always checked.
- "used at wrong position (wrong scope)": entity-level annotations (searchable, semantic key, representative key, data category, usage type) on an element; element-level ones (text element, foreign key association, virtual element) on the entity; the system-field annotation on anything but a parameter; access-control or propagated-annotation settings on a custom or abstract entity;
  the fetch-values default on the consuming field instead of the value-help view.
- NULL as a value switches off an inherited element annotation.

## 4. Sets every view of that kind needs
| View | Needs |
|---|---|
| any view exposing business data | access control CHECK plus a role; label (at most 40 characters on entities) |
| basic / root view | amount and quantity references in the same view; admin-field semantics (created / changed by and at, local changed at) on RAP roots; no OData etag annotation - the etag is declared in the behaviour definition |
| projection | extensions allowed; searchable plus at least one default search element (ids and short texts only); semantic key; value-help definitions (a dictionary search help is not inherited); text element on code fields |
| value-help view | value-help data category, representative key, searchable with default search elements on code and text, result-set size XS for a dropdown, access control decided, and EXPOSED in the same service definition as the consumer |
| custom entity | the query-implemented-by annotation with the ABAP prefix and the class in upper case; no access-control and no catalog view annotations |
| role | the mapping-role annotation set to true |
Usage-type annotations (service quality, size category, data class) are set from real counts: size S under 1,000 rows, M under 100,000, L under 10 million, XL under 100 million.

## 5. Value help patterns (2023 proven in SAP's Fiori feature showcase; lower releases unverified)
- Dependent help: additional binding with usage filter (the help is pre-filtered by another field); usage result fills a second field when a value is picked; both with filter-and-result.
- Validation against the help: use-for-validation on the definition (7.58) rejects typed values that are not in the help; with more than one help on a field every definition needs a qualifier.
- Several helps on one field: the first has no qualifier, every other has one.
- Collective help (several search tabs): an abstract entity with the collective-value-help pattern lists the helps; expose it and every help it lists; validation does not work for it.
- Columns of the dialog: the display default on the help view's elements. Consumption hidden removes a field from the service entirely; UI hidden only hides it.
- Filter bar: selection type (single, interval, range) with multiple selections; mandatory; default value.

## 6. Analytics in short (queries only when an analytical consumer exists)
- Dimension: analytics data category dimension, representative key, texts by text element or text association (never both), foreign-key associations to other dimensions covering all their keys; no amount attributes.
- Cube: data category cube, at least one measure with a default aggregation (sum, min, max), foreign-key associations to dimension views that are to-one (at most one target row), each dimension field annotated with its association, a role (inheriting from the basic view), amount and quantity references, a counter as an 8-byte integer literal 1 with sum.
- Query (7.57 and later): transient view entity with the analytical-query provider contract as projection on the cube; access control NOT ALLOWED (the cube carries the role); name at most 28 characters; not readable by ABAP SQL; each calculated or restricted measure gets its own virtual currency or unit; amounts in formulas converted to decimal float;
  exposed alone through an InA binding. On 2021 the deprecated query annotation on a consumption view (unverified).
- Formula measures aggregate first, then calculate; counting "items below a limit" needs an exception aggregation over the item keys.

## 7. Errors and their causes
| Symptom | Cause |
|---|---|
| annotation not allowed in metadata extension | source-only family (section 3) |
| extension ignored | allow-extensions missing, a higher layer overrides, entity kind without extensions |
| activation error on an amount or quantity | reference missing, or its field not in the same view |
| runtime error on SELECT | access control MANDATORY without a role |
| runtime error reading a view in an update task | access control active there |
| search field has no effect | searchable missing on the entity |
| value help missing in the app | help view not exposed in the service; ambiguous helps without qualifier |
| dialog instead of dropdown | result-set size missing on the help view |
| field missing from the service | consumption hidden used where UI hidden was meant |
| warning: preserve key has no effect | obsolete on 7.58 - delete it |
| different row count after a change | join kind or cardinality changed; a to-one declaration on to-many data lets the database prune the join |

## 8. Closing checklist
- [ ] no construct newer than the release (section 1); numeric cardinality below 7.58
- [ ] every element aliased as needed; keys first, unique for the grain
- [ ] cardinality is what the data guarantees; COALESCE on outer-join fields used in expressions
- [ ] annotations in the allowed place; UI only in the extension
- [ ] the set of section 4 for the view kind is complete; value helps exposed
- [ ] label at most 40 characters; usage type from real counts
- [ ] generated SQL and data preview checked after every join or association change
