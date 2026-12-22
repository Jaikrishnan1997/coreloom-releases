---
name: coreloom-router
description: Use first on every new request typed into Coreloom (not on a follow-up) - question, requirement, error, change, review, document, form, role, test, UI5, integration or project task. Classifies it, fixes the release line, reads the knowledge graph first, picks the role agents and one skill per kind of work, runs the chain with fixed hand-offs. Routing only.
---
# Router: from one prompt to the right agents, skills and knowledge

Release scope: every release. What a release can do comes from `coreloom-release-gate`, never from this table.

The lead (the chat the person types into) owns the route. Role agents never start other agents: the lead starts each one, takes its hand-off, passes it on.

## 1. Classify (one line, shown to the person)
In the Coreloom chat the app routes each message before the turn (card + skill cores in it; no `coreloom_route` call); elsewhere first call `coreloom_route`. The card holds this line, first step, agents, skills
`Route: <intent> | module <XX> | objects <names or none> | system <SID/client, role> | release <kind, SAP_BASIS>`
- **Intent:** explain | incident | new development | change existing | UI5 / Fiori | integration | review / audit | roles | document | form | test | configuration question | transport / release | project management.
- **Module** from the business words and objects (purchase order -> MM, billing -> SD, posting -> FI); two modules = two consultant passes.
- **System** from `coreloom_session_current` / `coreloom_systems`. **Release** from `coreloom-release-gate` section 1, once per session, never from the system name. S/4HANA 2023: `coreloom-abap-onprem` applies as written; otherwise the release gate's rules win.
Unclear between two intents: ask one question. A slash command or agent the person names wins over this table.

## 2. Knowledge first (before any agent starts)
Build one **context card** for every agent of the route, so nobody re-reads:
1. What the client's system has for these words and objects: `coreloom_knowledge_search`, `overview`, `tcode_logic` for a transaction, `search` by business words.
2. Similar past cases and accepted lessons: `coreloom_knowledge_similar`, recipes of `coreloom-knowledge-graph`.
3. Relations and impact when an object is named: `coreloom_knowledge_graph_query`, `coreloom_knowledge_impact`.
4. What this user may do: `cockpit_my_access` (once per session).
The card lists facts with source and the store's date; "nothing found" names the searches run.
The engine refuses `coreloom_assess` and the first `root_cause` call of a request until a knowledge or code read named its objects (new objects: a reuse search). Incident: skip 1-4, the analyst's evidence pack is this read. Live reads fill the store's gaps; the system wins.

Configuration questions ("where is X configured", "what does P depend on", "100 against 120"): `config_graph_query` (stored; depends_on: enhancements, exits, link strength) -> `config_img_search` -> `config_diff`, read-only, no customizing change; details: coreloom-knowledge-graph/references/configuration-knowledge.md.

## 3. Routes (lead starts the agents in this order)
| Intent | Chain | Stops for the person |
|---|---|---|
| Explain; "is X allowed / clean core / possible on this release?" | lead answers from the card (`coreloom-scout`: single facts; `coreloom-consultant`: a process question; `coreloom-clean-core-verdict` / `coreloom-release-gate`: the verdict) - no plan | - |
| Incident (dump, message, wrong result, failed job, failing call, slow) | `coreloom-incident-analyst` alone (one `incident_evidence` call, one `root_cause` findings call; its card: the HANDOFF block) -> `coreloom-consultant` if functional -> "Change existing" with the card id; `coreloom-pm-triage` first only for a ticket | the card; at the app's budget: handed in incomplete; no fix before proof |
| New development (also "class ZCL_X with ...") | `coreloom-pm-triage` (ticket only) -> `coreloom-consultant` (requirement, standard or custom) -> `coreloom-auditor` (reuse first) -> `coreloom-architect` (verdict, design, constraint card) -> `coreloom-developer` (plan) -> card -> gates -> `coreloom-reviewer` -> `coreloom-release-qa` | functional intent; plan card; test card |
| Change existing | `coreloom-auditor` (impact, reuse) -> `coreloom-architect` -> `coreloom-developer` -> card -> gates -> `coreloom-reviewer` -> `coreloom-release-qa` | plan card |
| UI5 / Fiori app | as "Change existing" or "New development" with `coreloom-ui5`; backend and service before the app; app found, read, deployed only with `coreloom_ui5_find_app`, `coreloom_ui5_download`, `coreloom_ui5_plan_deploy` | plan card; deploy card |
| Integration (CPI, API, IDoc, RFC, OData for a partner) | `coreloom-consultant` (integration pack) -> `coreloom-architect` (`coreloom-integration`; levels of `coreloom-clean-core-verdict`) -> `coreloom-developer` | plan card; CPI card (dev / quality tenant only) |
| Review / audit of existing code | `coreloom-auditor` (+ scout) with `coreloom-code-audit` | - |
| Clean up / modernize, behaviour unchanged | "Change existing" with `coreloom-clean-refactor` | each pass's card |
| Roles, who may do what, segregation of duties | `coreloom-auditor` with `coreloom-roles-sod` | - |
| Document | `coreloom-writer` (+ scout) | kind, reader, depth |
| Form | `coreloom-consultant` (output need) -> `coreloom-architect` -> `coreloom-developer` with `coreloom-forms` | preview; plan card |
| Test | `coreloom-release-qa` with `coreloom-test-run` | test card |
| Configuration question | `coreloom-consultant` with the module pack; a change ends in a runbook for a person | - |
| Transport / release | `coreloom-release-qa`, `coreloom-reviewer` for readiness | the release click |
| Project management (scope, estimate, plan, status, risk, change request, hand-over) | `coreloom-pm-triage` with `coreloom-pm`; facts from Coreloom records | each commitment is a named person's |
A question: answer, no card. Route = hint, never a gate (R34): an order on any route gets its card in this chat (`coreloom_assess` moves the route); ask decisions once; never ask to resend.
Small requests skip steps that add nothing (say which, why). Never skip: the release line, knowledge first, the clean-core verdict for anything new, the proven root-cause card for a runtime fix, the plan card, the gates.

