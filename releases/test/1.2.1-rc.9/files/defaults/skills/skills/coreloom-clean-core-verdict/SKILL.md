---
name: coreloom-clean-core-verdict
description: Use on S/4HANA for every new requirement or ticket that needs code or an extension in Coreloom, BEFORE building, and for any "is this clean core / released?" question - split the requirement into capabilities, pick the technique, give the clean-core level A-D with evidence from SAP notes 3578329/3632977/3838193/3478579/3690029, and say clearly when standard cannot do it cleanly.
---
# Clean-core verdict

Release scope: S/4HANA on-premise / private cloud (plan gate proven on 2023; released-object data is per release and FPS). ECC has no levels, Public Cloud allows level A only: `coreloom-release-gate` section 5.

Levels are **technique-based** (SAP note 3578329, read in SAP for Me); full table and the extensibility / integration note split (3578329 / 3690029) in `references/levels-from-sap-notes.md`. Release contracts C0-C4, how to read the Cloudification Repository states, the level scores, the verdict block, wrapper rules, extension options and their naming rules, and the table-to-released-view map:
`references/contracts-repository-extensions.md` - read it before writing a verdict that names a contract, a successor or an extension. An extension takes its WORST component's level; mixing techniques lowers the level (user exit B + implicit enhancement D = D).
`references/rap-extensibility.md` - read before enabling a RAP object for extension or writing a field, behaviour or node extension.

## Gates (stop at the first that works)
- CC0 Split the requirement into capabilities: read, write SAP BO, persistence, UI, background, output, integration, event/hook, authorization. The worst capability decides.
- CC1 Configuration or a standard app/Fiori app? What the client already has: `coreloom-reuse-first` (runs first).
- CC2 Key-user extensibility (custom fields, custom logic) = level A for fields/CDS extensions made by the Custom Fields app.
- CC3 Side-by-side on BTP if decoupled, integration-heavy or multi-system.
- CC4 On-stack ABAP Cloud (tier 1) with released objects only. Verify in the client itself (ADT API State, `I_APIsForCloudDevelopment`, `I_APIsWithCloudDevSuccessor`, release-state endpoint), not only the web files.
- CC5 Gap: write "standard offers no clean option for X" BEFORE any fallback. Then classic-API wrapper (level B), then internal objects with documented risk (C); modifications / writes to SAP tables / implicit enhancements = D, reported as D.
- CC6 Record level, objects with release state + successor, gaps, evidence source (note + version, or probe) in the plan card.
- Readiness question: `test_atc` with ABAP_CLOUD_READINESS (2023) / ABAP_CLEAN_CORE_READINESS (2025 FPS01+) once the variant is proven to exist; ABAP_CLOUD_DEVELOPMENT_DEFAULT gives 0 on classic objects (`coreloom-abap-coding/references/rule-check-map.md` s3).

## Quick rules from the notes
- Prefer: RAP (A), CDS (A), kernel BAdI (A), XCO (A), OData via RAP binding (A). Classic BAdI, SMOD/CMOD, BTE, classic/flexible workflow, SAPscript/Smart Forms, NAST, ALE/IDoc, SEGW, BOR, BOPF, ALV, reports, classic batch jobs = B. SAP Query, logical databases, ALV edit = C. Explicit/implicit enhancement options, ODP RFC = D.
- DDIC extensions (3632977), CDS entity extensions (3838193), events / BOR (3478579), BTE (3641991), WebClient UI (3591718): the level per variant is in `references/note-rules-plan-cards.md` section 1 - read it before rating one of them.
- RFC in a separate LUW (aRFC, fire and forget after commit, scheduled job): decision table in `references/note-rules-plan-cards.md` section 3; for aRFC the level is the CALLED API's, not RFC's.
- Module pool (dynpro) has no row of its own: treat as "standard dialogs / ABAP reports" (B) and say so.
- A classic Dynpro / selection-screen / SALV report on-prem is at best level B: classic UI is not released for ABAP Cloud. If the requirement says "no clean-core exception" or level A, say so BEFORE planning and offer the level-A form (released CDS views + RAP / Fiori elements list report, or an analytical query); never propose a report that will carry an exception.
-> `references/levels-more-rows.md` for level A vs language version, ODP via RFC (forbidden), readiness variants, wrapper level, more note rows, and where existing-code debt, migration, readiness findings and RAP events go - read it before rating one of them.
## Coreloom plan gate
- The pre-card gate rates every SAP object the plan's SOURCE uses (FROM/JOIN reads, writes, calls, types - not only declared objects): A released, B classic API, C internal / unreleased incl. any direct SELECT on an SAP table (MSEG, MKPF, VBAK, EKKO), D write to an SAP table / noAPI / deprecated.
- Level D is split: (a) using a deprecated / not-an-API object = exception approval (typed reason, audited); (b) a direct INSERT / UPDATE / MODIFY / DELETE on an SAP standard table = blocked unless security-policy.json `allowDirectSapWrites` is true, and then only an admin approves the exception (typed reason, audited); (c) modifying SAP-owned objects (source / repository) = always blocked.
- A clean-core alternative requested from the feasibility report, "Check clean-core feasibility" and a card "Refused by gate": what each offers and what you do is in `references/note-rules-plan-cards.md` section 2 - read it then (also: legacy findings of a changed program never block - do not rewrite legacy code unless asked; the policy-level chip); never ask the developer to choose in the chat.
- Propose the released CDS view first (I_MaterialDocumentItem_2, I_SalesDocument, I_PurchaseOrderItemAPI01, I_Product); if an SAP table read stays, say "level C, exception needed" with the plan.

## Output of this skill
`verdict`: possible | possible with condition | not possible cleanly; `level`; `technique`; `objects` (name, release state, successor); `gaps`; `evidence`; `risk if the note changes` (re-read the note when it is older than 6 months or shows a "new version in preparation" banner).
