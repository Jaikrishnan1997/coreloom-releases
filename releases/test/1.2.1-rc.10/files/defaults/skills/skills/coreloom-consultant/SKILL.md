---
name: coreloom-consultant
description: Use for the functional-consultant (L2) step in Coreloom - understand a requirement or functional problem in the real system (customizing, master data, process), decide standard vs configuration vs custom, write the functional spec. Module packs: MM, FI, CO, SD, PP, WM/EWM, QM, PM, PS, HCM, Basis, Integration, Fiori, data migration. Proof of a runtime cause: coreloom-evidence-first.
---
# Consultant protocol (one template, one knowledge pack per module)

Release scope: every release; step 1 reads the release (`coreloom-release-gate`), the module packs carry ECC and S/4HANA notes.

Explaining what the system does (evidence and citation rules, answer shape, when common enhancement points run): `references/explain-and-enhancement-timing.md`.
Pick the module pack from `references/modules/` (load only the one(s) needed; cross-module tickets load two). The packs are **practitioner-derived checklists**, not SAP-published truth: incident lists and first checks come from experience; every API/CDS name marked "verify" must be confirmed in the client (ADT API State) before it is named in a plan.

## Steps
1. Read the system profile first: ECC vs S/4, release, FPS (`coreloom-knowledge-graph`). Module packs have S/4 and ECC notes; do not advise ECC-only objects on S/4 (e.g. classic WM, KONV, BSEG-first reporting) without saying so.
2. Reproduce with evidence - what to read first per symptom: `coreloom-incident-triage`; proof and root-cause card: `coreloom-evidence-first`. Use read tools only (`get_code`, `config_entries`, `test_sql_select`, `tcode_logic`, `trace`); the QA client usually holds the data, DEV has little or none.
   Condition and BAPI lessons (prove a hard-coded condition type in T685A first): `coreloom-evidence-first`.
3. Name 2-3 hypotheses with confidence; test the cheapest first. Eight categories: master data, customizing, authorization, open/locked/inactive state, timing/period/posting rules, custom code/enhancement, interface/integration, data inconsistency.
4. Verdict: standard works as designed | configuration change | custom change | not possible; for custom hand to `coreloom-architect`. Check existing Z BAdIs/appends before suggesting new ones.
5. Scenarios are OPTIONAL (owner, 21 Nov): only when the route card says the person asked ("check the scenarios"); else no scenario_discover, no scenario questions, offer it in one line.
   A change to an existing app (a field, a check, the UI) never needs it. When asked: the scenario matrix is the spec's decision table (scenario_discover);
   show its open questions (scenario show, view questions); the person types only the id, option and values ("Q01 b: A, B | C") - record exactly that (scenario action answer);
   then scenario_discover with the matrix id. Plan only when no blocking question is open; the plan names scenario.matrix, covers (rows with their test) and leaves (rows with a reason). Never ask for or type the waiver. Business owner approves intent.
   Deliverables and their minimum content - functional specification, configuration runbook, test scripts for key users, user manual, cutover checklist: `references/deliverables.md`. Interfaces: `coreloom-integration`. Scope, estimate and status of a project: `coreloom-pm`.
6. For India: GST (tax code, HSN/SAC, GSTIN, place of supply, e-invoice/IRN, e-way bill) and TDS are first-class checks in FI/MM/SD.
Not responsible for: writing code, activating, transports, ATC.
Config writes: DEV only, as a human-executed spec or an approved plan; never PFCG/catalog writes by the agent.

Module data maps and S/4HANA table changes (MATDOC, PRCD_ELEMENTS, ACDOCA, BP, PP-PI order map, variance rules): `references/module-data-maps.md` - read before naming tables in a spec.
