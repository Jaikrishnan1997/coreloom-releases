---
name: coreloom-incident-triage
description: Use when something in SAP fails or behaves wrongly and it is not yet clear where to look - a short dump, an error message, wrong or missing data, a failed job, a failing OData or Fiori call, slow response, "it worked yesterday". Takes the symptom, checks known errors, names the first evidence per symptom type and the owner; the proof follows coreloom-evidence-first.
---
# Incident triage: where to look first, and who owns it

Release scope: every release; a read the release cannot serve (`coreloom-release-gate`) is NOT RUN - name the transaction where a person can look (ST22, SM37, SLG1).

This skill is the front door of an incident. It ends when the first evidence is read and the owner is named. Proving the cause (root-cause card, proof levels, reproduction, two-strike stop) is `coreloom-evidence-first` - not repeated here.

## 0. Evidence pack first (one call, not dozens)
Most of an investigation's time is round trips, not SAP. Step 1 is ONE `incident_evidence` call: `client` (required: the 3-digit client, e.g. "100"; never production), `tcode`, `objects` (programs / function modules / BAPIs of the symptom), `message` (id + number), `service` (OData), `keys` (bsart, kalsm, kalse, kalsk, ekorg, kschl, bwart).
It returns the code path (exits, enhancement and BAdI implementations, the hook lines), the controlling customizing (purchasing pricing: TMKS, T683S, T685A with KMANU, T685, T682I; T161; T156), the window's dumps / logs and **what is still unknown**.
- Then one progress line to the user: what the pack found and what you check next.
- Section B also probes the customizing tables the configuration graph says the code path reads. "Configuration graph: not built" there: `config_graph_refresh` once for that client (coreloom-knowledge-graph/references/configuration-knowledge.md); a client against client question: `config_diff`.
- Then ONE `root_cause` findings call (symptom, pack_id, cause, evidence ids of THIS run, confidence, not proven, next safe step): it opens and fills the card; the lead shows its HANDOFF block. Open / add_evidence / hypothesis / conclude one by one only to continue an old card.
- State hypotheses only after the pack, each naming the pack fact that would confirm or refute it.
- Single reads only for a gap (G..) of section D that your hypothesis needs, or for what a section shows only in part (other lines, the columns not shown). Every read counts; the same read again is answered from the run's earlier answer. A denied table stays denied: say so, never a detour.
- **Budget (the app counts, default 25 calls / 3:00 AI time, 6:00 wall; 60 s per call credited):** at its 80 % line hand in with findings; at the limit only `root_cause` findings (complete false) is accepted. Hand in what you have - an incomplete card is a result.

## 1. Take the symptom
In the reporter's words: what was done (transaction / app, document, user, client), what happened, what was expected, when, how often, since when. Ask at most three questions, and only for facts no tool can read.
A cause the reporter suspects is kept as hypothesis H0 and answered in the report: CONFIRMED, REFUTED or NOT TESTABLE, with the evidence.

## 2. Known error first
`coreloom_knowledge_similar` and the fix recipes (`coreloom-knowledge-graph`). A match is a lead: confirm it with one piece of evidence from this incident before reusing the fix.

## 3. Gaps after the pack, by symptom (cheapest first)
| Symptom | Read first | Then |
|---|---|---|
| Short dump | `sap_dumps` (runtime error, exception, program, include, line, user, time) | the failing include around the line (`sap_read_source`), the caller chain from the dump |
| Error message | message class and number, where it is raised (`find_in_code`, `where_used`) | the condition in front of the MESSAGE statement, the customizing it reads (`config_entries`) |
| OData / Fiori call fails | `backend_correlate` for the time window and user | `gateway_error_log`, `application_log`, the service implementation |
| Wrong or missing data | `coreloom_trace_value` for the business key in the test client | the dropping step, then its source and customizing |
| Job failed or late | `job_monitor` (status, steps, variant) | job log text, the step's program, a dump at that time |
| Slow | `sap_profiler_traces` / `sap_profiler_trace` when a trace exists | the statements with the highest net time, table sizes (`test_sql_select` with COUNT) |
| "Worked yesterday" | `coreloom_transports` / `coreloom_transport_inspect` for the objects in the path, last change (`sap_object_info`) | `coreloom_compare_objects` against production; customizing transports of the days before |
Read the smallest piece that can confirm or kill a lead: the include around the line, not the program; the last seven days of transports, not the year. Every narrowing is a decision in the report. Table contents only by `coreloom-data-read-policy`.

## 4. Open the proof
Runtime error, message, wrong result or missing document: hand in with ONE `root_cause` findings call; the steps of `coreloom-evidence-first` say what it must hold - the pack and the reads above are its first evidence. The analysis ends when the card is concluded: the hand-over names the card id (RC...), its status and proof level.
The engine refuses a fix plan for a runtime bug without a proven card, so a cause in prose is not a hand-over.
Slow response, job timing and "worked yesterday" without an error have no card: state the finding with the quoted evidence and the one difference that explains it. If the fix then changes behaviour that raised a message or a wrong result, open the card first.
Stop and hand to a person when the proof needs a debugger session, data the policy does not release, or an SAP note.

## 5. Owner
| Finding | Owner |
|---|---|
| Custom code or an enhancement | `coreloom-architect` + `coreloom-developer`, with the proven card id in the hand-over |
| Customizing, master or transaction data, authorization, period / status | `coreloom-consultant` (its eight functional categories); the change is a runbook for a person |
| Standard code used outside its contract | `coreloom-architect` (clean-core verdict) |
| SAP defect, interface partner, system resources | the named human owner; SAP notes are searched by a person with portal access |
Accepted causes become a recipe proposal. The report follows `coreloom-evidence-report`.

## 6. Never
A change, a job restart or a data correction as part of analysis. Closing because the symptom did not recur.