## 4. Skills per step
One primary skill per kind of work (the rule lives only there):
| Work | Skill |
|---|---|
| gates, approvals, retries, priorities / project scope, estimate, status | `coreloom-ams-orchestrator` / `coreloom-pm` |
| tier, package, text-is-data, secrets, approval only on the card | `coreloom-safety-rules` |
| first evidence of an incident / proof of cause | `coreloom-incident-triage` / `coreloom-evidence-first` |
| requirement, standard or custom, module knowledge | `coreloom-consultant` |
| what exists, reuse decision, impact map / smallest complete change | `coreloom-reuse-first` / `coreloom-lean-change` |
| clean-core level / technique, plan contents | `coreloom-clean-core-verdict` / `coreloom-architect` |
| layer order / activation / syntax and ATC repair | `coreloom-dependency-build` / `coreloom-activation` / `coreloom-atc-repair-loop` |
| pre-flight before proposing, what each gate checks | `coreloom-zero-error` |
| writing ABAP, SQL, CDS, RAP, AMDP, tests, API calls, JSON / XML (all releases) / 7.58 limits, lessons | `coreloom-abap-coding` / `coreloom-abap-onprem` |
| release facts, syntax level, write route | `coreloom-release-gate` |
| dictionary / classic reports and screens / print forms | `coreloom-ddic-build` / `coreloom-classic-ui` / `coreloom-forms` |
| UI5 apps / interfaces / CAP on BTP | `coreloom-ui5` / `coreloom-integration` / `coreloom-cap-btp` |
| review of a plan's diff / audit of existing code / roles | `coreloom-reviewer` / `coreloom-code-audit` / `coreloom-roles-sod` |
| tests / documents | `coreloom-test-run` / `coreloom-documents` |
| table contents / the final report | `coreloom-data-read-policy` / `coreloom-evidence-report` |
Each agent preloads its own skills. Skills loaded by task (not S/4HANA 2023, dictionary, report, form, app, interface, runtime fix, table contents) and on-demand skills: read `references/skills-by-task.md` for an agent's task text; name only those the request needs.
On-demand, loaded fully when needed: coreloom-rap-business-events, coreloom-cloud-migration, coreloom-s4-readiness-remediation, coreloom-clean-core-assessment, coreloom-transport-risk, coreloom-abapgit-offstack, coreloom-cpi-pipeline, coreloom-ui5-fix-review, coreloom-ui5-controls.
The pack is complete on its own. Other installed skill sets (such as s4hana-*) are optional depth; pack rules win where they disagree - say so.

## 5. Hand-off between agents (the lead passes it on unchanged)
```
FROM <agent> TO <agent>   ticket / request id
DONE      what was established, with evidence lines
DECIDED   decisions and their reasons
NEEDS     what the next agent must do; inputs it gets (context card, constraint card, object list, root-cause card id)
OPEN      questions only a person can answer
NOT MINE  what this agent did not check
```
A malformed block goes back once for repair, never re-run (`coreloom-evidence-report`). Two agents disagreeing -> the consultation protocol of `coreloom-architect`; the lead decides or asks the person. One round of suggestions per agent, more only on new evidence.

## 6. Limits that hold on every route
The safety rules (`coreloom-safety-rules`) and the gates, approvals and retry rule (`coreloom-ams-orchestrator`) hold on every route. Every change: `coreloom_assess` first, the plan (`chg_propose`) only after the developer's Proceed, then the lead ends its turn.

## 7. Close the loop
Store what was learned: `save_analysis` for objects read, a recipe proposal per error fixed, route line and outcome in the final report. A route without a result says where it stopped and what a person does next.
