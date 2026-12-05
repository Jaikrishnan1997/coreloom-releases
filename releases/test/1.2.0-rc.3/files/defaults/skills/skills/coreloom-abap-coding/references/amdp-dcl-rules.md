# AMDP and access control in depth (reference of coreloom-abap-coding)

Status: from the owner's reading of the 7.58 keyword documentation (doc) and his table functions on S/4HANA 2023 (proven where said). AMDP needs a HANA database; on ECC without HANA there is none. When to choose a table function, and the two client-handling observations: `cds-dcl-amdp.md`.

## 1. AMDP: use it last
SAP's own guideline: no AMDP where ABAP SQL or CDS can do the job - it is not faster for SQL that ABAP SQL can express. Reasons that hold: window logic a view cannot express, multi-step set logic that would move mass data back and forth, a HANA-only function.
"Latest record per key" for one date is MAX + GROUP BY in a view entity, where the consumer's WHERE is pushed below the aggregation; a table function is computed on its whole input before the outer WHERE.
What an AMDP does NOT have: implicit client handling, the table buffer (and buffer synchronisation on writes), access control, authority checks, ATC or unit-test coverage of its SQLScript, test methods (7.58). So: thin SQLScript, a public ABAP wrapper for validation and authorization, the call behind an interface for tests.

## 2. Class and method rules
| Rule | Detail |
|---|---|
| class | global, with the HANA marker interface; edited in ADT only; constructors are never AMDP |
| method for a CDS table function | static, public section, declared FOR TABLE FUNCTION with no parameters; one method per function; not in an interface |
| implementation | BY DATABASE FUNCTION (or PROCEDURE) FOR HDB LANGUAGE SQLSCRIPT; READ-ONLY must be stated for every function; USING lists every dictionary table, CDS entity and other AMDP method used - and nothing unused |
| names in USING | CDS entities by their CDS name (once one is named so, all are); never the SQL view name; classic DDL views are not client-safe and not usable, view entities are |
| quoted names in SQLScript | must be UPPER CASE; unquoted names are case-insensitive |
| result | columns equal the function's return list in name, order and type; the client element is first and is not part of the ABAP row |
| procedure parameters | passed by value, fully typed, elementary or tables of flat structures; optional only for importing; no RETURNING; RAISING only the AMDP exception classes - declare the AMDP error class or every failure is an uncatchable dump |
| function parameters | importing plus RETURNING only; no exceptions - a failing table function surfaces at the consumer as an SQL exception |
| not allowed inside | COMMIT / ROLLBACK, DDL, writes to buffered tables, setting session variables, recursion; dynamic SQL is "strongly discouraged" (injection, no existence check) |
| types | date and time fields arrive as character strings - convert before date arithmetic; ABAP decimal float cannot be calculated with on the database - type such parameters with dictionary decimal-float or real date types; enumerations not allowed in signatures |
| syntax check | runs against the installed HANA revision and the database user's privileges: an error on one system only is a revision or privilege question |
SQLScript style: table variables and set operations, explicit column lists (never the asterisk), parameters and business filters in the FIRST select, the client filter and client join condition on EVERY source, no cursors or row loops.

Allowed in (AMDP):
| Construct | Allowed in | Never |
|---|---|---|
| `BY DATABASE PROCEDURE` | static or instance methods (also implemented interface methods, e.g. AMDP BAdIs) of a global class with the HANA marker interface; called from ABAP like a method | constructors; table-function methods; non-HANA databases |
| `BY DATABASE FUNCTION ... FOR TABLE FUNCTION` | the static public method declared FOR TABLE FUNCTION; consumed only through its CDS table function (wrapped in a view entity) | called directly from ABAP |
| other AMDP functions | only from other AMDP methods, listed in USING (verify on your release) | called from ABAP |
| `OPTIONS READ-ONLY` | every function; procedures that do not write | - |
| ABAP Cloud packages | AMDP with released objects only (verify on your release) | - |

## 3. Order of activation and transport
1. The table function first (its method must not exist yet at the first activation on some systems - Coreloom activates function and class as one group and reports what SAP answers).
2. The class with the method.
3. Wrapper view entities, roles, consumers.
Function and class travel in one transport: imported separately the function is unusable until the class arrives. Changing the return list: function first, then the method's select list.
Always wrap a table function in a view entity for associations, amount / quantity references, the role and any service; consumers never read the function directly.
Reading it in ABAP SQL: field list, parameters passed, and the database-feature pragma for table functions on the statement; the buffer is bypassed.

