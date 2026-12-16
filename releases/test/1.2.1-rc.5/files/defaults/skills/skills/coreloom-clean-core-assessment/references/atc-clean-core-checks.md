# The ATC clean-core checks, variants per release and SAP's dashboard view (reference of coreloom-clean-core-assessment)

Source: SAP/ai-skills-library@e2f5d45 plugins/clean-core-skills/skills/clean-core-extensibility/knowledge (02 level-concept FAQ, 06 KPI framework, 07 ATC setup, 10 SAP note 3761018 v3, 11 SAP note 3758771 v8) (Apache-2.0), adapted for Coreloom.
The ATC-setup part of that source is a synthesis of SAP Community blogs (community, not SAP-verified). Note contents were read there, not in SAP for Me: re-read a note before a decision rests on it.

## 1. The "Usage of APIs" check: what each finding means
| Reference from custom code | Finding | Level direction |
|---|---|---|
| released SAP API (C1 / C2 contract) | none | A when the object also has the cloud language version |
| classic API (SAP's classic-API classification file) | information (P3) | B |
| internal SAP object, not classified | warning (P2) | C |
| no-API object (with successor when SAP names one) | error (P1) | D |
| read of an SAP database table or view | warning (P2) | C |
| write to an SAP database table or view | error (P1) | D |
| deprecated released API | information since note 3638292 [check on the system] | - |
| object or sub-object deleted in the target release (changelog active) | warning (P2) | C |
- Not checked by it: data elements, domains, table types, structures (no findings).
- "Allowed SAP Enhancement Technologies" reports enhancement implementations of a technique that is not allowed (source-code enhancements = D). "Critical Statements" must be parametrised; its findings are part of the level.
- The ATC sees framework use only where it is tied to a classified SAP object; technique levels of note 3578329 are judged by `coreloom-clean-core-verdict`.
- Message codes: a code ending in _SUC names a successor; DPRCTD_SUC = deprecated with successor. Codes seen in exports include SELECT, UPDATE, DB_TAB_CDS (SAP table in own CDS), TC_CLA (table cluster), CLSSIC, INTRNL, SBMT_PROG (SUBMIT of an SAP program), ENHINVALD (enhancement not allowed) [check on the system: codes can change with correction notes].
- The check reads the classic-API classification file; a system without internet access gets it uploaded with report SYCM_API_CLASSIFICATION_MANAGR and named in the check parameter (basis team's task, not Coreloom's). Partner classic-API files need note 3630552.

## 2. Which variant on which release
| Release | Clean-core variant | Coreloom action |
|---|---|---|
| S/4HANA 2023 | none delivered; checks arrive with note 3565942 (+ correction notes, collective note 3627152). The client copies ABAP_CLOUD_DEVELOPMENT_DEFAULT or its global variant and adds the three checks | find the client's variant, prove it exists (R3TR CHKV) and contains the checks |
| S/4HANA 2025 before FPS01 | as 2023 | as 2023 |
| S/4HANA 2025 FPS01+ and BTP ABAP | ABAP_CLEAN_CORE_DEVELOPMENT delivered [check on the system] | prove existence before use |
| ECC, S/4HANA below 2023 | no local checks; remote check from a central BTP ABAP system (a readiness variant for remote runs was announced) | use an imported export, or say Coreloom gate ratings are not SAP ATC levels |
- ABAP_CLOUD_READINESS (older "Usage of Released APIs" check) reports far more findings on classic code because it asks for cloud compliance; it is not the clean-core level view. Do not mix the two in one score.
- Transport blocking for P1 / P2 in development systems is the client's ATC configuration; Coreloom reads it, never sets it.

## 3. Notes that decide whether the checks work [all: check on the system with the note tools, Coreloom does not implement notes]
| Note | Content |
|---|---|
| 3565942 | the clean-core checks "Usage of APIs" and "Allowed Enhancement Technologies" for 2023 |
| 3627152 | updates and fixes of the clean-core checks; note-analyser file to see what is missing |
| 3630552 | classic-API support for partners |
| 3638292 | priority of deprecated APIs set to information |
| 3710789, 3741404, 3752345, 3766598 | improvements (AMDP table usage, quick fixes, PERFORM / IMPORT-EXPORT detection) |
| 3593439 | key-user generated objects excluded from the ATC check (else they show as B/C/D) |
| 3679781 | "only business modifications" parameter of "Search for Customer Modifications" |
| 3758771 | changelog in "Usage of APIs" (SAP_BASIS 758 - 816): deletions 2023 -> 2025 of classes, interfaces, function modules, CDS views and their parts, for released, classic and internal APIs, reported as warnings. Activated by uploading the changelog file of note 3693326 with SYCM_API_CLASSIFICATION_MANAGR; only one changelog file may exist |
After the changelog is activated, level C counts and debt scores rise (each deleted reference = a warning). Compare runs only with the same content state.

## 4. Levels and language version (SAP level-concept FAQ)
- Level A = language version ABAP for Cloud Development (LV5) or ABAP for key users (LV2); since August 2026 also "generated - ABAP for key users" (LVK). A classic object that references only released APIs is NOT level A.
- A classic object without any SAP reference: level B by definition.
- Wrapper around a classic API: the wrapper is B, the cloud-language consumer is A. Within purely classic code the wrapper pattern is good practice, not a level requirement.
- The extension takes the level of its lowest technique (`coreloom-clean-core-verdict`).
- Classification changes: released -> no-API only through deprecation with a mandatory successor; unclassified -> classic API or no-API is possible without a deprecation process; a classic API that once changed incompatibly is not reclassified. Classic API = long-term stability view, not a syntax contract.
- A no-API object does not always have a successor (internal only, removed before S/4HANA, or replaced by a different architecture).
- Deprecated released objects stay available and supported; plan the move to the successor.
- The level concept is for extensibility only; integration has its own rating (note 3690029).

## 5. SAP's RISE dashboard view (note 3761018 v3) - for comparing numbers
- Levels B/C/D come from ATC results of the three checks, uploaded by the client; level A from the custom-code analytics collectors (by language version). Coreloom computes the same formulas from its own ATC read; it does not upload anything.
- Function modules count as separate main objects.
- Baseline, exemptions and client priority changes are ignored by the dashboard: it shows the raw debt.
- ATC must analyse the same packages and namespaces as the collectors (customer namespaces set to role "producer"); partner namespaces in scope inflate the client's numbers.
- Expected differences with the ATC result list: other active checks analyse more object types (dictionary objects); intelligent custom-code management services count all object types.
- Numbers before and after August 2026 are not comparable (type harmonisation, function modules as objects, key-user objects moved to A).

## 6. The other extensibility KPIs (for a full picture; Coreloom reads, never activates)
| KPI | Formula | Source of data |
|---|---|---|
| clean-core share | % of objects per level A / B / C / D | this method + language versions |
| technical debt score | P1 x 10 + P2 x 5 + P3 x 1 | this method |
| unused code share | unused custom objects / all custom objects x 100 | ABAP call monitor (SCMON) aggregated with SUSG in production, ideally 12 months (notes 2643357, 2701371) - only when the client provides the data |
| business modifications | number of intentional modifications of SAP objects | modification log (SMODILOG) minus technical modifications from note implementations; SAP's collectors / dashboard |
Targets are the client's decision; SAP's material suggests ambitious but realistic yearly reduction (example 10 % a year) and "leave code cleaner than you found it".

## 7. Exemptions and baseline (governance facts for the report)
- Exemption = a finding accepted (false positive or justified); per finding or per object; requested by the developer, approved by a quality expert - Coreloom only proposes, never approves (`coreloom-atc-repair-loop`). Good practice: a reason per exemption, a time limit, no broad exemptions, periodic review of a sample.
- Baseline = legacy findings suppressed after a first full run so that only new findings show; valid while the code context of the finding is unchanged.
- Both hide findings from the ATC list but not from SAP's dashboard: the assessment states how many findings are exempted or baselined.
