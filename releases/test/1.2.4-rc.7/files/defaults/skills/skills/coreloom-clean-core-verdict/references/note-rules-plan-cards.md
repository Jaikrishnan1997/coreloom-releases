# Note rules by extension kind, and the clean-core cards of a plan (reference of coreloom-clean-core-verdict)

Read section 1 when the requirement extends a dictionary object or a CDS entity, consumes events or BOR, uses BTE or the WebClient UI.
Read section 2 when a plan card offers a clean-core alternative, "Check clean-core feasibility", or was refused by the gate.
Read section 3 when the design needs work in a separate LUW (asynchronous call, fire and forget after commit, a scheduled job). Levels and note versions: `levels-from-sap-notes.md`.
Read section 4 when a requirement comes from a fit-to-standard workshop or must be tagged fit / gap.

## 1. Quick rules from the notes, by extension kind
- **DDIC extensions (3632977):** append structure A (Custom Fields app, or ADT with ABAP Cloud on a released extension include) / B (standard ABAP on an extension include, or on a "promoted" table) / C (other) / D (table documented "must not be used"); append view, fixed value append, extension index, append search help = B; customizing include B (customer) / D (partner).
  Promoted/must-not-be-used flags are in the application documentation, not the cloudification repository; no ATC check reports these levels. Prefer appending to an extension include over a customizing include; avoid duplicate component names across appends.
- **CDS entity extensions (3838193):** A via Custom Fields app or ADT with ABAP Cloud; B manual standard ABAP with own field from a stable data source or C1-released SAP field from a stable source; C otherwise. Select from stable data sources (`@AbapCatalog.extensibility.dataSources`, extension include view `E_`, SCFD_REGISTRY); extension include views over propagating through the whole stack.
- **Events/BOR (3478579, v3, newer version in preparation):** use RAP events; consuming SAP BOR events via SWE2 is acceptable if the customer consumer is ABAP Cloud compliant (classes recommended); BOR methods/attributes, event-linkage tables and custom BOR objects are not upgrade-stable.
- **BTE (3641991):** upgrade stable within and across ERP/S4 releases; level B.
- **WebClient UI (3591718):** UI configuration and component enhancements are upgrade stable; not available for custom extension in public cloud; use Fiori/UI5 for new apps.

## 2. The clean-core cards of a plan
- Clean-core alternative (only when requested from the feasibility report): when the request says "Clean-core alternative requested", call chg_propose again with `alternative_for: "<plan id>"` and a variant with the SAME logic (same inputs, outputs, filters, messages, objects, transport) using the released successors named there.
  It runs through the full gate; the card offers "Use clean-core version" (normal approval) or "Proceed as written" (exception). A variant that fails the gate or still uses objects below the policy level is shown as "No clean-core alternative available: <reason>". Do not ask the developer to choose in the chat.
- No automatic alternative: the card offers "Check clean-core feasibility" on request. The report gives per finding (legacy + new): released replacement with its source, verdict Replaceable / Partly (missing fields listed) / Not possible / Unverified (why), effort S/M/L, and "x of y replaceable = z %".
  Quote that report instead of guessing successors; "Convert to clean core" is not available yet.
- Any gate refusal is kept in Changes as a card "Refused by gate" with its findings.
- Before/after: a change of an existing program is gated only on the findings it ADDS (matched by object + usage kind count against the current SAP source). Findings already in the program are "legacy": listed on the card, never blocking, no exception. Do not rewrite legacy code to satisfy the gate unless asked.
- Below the policy `cleanCoreMinLevel` (security-policy.json, default "A") the chip reads `warn: level C — MSEG not released (use I_MaterialDocumentItem_2 for MSEG)` and the plan needs "Approve exception…" with a typed reason.

## 3. RFC in a separate LUW (decision table)
| Need | Classic | Clean option (2023) | Caveat |
|---|---|---|---|
| Synchronous result, own LUW | aRFC / `DESTINATION 'NONE'` | `CL_ABAP_PARALLEL` | own session per task; no DB writes inside tasks per skill rules |
| Fire and forget after commit | tRFC / `IN BACKGROUND TASK` | bgPF `CL_BGMC_PROCESS_FACTORY` / `IF_BGMC_OP_SINGLE` | needs bgRFC destination; newer retry/queue features may not exist on 2023 - verify |
| Scheduled | SM36 / `SUBMIT` | application jobs `CL_APJ_RT_API`, `IF_APJ_DT_EXEC_OBJECT`, `IF_APJ_RT_EXEC_OBJECT` | note 3578329 rates A/B; check API state |
For aRFC the level depends on the CALLED API, not on RFC.

## 4. Fit / gap class of a requirement (SAP Activate classification)
Use the class the requirement already carries (project tool, specification); if none, propose one in the verdict, a person confirms it.
| Code | Meaning | Clean-core consequence |
|---|---|---|
| F-SC | fit by SAP content (best practice, standard content) | no build: configuration (CC1) |
| F-VS | fit by a vendor SaaS / BTP app outside the core | no on-stack build |
| F-EC | fit by extra configuration aligned to standard | configuration |
| G-EC | gap: configuration not aligned to standard (compatibility packs, over-configuration) | flag as standard deviation |
| G-RP | gap closed later by an SAP roadmap item | temporary solution, mark for removal |
| G-EP | gap: extension for a process deviation; needs a business justification | full gate CC0-CC6; a level C/D answer goes back to the requester to confirm the business value |
| G-EN | gap: extension not tied to process execution (conversion program, report, form) | gate CC0-CC6 |
| G-ET | gap: temporary extension, removed later in the project | build with a removal note |
| G-AN | gap: AI / RPA / custom innovation | side-by-side first (CC3) |
- Order of the decision (SAP's stay-clean rule): is the requirement necessary and differentiating? If not, do not build. Can standard or an add-on cover it? Then use it. Only then the extension, at the highest level available.
- SAP's process KPIs count G-EP and G-EC as the larger deviations: name the class in the verdict block when it is one of them.