## 4. Client options of AMDP procedures (7.58 doc)
- Preferred for procedures: pass the client as an importing parameter and filter with it on every source. The session client is reliable only when the call comes from ABAP.
- Declaration options: session client taken from a parameter, session client = current, or client independent (may use only client-independent objects). A method that reads a classic DDL view whose client handling uses the session variable must declare the session-client option and then adds no own client filter.
- A method without an option may call only methods without an option; "current" may call anything.

## 5. Access control: grammar and rules
```
@EndUserText.label: 'Access for ZI_Order'
@MappingRole: true
define role ZI_Order {
  grant select on ZI_Order
    where ( SalesOrganization, DistributionChannel ) =
            aspect pfcg_auth( V_VBAK_VKO, VKORG, VTWEG, ACTVT = '03' )
      and CreatedBy = aspect user;
}
```
- Elements map to the authorization fields in order; literal-restricted fields (the activity) follow. An empty element list before the PFCG aspect means "the user has any such authorization" (a start check).
- Full authorization on a field sends no condition - rows with NULL pass too; add "is not null" where that matters. Many authorization values produce very large statements.
- Several rules on one entity are ORed; a rule without WHERE gives full access and overrides the others. Keep one rule per role and one role per source.
- Only the entity read directly counts: roles of the views underneath are NOT applied. A view on a released SAP view needs its own role.
- Access control check values: not required (role used if present), check (the same plus a warning when no role exists), mandatory (runtime error without a role), not allowed (role ignored).
- Roles are possible for view entities, classic views, projections, hierarchies and table functions - not for custom or abstract entities: there the query class reads a protected view or checks itself.
- Keys of the protected view must be unique or the filter misbehaves.
- The emergency user bypasses every role; in an update task the PFCG aspect behaves like full authorization and reading with an active check can dump.
- User conditions: element = aspect user (own records). Literal conditions on elements, session variables, BETWEEN, LIKE, initial / null tests.
- Inheritance (7.53): grant select on the consumer WHERE INHERITING CONDITIONS FROM ENTITY base, with replacements for renamed elements. If the base has no role the result is "true" with a warning. If an inherited condition does not fit (field missing), all inherited rules are dropped.
- Projection rule (7.58): grant select on the projection AS PROJECTION ON base FALLBACK ASSOCIATION to the base - conditions of the base apply directly when all elements exist in the projection.
- Conditional rules with IF / ELSE and switchable roles from 7.57; optional elements from 7.56.

## 6. Explicit check or access control
| Situation | Use |
|---|---|
| report or API reads through an own view | role with the PFCG aspect on the organisational level; rows are filtered automatically |
| reads tables, an AMDP or a table function directly | explicit authority check (`clean-design.md`) or read through a protected wrapper view |
| reads released SAP views that carry SAP's role | already filtered - fewer rows may be authorization, not data; no privileged access unless the code checked itself |
| technical job must see everything | privileged access plus a written reason and a check of who may run the job |
| change through a RAP object | authorization in the behaviour definition and its handler (`rap-eml.md`) |
Default: every own view that exposes business data has check + role; "not required" only for value helps on non-sensitive data, text views and technical helpers, with a comment saying why.

## 7. Testing
- View logic: the CDS test environment for the view under test - create once, clear doubles per test, insert rows typed like the sources, destroy at the end. Edge rows: outer-join miss, duplicate keys, currency / unit pairs, boundary dates, every CASE branch. Access control is not applied in these tests unless switched on.
- Role: a count with a restricted user against a count with privileged access; a data preview that shows fewer rows than expected means a role filters.
- AMDP: through the wrapper view with the CDS test environment, or by doubling the interface in front of the AMDP call.

## 8. Troubleshooting
| Symptom | Cause |
|---|---|
| "method does not exist" on the function | class not active yet: activate the class, then the function again |
| column count or type mismatch | select list differs from the return list - cast in SQLScript |
| rows of other clients | a source without client filter or a join without client equality |
| slow with an outer WHERE | the function computes everything first: move the filter into a parameter or use a view entity |
| row count differs from the report replaced | inner against left outer join, or a business filter moved outside |
| syntax error naming a mixed-case quoted name | quoted names in upper case |
| role activates but filters nothing | inherited from a base without an active role (order), or a full-access rule exists |

## 9. Closing checklist
- [ ] AMDP justified in the plan against a view entity; SQLScript set-based with explicit columns
- [ ] READ-ONLY, complete USING with CDS names, AMDP error class declared on procedures
- [ ] one client strategy, applied to every source and join
- [ ] function + class in one activation group and one transport; wrapper view carries role and references
- [ ] role: fields read from the authorization object, order correct, activity literal set, one rule
- [ ] inherited roles activate after their base; count with and without authorization planned
