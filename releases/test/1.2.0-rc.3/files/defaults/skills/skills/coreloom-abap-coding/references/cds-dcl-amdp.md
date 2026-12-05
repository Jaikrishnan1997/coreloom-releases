# CDS views, access control, table functions and AMDP (reference of coreloom-abap-coding)

Status: the rules and error texts are proven on S/4HANA 2023 (7.58) unless marked. View entities exist from 7.55; from 7.40 SP05 to 7.54 only the classic DDL view with an SQL view name exists; below 7.40 SP05 there is no CDS (`coreloom-release-gate`). Table functions and AMDP need a HANA database.

## 1. Pick the entity
| Need | Entity |
|---|---|
| read model over tables or views | view entity (root view entity for a RAP root) |
| RAP consumption layer | projection view (transactional query / interface contract) |
| data computed in ABAP (API, BAPI, file) | custom entity + query class (`rap-eml.md`) |
| parameter or result structure of an action | abstract entity |
| SQL that CDS cannot express, on HANA | table function + AMDP class |
| who may see which rows | access control (role) per entity |
Layering: basic / interface view on the table -> composite -> consumption / projection. One job per view; reuse an existing view that already covers the data.
Depth: syntax per release, expression and annotation rules, value helps, analytics -> `cds-syntax-annotations.md`; AMDP and role grammar -> `amdp-dcl-rules.md`; a complete stack to copy -> `template-cds-stack.md`.

## 2. Rules that cause most activation errors
| Rule | SAP's reaction when broken |
|---|---|
| with any join, prefix every field with its source alias | ambiguous column |
| view entity: no SQL view name, no client-handling annotations, no client field in the select list | not allowed in a view entity |
| amounts carry the amount annotation naming the currency field of the SAME view; quantities the quantity annotation naming the unit field; the currency / unit field itself stays bare (its role comes from its type) | "Annotation Semantics.currencyCode is not allowed in view entities" |
| expressions that return an amount or quantity need the reference annotation too | activation error |
| CURR / QUAN fields are not CASE operands: cast to DEC inside, cast the sum back | "Data type CURR is not supported at this position" |
| key elements first and contiguous | syntax error |
| aggregate: alias + GROUP BY of every other element | GROUP BY missing |
| an alias is not usable inside the same view except through the projection prefix | unknown element |
| exposed association: every field of its ON condition is in the select list | association cannot be exposed |
| a path in WHERE or with aggregates is to-one (filter the text association by language, cardinality 1) | to-many path not allowed |
| composition: the child's association to parent exists and activates in the same group | target has no to-parent association |
| UNION: same aliases and keys in every branch | syntax error |
| labels at most 40 characters (entities and roles) | warning "too long" |
| cast to the identical type | warning; the session date variable needs no cast in date functions |
| SQL keywords are not data-source aliases | parse error |
| custom, abstract and table-function element lists end every element with a semicolon | syntax error |
| a custom entity carries no access-control annotation | "used at wrong position (wrong scope)" |
| projection views: do not switch off propagated annotations (currency / unit references are lost) | amounts without reference |
One wrong annotation in a base view fails every view above it ("data source does not exist or is not active"): read the problems bottom-up and fix the lowest object.

## 3. Annotations that matter for correctness
- Entity: label, access control check (CHECK with a role; NOT REQUIRED only with a written reason; MANDATORY without a role fails at runtime), metadata extension allowed for UI-facing views.
- Performance annotations (service quality, size category, data class) on every new view: chosen from the real row counts, not copied. Coreloom's gate line "CDS performance annotations" reports missing ones (`cds_usage_scan`).
- Text: the text element annotation on the code field, the text association filtered by language. Value help: the value-help definition on the consumer field, the help view exposed in the service.
- Analytics (cube, dimension, query) only when an analytical consumer exists; aggregation defaults on measures.
- UI annotations never in the view: in a metadata extension (`coreloom-ui5`).

