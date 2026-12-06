---
name: coreloom-dependency-build
description: Use for EVERY development or change in Coreloom, whatever the object type (DDIC, CDS, RAP, classes, programs, function modules, services, UI5, forms, launchpad) - work like an experienced SAP developer - dependencies first, one plan with the layers bottom-up, the checks of every layer, end-to-end test, delivered only at zero errors. Not for analysis, audits or documents.
---
# Dependency-first build: the default developer workflow

Release scope: every release; which layers a system has comes from `coreloom-release-gate` (CDS 4-5 from SAP_BASIS 7.40 SP05, RAP 7-11 from 7.54; ECC: dictionary, classic code, Gateway service, UI).
Rules of a layer: dictionary `coreloom-ddic-build`, reports and screens `coreloom-classic-ui`, print forms `coreloom-forms`, apps `coreloom-ui5`, interfaces `coreloom-integration`; how to write each statement: `coreloom-abap-coding`.
Before proposing: the pre-flight of `coreloom-zero-error`, in its order - every time.

## Rule
Work as an experienced developer does (the Never list at the end), every time, without being asked.
Works with coreloom-activation (groups, DDIC change classes), coreloom-abap-onprem (syntax limits),
coreloom-atc-repair-loop (fixes) and coreloom-safety-rules.

