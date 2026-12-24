---
name: coreloom-reuse-first
description: Use before designing any new custom object or enhancement - find what the client already has for the requirement (custom programs, classes, function modules, tables, BAdI and exit implementations, appends, customizing) and decide reuse, extend or new with evidence. Also for a package inventory or an impact map. Not the quality audit of that code (coreloom-code-audit).
---
# Reuse first: what exists before what is built

Release scope: every release; on ECC step 4 of section 3 reads "an SAP BAdI or customer exit not yet used" (`coreloom-release-gate` section 5).

Every design starts with an inventory of the neighbourhood; "new" has to be argued.

## 1. Search the neighbourhood
From the requirement take: module, process step, transaction or app, business object, the SAP tables and APIs involved. Then:
- **What runs there today:** `tcode_logic` for the transaction (implemented BAdIs, exits, enhancements, the customizing they read), `overview` and `search` by business words.
- **Custom objects on the same data:** `where_used` / `sap_where_used` on the SAP tables, APIs and data elements involved; `coreloom_knowledge_search`, `coreloom_knowledge_graph_query` for objects of the same purpose; `sap_search_objects` by the client's naming pattern.
- **Enhancement spots already taken:** `sap_enhancement_options` on the target, and for each implementation found: active or not, what it does, who owns it. A second implementation of the same exit or a second append on one table is a design decision.
- **Customizing that may already cover it:** `config_tables` / `config_entries` for the area; ask the consultant role whether standard configuration answers the requirement (`coreloom-consultant`).
Record what was searched and with which terms; "nothing found" is only valid with that list.

## 2. Judge each candidate
| Question | Evidence |
|---|---|
| Does it do the same job? | source read (`sap_read_source`), not the name |
| Is it alive? | where-used count, last change and transport, dumps, a recorded use |
| Is it fit to build on? | ATC state, tests, clean-core level, owner |
| What breaks if it changes? | `coreloom_knowledge_impact`, callers, interfaces, jobs |
Score each: **reuse as is** (call it), **extend** (add a parameter, a branch, a field - with the impact list), **wrap** (new thin object around it), **replace** (it is dead or unsafe: say why), **unrelated**.

## 3. Decide in this order
1. Standard configuration. 2. An existing custom object as is. 3. Extend an existing custom object or implementation. 4. A released SAP extension point not yet used. 5. A new object. Each step down needs one line on why the step above does not work, with the object that proves it.
This ladder runs before the clean-core verdict and feeds it: step 1 answers its gate CC1, the candidates are the input of CC0 (`coreloom-clean-core-verdict`); both go on the same card.
**Scope of reuse:** a customer object that belongs to another app or feature (even in the same package, e.g. another app's data element for a new field) is not a reuse candidate for this app unless the person asked for it by name: create this app's own (in a spec: give the field a type). A reuse the person asked for goes on the card as a cross-app dependency; `coreloom_assess` refuses the other.
When an existing implementation of an exit is extended, the new logic goes into its own method or include behind one clear call, with its own switch condition; the existing behaviour stays byte-for-byte for every other case and gets a regression test.

## 4. Inventory of a package (on request)
One table: object, type, purpose in one line (from source, or "not read"), size, last change, callers inside / outside the package, tables written, ATC state, verdict (keep / fix / merge with X / candidate to retire). Read the most-used objects in full; mark the rest machine-checked only (`package_check`, `test_atc`). Retirement is always a person's decision - nothing is deleted.

## 5. Relation and impact map (on request)
Nodes: custom objects, the SAP objects they touch, tables, transactions, jobs, interfaces. Edges: calls, reads, writes, enhances, is started by. From `coreloom_knowledge_graph_query` / `coreloom_knowledge_path` and where-used; state the knowledge store's date (`coreloom_knowledge_status`) and refresh on request only (`kb_refresh` asks first).
For a planned change list first-order and second-order users, the tables whose content changes, and the tests that cover the path.

## 6. Output
On the constraint card: candidates found, the verdict per candidate with evidence, the decision and its reason, the impact list, the searches run. Offer `save_analysis` for every object read. The architect (`coreloom-architect`) does not start an object list before this section exists.
