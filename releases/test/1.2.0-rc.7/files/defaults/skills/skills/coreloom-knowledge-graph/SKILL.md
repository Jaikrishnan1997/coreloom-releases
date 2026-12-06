---
name: coreloom-knowledge-graph
description: Use before generating or changing any ABAP, CDS, RAP, DDIC or UI5 code in Coreloom - read the client's system profile and capability graph (release, components, allowed/forbidden syntax, release states, ATC variant, naming policy, fix recipes) and build the constraint card the code must obey.
---
# Coreloom knowledge graph: consultant before coder

Release scope: every release - one graph per client with its own release facts (`coreloom-release-gate`); "758 anchors" is S/4HANA 2023 only.

One graph per SAP client (never shared across clients of one SID). Fix recipes and the read-only probes ship in the pack's `knowledge/` folder: `knowledge/recipes/error_fix_recipes.json`, `knowledge/probes/ds4_probes.md` (coreloom_skill takes these names).
Lessons the developer accepted in this workspace (Lessons list) are in `references/learned-recipes.json` (same schema, ids `L-...`) and `references/learned-lessons.md`; they are written only by the developer's Accept, never by an assistant.
Coreloom's own store answers through `overview`, `coreloom_systems`, `coreloom_knowledge_status`, `coreloom_knowledge_ask`, `coreloom_knowledge_graph_query`, `coreloom_knowledge_impact`; confirm live with `sap_read_source` / `sap_where_used` before a plan.
Customizing (which configuration a program depends on, where a table is maintained, client against client) is stored knowledge too: read `references/configuration-knowledge.md` before any configuration question.

## Layers
1. **Published** (per release): ABAP syntax gates by release, SAP released/deprecated objects per FPS, classic APIs, Clean ABAP + SAP naming rules.
2. **Probe** (per client, read-only probes P1-P14): components + SP, FPS, ATC variant and blocking priority, language version per package, naming policy, activation and DDIC behaviour.
3. **Learned** (per client): fix recipes made from real errors; promoted to the published layer only after a second client confirms.
Every fact carries `source`, `sourceVersion`, `confidence` (probe-verified | published | derived | reported-by-error | unverified) and a timestamp.

## Before coding: build the constraint card
1. Read the system profile (basis, S4CORE/FPS, abap release id, ATC variant + blocking priority, language version of the target package, naming policy). If the fingerprint changed (upgrade, SP, new variant) re-probe first.
2. For the task, list: allowed syntax for this release, **forbidden constructs** (gated newer than the release, or forbidden by the object's language version), naming rules per object type, patterns to use (see `coreloom-abap-coding`, `coreloom-abap-onprem`), objects to reuse with release state + successor, matching fix recipes.
3. Unknown = not allowed until probed. State "unverified" for any rule without probe confidence and spend one extra syntax-check step on it.
4. Put the card in front of the developer agent; the same card is the checklist for abaplint, the SAP syntax check and the reviewer.

## 758 anchors (verified from sources)
S/4HANA 2023 = SAP_BASIS 758 = abaplint release v793 (cloud 7.93, CE 2308). Constructs gated at v794 or later are NOT available on 758 (e.g. newer SQL join/path forms, `merge_database`, `sql_privileged_access`, derived-type forms of v915+, `method_def_importing/changing` forms of v916).
Released-object file: `objectReleaseInfo_PCE2023_<FPS>.json`; the FPS file grows a lot between FPS01 and FPS03, so read the FPS from the system, never assume. Verify the snapshot against the live system (ADT API State / `/sap/bc/adt/repository/informationsystem/releasestates`).

## Keeping it true
Re-probe on fingerprint change; refresh the published layer from the SAP/abap-atc-cr-cv-s4hc and abaplint repositories and show the diff for review; every new error becomes a proposed recipe (message text, check id, fix that worked, release, client) in the same turn; the developer approves it - Coreloom never writes instructions into a skill on its own.

## Limits
SAP does not publish SP-level differences within one FPS. The released-object snapshot can disagree with the system if correction notes (3565942, 3449860, 3710789, 3582797) are missing: probe P7 measures it.
