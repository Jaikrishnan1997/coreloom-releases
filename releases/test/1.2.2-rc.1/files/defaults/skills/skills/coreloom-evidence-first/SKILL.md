---
name: coreloom-evidence-first
description: Use before proposing any fix for a runtime error, short dump, BAPI / function module message, wrong result or missing document in Coreloom - prove the cause from this system's messages, code path, customizing and a reproduction first (root-cause card, gate line Proven cause (E1)); also the BAPI lessons (pricing, conditions, goods movements, deliveries) and the two-strike stop.
---
# Evidence first: no fix before the cause is proven

Release scope: every release. The BAPI lessons were proven on S/4HANA 2023: elsewhere read the same controls first (`coreloom-release-gate`).

Applies to runtime and behaviour bugs. Syntax, activation and ATC errors follow coreloom-activation and coreloom-atc-repair-loop instead.
What to read first per symptom and who owns the result: coreloom-incident-triage. Report layout: coreloom-evidence-report. Test cases and posting runs: coreloom-test-run.

## Iron rules
- Never fix the latest message. A new message after a fix is new evidence about the same cause until proven otherwise.
- No `chg_propose` for a runtime bug without a root-cause card in status proven (`root_cause`). The gate refuses it ("Proven cause (E1)").
- Evidence is a recorded tool result, never memory of how SAP "usually" behaves. Standard behaviour is controlled by customizing: read it.
- Two done plans that did not fix the symptom: stop proposing. Switch to investigation and ask for the functional rule.
- Only the developer may override the gate. Never ask for the override; offer the missing evidence step instead.

## The order of work
On an incident run steps 1, 4, 5 and 7 are ONE call: `root_cause` findings. The steps below say what that call must hold; the single actions continue an old card.
1. Symptom: `root_cause` action open with the exact messages (type, id, number, text), the entry point, the document and expected against actual. A draft card RC... opens. The engine refuses the open until `incident_evidence` (or another knowledge / code read) ran in this request.
2. Code path: `coreloom_program_flow`, `trace`, `sap_read_source`, `sap_dumps`, `gateway_error_log`, `application_log` - from the entry point to the statement that raises the message.
3. Controls: read the customizing and data that control it (`config_entries`, `test_sql_select`): for a standard BAPI the tables of the lessons below. Which customizing the code depends on: `config_graph_query` (template depends on) first (stored); a difference between two clients: `config_diff`.
4. Every read answer ends with an evidence call id (on an incident route also before the card; the `incident_evidence` pack has its pack id).
   `root_cause` add_evidence with pack_id, call_id or several call_ids in one call, plus the path nodes (role entry / caller / raises / standard) and the control fact (table, field, verdict, conclusion) the call shows. The engine refuses names and tables the call did not read.

## Hypothesis to fix (the order of work, steps 5-9)
5. Hypothesis: one sentence that names the controlling fact and predicts what a changed input does; confirm or refute it with evidence ids.
6. Reproduce: a recorded run that shows the symptom's messages (a test run of `test_case_plan` cases, `test_odata_get`, `test_abap_unit`, or the dump itself). Change ONE input between a failing and a passing run.
7. Conclude: `root_cause` conclude with the cause, the control facts that explain it and the fix contract (must change / must not do / on path). No reproduction: give no_repro_reason.
8. Only then `chg_propose` with intent fix-runtime and rootCause = the card. Every change of the plan maps to a line of the fix contract and sits on the proven path.
9. After the run: repeat the reproduction. Not fixed = one strike; record it, do not start a new guess.

## Proof levels (the card computes one; status ends with what is missing)
- P1 observed: messages and code path. P2 explained: the customizing or data that controls it was read and agrees.
- P3 reproduced: a recorded run or dump shows the same symptom. P4 proven: one difference turns fail into pass.
- A fix plan needs P3, or P2 with the stated reason why no reproduction is possible (until the dry run exists, P2 is the bar). Aim for P4.

## Testing without new objects
- Never create a program, class, FM or other object just to test or retry. Test through what exists: SE37 test data (`fm_test_data`), `test_case_plan`, ABAP Unit, the app; give entry point and inputs.
- A change BAPI on a document with follow-on documents answers with follow-on messages: test on a document without them.
- Production clients never. A QA client only through its approval card and the QA testing switch. Test data stays in the QA client.

## BAPI lessons (each proven on a real system; check the control, do not assume)
- Gross price: before passing a price to BAPI_PO_CREATE1 / BAPI_PO_CHANGE, read T685A-KMANU of the gross price condition of the calculation schema. `D` = not manual: never pass NET_PRICE or that condition in POCOND; the condition record prices it. No record = a clear message, not a manual price.
- Amount conditions: a fixed-amount condition (T685A-KRECH `B`) in POCOND always carries CURRENCY and its X flag. Without it the value is read on another scale (seen: ten times too large) and the net price can fall to zero - messages 06 218 / 06 215 are then a consequence, not the cause.
- Hard-coded condition types: before trusting a KSCHL constant in code, prove it exists in T685A for the application (a constant that does not exist there is a silent no-op).
- Send manual conditions in the create call itself. A later change call fails once follow-on documents exist.
- Sign and scope: read T685A-KNEGA (plus / minus) and header / item flags before sending a negative or header condition.
- "No data changed" from a change BAPI usually means the item line or its X line is missing, not that the values are equal.
- Goods movement reversal: a reversal in the inventory transaction posts the reversal document but does not reopen the inbound delivery (goods movement status stays C). Only the delivery's own reversal reopens it. Check LIKP / LIPS status and the document flow before coding a "receive again".
- A session status a custom table stores (posted) can be stale after a reversal outside the app: derive it from the material documents.
- Balance not zero on an invoice BAPI: compare item amounts, taxes and unplanned costs against the purchase order values first; do not adjust amounts until the difference is explained line by line.

## Requirement in business words
When the developer describes the result ("the return order must cost the same as the original"), fill the business-input template before any code: expected document, value source, what counts as correct, what must never happen, one sample document, who confirms. Turn each line into a check (a read or a run field) and show the checks back for a yes.

## After two strikes (investigation mode)
Report in this order: what each plan assumed and why it failed; what is proven; what is unknown; the two or three cheapest evidence steps; the open business questions from the template. No plan until the card is proven and the developer has answered.

## Reviewer
The blockers of a runtime fix plan: `coreloom-reviewer` item (11).
