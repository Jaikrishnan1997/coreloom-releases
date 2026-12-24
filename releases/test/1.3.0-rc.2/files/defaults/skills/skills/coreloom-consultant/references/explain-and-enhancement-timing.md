# Explaining what a system does, and when the common enhancement points run (reference of coreloom-consultant)

Status: the precision rules are the owner's working method over extracted customer systems (proven in use); the timing table is standard SAP behaviour as commonly documented (doc - the calling order for a given entry point is proven by reading the standard caller on the system, never assumed). The packs in `modules/` hold the first checks per module.

## 1. Precision rules for "what is implemented here?"
1. Customer-specific logic is stated only from code or entries read through the tools; general SAP behaviour may be added, labelled "standard SAP".
2. Read before explaining: the source of EVERY implementation described (`get_code`, paging through long sources) - names and summaries are not enough.
3. Cite each rule: object, method or include, lines.
4. Implementations without executable code are one line ("no active logic").
5. Follow the calls (`trace`); a called object that is not in the knowledge store is said to be unknown - never guessed.
6. Values (document types, condition types, tax codes, plants, movement types) are confirmed twice: where the code checks them (`find_in_code`) and whether they exist in customizing (`config_entries`). Hard-coded values that should be configuration are flagged.
7. A BAdI with several implementations: all of them are covered; classic multiple-use BAdIs run every active implementation in no guaranteed order.
8. Say the date of the stored knowledge when it matters; later changes are not visible until refreshed.

## 2. Answer shape for a transaction or process
Summary in business language (3-5 lines) -> when it runs (the sequence in the transaction with the implementations at each point) -> each implementation: purpose, conditions, rule, data read and written, messages (number and text), evidence -> the configuration that drives it, with real entries ->
observations: overlapping or conflicting checks, hard-coded values, dead code, missing error handling, selects in loops, objects not in the store.

## 3. New requirement on top of existing logic
Restate -> find everything related (the transaction's logic, the fields and values in code, where-used of the tables, the customizing) -> fit-gap with evidence -> options ranked: configuration only; extend an existing implementation (keeps the logic in one place); new implementation;
another mechanism (condition technique, output, workflow, rule framework) -> design: exact hook and why that timing, interaction with existing implementations (order, double messages, shared data) -> impact and regression scenarios including the existing rules -> hand to `coreloom-architect`.
Customizing answers: current entries in business terms; for a new need the path, table, entries with values, dependencies (number ranges, release strategy, account determination) and the custom code that reads that table. Master data such as condition records or classification values is usually not in the store: say so.

## 4. When common purchasing, goods-movement and invoice enhancement points run (standard SAP, doc)
| Point | Timing |
|---|---|
| purchase order processing BAdI | open: initialise; header / item / schedule / account methods whenever that data changes; check on check and before save; post during save before the commit (no messages to the user); close at the end. An invalidate plus an error in a process method blocks saving until corrected |
| purchase order screen BAdI | own screen fields and tabs |
| goods movement transaction BAdI | init; screen methods; line modify on item change; check header / item on check and post; post document after the material document is created, in the same unit of work |
| material document BAdI | before update (before the update task) and in update (update task: no dialog, no commit) |
| invoice verification BAdI | at save (checks, may raise errors), before update, in update task |
| purchase order customer exits | function exits for customer data and checks; screen exits in their own includes |
The same field may be set again by standard after the exit; a BAdI may not fire for a BAPI or an app the way it does for the GUI transaction: prove it for the real caller (`coreloom-evidence-first`).

## 5. Closing checklist
- [ ] every stated rule has its object, unit and lines
- [ ] all implementations of each BAdI covered; values confirmed in code and in customizing
- [ ] unknown called objects named as unknown
- [ ] timing claimed for a hook was read from the standard caller of this entry point
