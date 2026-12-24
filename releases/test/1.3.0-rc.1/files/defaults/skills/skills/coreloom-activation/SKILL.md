---
name: coreloom-activation
description: Use whenever Coreloom writes or changes more than one repository object, or any domain, data element, structure or table - plan dependency groups (header+item, projection+interface, table function+AMDP, BDEF+class, DDIC chain), activate them together in the right order, and plan DDIC changes that need table adjustment.
---
# Group activation and DDIC change planning

Release scope: proven on S/4HANA 2023. Elsewhere (`coreloom-release-gate`) the engine activates what `chg_capabilities` lists; order, data-loss classes and never dropping data hold everywhere.

## Why
Objects that depend on each other (CDS root/child via composition, interface/projection, table function <-> AMDP class, BDEF <-> behavior pool, access-control roles) often activate only in ONE activation call; one by one they stay inactive.

## Planner
1. Dependency graph from the sources being written: CDS `select from`/`association`/`composition`/`association to parent`/`redirected to`; BDEF `implementation in class`; projection <-> interface; DCL/DDLX targets; table function <-> AMDP; DDIC field -> data element -> domain, includes/appends, table -> structure; existing objects via server where-used (`sap_where_used` / ADT usageReferences).
2. Strongly connected components (cycles) = one activation call each.
3. Order: DDIC (DOMA, DTEL, STRU, TABL, TTYP) as a first separate batch -> interface CDS + BDEF + projection CDS + projection BDEF + DCL/DDLX + SRVD -> behavior pool classes -> SRVB + publish -> the rest.
4. After each call read the inactive-objects list. Loop until no progress; report what stays inactive and why.

## In Coreloom
The engine writes, group-activates and re-reads the inactive list inside an approved plan (`chg_execute`); you plan the groups and objects in the plan, you never call ADT activation endpoints yourself. The lines below explain how to read its results and errors.

## Reading the engine's activation results
- **HTTP 200 is not success.** Failure = any message type E/A/X, `activationExecuted="false"`, or objects still on `GET /sap/bc/adt/activation/inactiveobjects`. Empty body = success.
- An error, a warning or an object left inactive: read `references/activation-quirks.md` before you revise (batch
  ED064, parts left inactive, timeouts, text pool format and its second activation, role inheritance warning, locks,
  empty `parentUri`, upper-case names in transport checks).

## DDIC change planner (domain / data element / structure / table field)
The steps - where-used, SAFE / CONVERSION / BLOCKED per dependent table with its row count, group activation with a
`database_adjust` entry, the `activate_only` repair of waiting runtime objects, the adjust after "dependent tables" /
AD449, the pre-card gate rounds, helper adaptation - are in `references/ddic-change-planner.md`: read it before any
change of an existing dictionary object and on those activation messages. Always in force:
- ONE plan for a new domain / data element and the structure / table field that uses it; never split it (D46).
- The classification and the data-loss risk go on the single plan card.
- Never drop-and-recreate or delete data automatically; a `QCM<table>` of an interrupted conversion is continued, never dropped.
- Field typing, labels, reserved words and the client-field rule: `coreloom-ddic-build`.