## 1. Analyse dependencies before writing anything
- Read what exists (knowledge graph, `sap_where_used`, `sap_read_source`); reuse before building.
- New development - list every object the requirement needs, bottom-up (these are Coreloom's layers L1-L13):
  1. domains
  2. data elements (with all field labels)
  3. structures, tables (draft tables too), table types, lock objects, number ranges, search helps
  4. CDS basic / interface views with their access controls; table functions with the AMDP class
  5. CDS composite / consumption views
  6. interfaces, classes, function modules, programs the upper layers call
  7. behaviour definition
  8. behaviour pool and helper classes
  9. projection views, projection behaviour, metadata extensions
  10. service definition
  11. service binding and publish
  12. UI5 app, forms
  13. launchpad tile / target mapping, roles, transactions
- Change - start from the changed object, then its dependants by where-used, up the chain to the service and the app.
  A dependant that must still compile and work is part of the analysis even when its source does not change.
- Change of a UI5 app or a service: backend first, then the service, then the app. Check the service answers before
  touching the app.
- Every customer object a source names must exist in SAP or be in the plan. A missing one is a refusal, not something
  to add later: the gate line "Dependencies / layers" refuses the plan, naming the object and its user.

## 2. One plan, whole object set, layers written down
- Names: Before `coreloom_assess`, `chg_draft_put` or any plan propose, check every new object name against `coreloom-abap-coding/references/object-name-limits.md` (16 for tables, views, lock objects; 26 function groups and bindings; 30 most others); shorten names keeping the prefix; propose once.
- Assess first (`coreloom_assess`), then ONE plan (`coreloom_plan_propose` / `chg_propose`) with all objects of all layers.
  Big: staged (`chg_draft_put`).
  Patches: one METHOD ... ENDMETHOD. block per patch - two methods are two patches (a second block in one `replace` is refused).
  One approval covers the set. Do not split a plan to get around a check; do not propose a layer on its own unless the
  developer asks.
- In the plan's reason, list the layers in build order and, for each, what proves it works (see 4). The card shows the
  layers Coreloom computed from the references it reads in your sources ("L2 2 data elements -> L3 1 table -> L4 2 CDS
  views ..."); when they differ from yours, read the dependency again before you propose a revision.
- Objects that reference each other (header + item, mutual foreign keys, table function + AMDP class) are one group in
  their layer.
- The pre-card gate must be green before the card appears. A gate finding is yours to fix in the next round; send only
  the changed units. The same finding twice means the design is wrong: go back to the assessment.

## 3. Build and activate bottom-up: the zero-error contract and the staged run (Z1)
Coreloom orders the writes and activations itself; you do not hand-order activations.
- Card line "Error-free before SAP": every check reads passed, NOT PASSED, not checked (with the
  reason) or "after the DDIC layer". Approve stays closed, in the app and in the engine, until every check that can run
  before the write has passed. A not-checked line is never a pass: report it as not checked.
- DDIC and code in one plan is a staged run under the one approval: the DDIC layer is written and activated first; then
  SAP checks the code layer (syntax, and ATC on a temporary $TMP copy of each class) BEFORE it is written. A syntax
  error or an ATC finding at the blocking priority stops the run with nothing of the code layer written; the DDIC
  layer stays active.
- After such a stop `chg_status` lists every finding: fix the source with `chg_revise`, then `chg_execute` - the DDIC
  layer is not written again, the code is checked again. A revised table or structure must still pass the gate's DDIC
  rules (`coreloom-ddic-build`). A stop that says SAP's check "did not run" is not yours to fix: do not revise, tell
  the developer to press Retry.
- A syntax error is never accepted by an exception; an ATC finding only by a person's audited exception.
- Keep DDIC and the code that uses it in ONE plan (at most 20 objects). Above 20: split by layer and propose the next
  batch only after the previous one ran and is active.
- Only a person approves, in the app; an automatic sign-in session can neither approve nor run. Propose, then stop.
- When a run reports a finding: fix the object SAP names; never patch an upper layer to hide a fault in a lower one;
  never ask to delete an object, fix forward; no pseudo comments or pragmas to silence ATC unless the developer asked
  for that finding.
- Not built yet: checking the layers above the dictionary one at a time; their activation in the run is SAP's check.
- Batched deliveries: read `references/delivery-lessons.md` before the first batch and when a batch stops.

## 4. Checks of each layer, 5. end-to-end test (after the run)
The proof of each layer and the end-to-end test (main action, two saves in a row on two child rows, read back; DEV
test data only): `references/layer-checks.md` - read it after every run and for the proof plan. Report each check as
ran or could not run; a failure is a finding: find the layer that causes it, fix forward.

## 6. Delivered means zero errors
- Delivered = every layer active, every layer check and the end-to-end test green, ATC clean against the baseline.
  Each gate line names who checked it (SAP, Coreloom model, or nobody): quote that, do not upgrade it.
- Until then the request is "do not release". Releasing a transport is always a person's decision.
- If the fix rounds are used up: stop, report what is active, the failing object and its layer with SAP's messages and
  what was tried. Nothing is deleted. Continue from that object when the developer says so.

## Signature first (G2-1b)
- Never write a call, a field access or a message from memory. Get the signature card first
  (coreloom_signatures) for every function module, BAPI, class or interface method, table, structure, data
  element, domain, CDS entity or message class you use and did not create in this plan.
- No card kind yet for a behaviour definition, an OData service, a form interface, a search help or an
  authorization object: read their definition (sap_read_definition) instead. The tool names them "no card kind".
- A card shows names and types, never literal values (a constant's value, a parameter's default): when the code
  needs one, read the definition of that object.
- Declare every actual parameter with the formal parameter's own type from the card. No guessed types, no
  "TYPE string" / "TYPE c LENGTH n" where the card names a dictionary type. TABLES parameters: a standard
  table of the card's line type.
- Supply every mandatory parameter. Pass only parameters the card lists. Handle the exceptions the card lists.
- The card is valid for this system and release only. Never reuse a signature remembered from another system,
  another release or from documentation; SAP changes parameters between releases and support packages.
- On S/4HANA Cloud Public Edition, and when the plan is clean-core strict: use only objects whose card says
  released; when it says not released, take the named successor or stop and report "no released option".
- Do not read the source of a callee to learn its interface when it has a card. Read source only for the unit
  you change.
- Copying a value between fields of different length or type: convert explicitly and say why it fits.
- The gate line "Signatures" checks all of this before the card (what it covers: gates reference of
  `coreloom-zero-error`): apply exactly the fix a refusal names. Dynamic calls, inherited and redefined methods,
  partial cards and types the check cannot see are "not checked", never a pass: SAP's own check decides them.

## Never
- Code written to the quality or production client; approvals skipped; masked stand-ins changed.
- A view before its table, a pool before its behaviour definition, an app before its service.
- "It compiled" as the result. The result is the acceptance check of the assessment.