## 4. Access control (DCL)
```
@EndUserText.label: 'Stock by plant'
@MappingRole: true
define role ZI_StockByPlant {
  grant select on ZI_StockByPlant
    where ( Plant ) = aspect pfcg_auth( M_MATE_WRK, WERKS, ACTVT = '03' );
}
```
- One role per entity that holds restricted data; the authorization object and its fields are read from the system first (an unknown field is an activation error).
- Projection / consumption view: inherit (grant select on ZC_X where inheriting conditions from entity ZI_X) - but activate the inherited role first. Proven: activated in the same group, the inheriting role got NO conditions and a warning only; rows were visible to everyone. Coreloom orders this; verify by a data preview with a restricted user or the role's where-used.
- A literal condition (company code = '1000') is not an authorization. Full access for a technical consumer is a separate role decision, never "where 1 = 1" as a shortcut.
- An access control filters silently: the test for a role is a count with and without authorization.

## 5. Table function + AMDP (HANA only)
- When: window logic, complex set operations, SQLScript procedures - after a view entity was shown not to do it. An AMDP is harder to test and to transport-check; say why in the plan.
- The table function and its AMDP class activate together (one group). Wrapper views activate after them.
- Client handling: UNVERIFIED on 7.58 - three statements that do not agree. Never treat one as a rule; write form (a), read SAP's answer, record it.
  - Documentation (7.58 keyword pages as read by the owner): both forms are valid. (a) client-dependent + session-variable algorithm, no client parameter, the AMDP filters every source by the CDS session client.
  (b) algorithm left at its default, a first parameter of type client annotated as the client system field (it cannot be passed by the caller), the AMDP filters by that parameter. The annotations for inherited or automated handling are not allowed on table functions. SAP's AMDP page prefers (b) because the session client is only reliable for calls from ABAP.
  - Public sources agree that both exist (read November 2026): SAP's ABAP cheat sheet on AMDP shows form (a) and advises against the system-field parameter; the 7.54 keyword page shows form (b). Neither settles what 7.58 on this system accepts.
  - Observation 1 (758): a function with a client parameter lacking the system-field annotation was refused ("No annotation @Environment.systemField: #CLIENT for client parameter"); form (b) activated. The owner's existing table functions use form (a).
  - Observation 2 (758, one object, recipe R002): "@ClientHandling not allowed on table function".
  - Live check that settles it: probe P15 in `coreloom-knowledge-graph` (three small table functions in a test package; exact messages and client-leak counts recorded). Until it has run, a plan with a table function says "client form unverified" in its reason and the data preview compares the row count with a direct count of the source for the logon client.
  - In every form: first return element the client; every source filtered and every join carrying client equality; one form per function, never mixed.
  - SAP's page: https://help.sap.com/docs/abap-cloud/abap-keyword/abap-cds-definition-of-client-handling-for-table-functions
- AMDP method: BY DATABASE FUNCTION FOR HDB LANGUAGE SQLSCRIPT OPTIONS READ-ONLY USING every table and view it reads (a missing USING entry is an activation error). Interface marker for HANA on the class.
- Inside SQLScript: no SELECT *, explicit client filter on every source, no dynamic SQL from input, declare result column types exactly as the return structure. Column names are the table's real field names: the client field of a table built by the pack's rule is `client`, of an SAP table `mandt` - read it.
- Replacing an old report: keep its join kinds and filters exactly (inner against left outer, movement-type filters inside the function); compare row counts with the old result before calling it equal.

## 6. From classic DDL view to view entity (7.55+)
Remove the SQL view name and the view-only annotations (compare filter, buffering, preserve key, client handling); currency / unit reference annotations instead of the Boolean semantics; check every consumer (where-used) - the SQL view name disappears for ABAP SQL consumers.

## 7. Closing checklist
- [ ] entity kind justified; an existing view was searched first
- [ ] every field prefixed in joins; keys first; amounts and quantities annotated in the same view
- [ ] label <= 40 characters; access control decided and its role in the same plan, inherited roles ordered
- [ ] performance annotations set from real counts
- [ ] data preview answers with the expected row count (compare with the source or the report replaced)
- [ ] table function: client form as section 5 (unverified: preview count against the source), AMDP class in the same activation group, USING complete (`amdp-dcl-rules.md`)
