# Remediation workflow: findings to work items (reference of coreloom-cloud-migration)

Source: likweitan/abap-skills@36e4f66 skills/abap-cloud-migration, skills/atc-cloudification, skills/abap-cloud/references: clean-core-levels.md (MIT), community, not SAP-verified. Status: doc (SAP clean-core whitepaper and notes as summarised by the upstream and by `coreloom-clean-core-verdict`) unless marked.

## 1. From ATC finding to level and action
The level checks ("Usage of APIs", "Allowed Enhancement Technologies", plus "Critical Statements" and "Search customer modifications") rate by priority; prove the variant exists before trusting a zero (`coreloom-abap-coding/references/rule-check-map.md` s3).
| Priority | Level | Finding | Default action |
|---|---|---|---|
| 1 | D | object is modified | replace by a BAdI / released extension point; reset note corrections once shipped by SAP |
| 1 | D | enhancement technology not allowed (implicit, explicit with inline code, source-code plug-in) | move the logic into a BAdI (released, else classic); explicit spot only as the call of an own BAdI |
| 1 | D | write access to an SAP table | released BO interface (EML) or classic API (BAPI) |
| 1 | D | call of a form routine of an SAP program | released or classic API |
| 1 | D | usage of an object classified noAPI | successor from the classification file |
| 1 | D | critical statement (kernel call, system call, editor call, native SQL, database hint, report / dynpro generation, read / insert report or dynpro, nametab import / export) | released API; if the statement is the purpose (tooling), keep it in a separate tool package with a documented exception |
| 2 | C | read of an SAP table or unreleased view | released CDS view; else classic CDS / API; else one wrapper view |
| 2 | C | internal object (neither released nor classic API) | released or classic API; else wrapper + one exemption |
| 3 | B | classic API used | accept; watch for a released successor |
| 3 | B | deprecated API used | adopt the successor in a later plan |
- DDIC types (data elements, structures, table types) used only as types are not rated; SQL on SAP tables is.
- The object's level is its worst finding; a package's level is its worst object.
- Findings with a classification file older than the system's FPS: re-read with the matching file before acting (`coreloom-knowledge-graph` notes on correction notes).

## 2. Decision per object
| Decision | When | Typical work |
|---|---|---|
| retire | no productive use in the usage data, or duplicated by standard | person decides; backup by transport; delete through a plan of its own |
| adapt | object stays classic (dynpro, ALV, SEGW), only D / C usages are replaced | successor or wrapper per usage; stays Standard ABAP at level B |
| renovate on-stack | tightly coupled, still needed, worth a modern form | new RAP / CDS / Fiori elements object in a cloud-language package, old object retired after parallel run |
| renovate side-by-side | loosely coupled, integration-heavy, multi-system | BTP application on released remote APIs and events (`coreloom-cap-btp`) |
| keep | level B, stable, no business reason to touch | record it; revisit when a released successor appears |
Report forms: dynpro, ALV and list reports are level B at best; reaching A means a new Fiori / RAP object, a separate project (`coreloom-clean-core-verdict` quick rules).

## 3. Order of plans
1. D items of objects that are used, largest blast radius first (modifications, then writes, then enhancements).
2. C items grouped per SAP object read (one released view replaces many reads; one wrapper per API).
3. Changelog hits (section 4) inside the C backlog first.
4. B deprecated items when the object is touched anyway.
Each plan: one object or one replaced API across a small set of callers, behaviour net green before and after, ATC at or below baseline.

## 4. Changelog for SAP objects
- SAP ships, inside the simplification database content, a list of internal objects (function modules, classes, interfaces, CDS entities, behaviour definitions) with incompatible changes in coming releases: deleted objects, renamed or removed parameters or methods, retyped parameters, CDS fields removed.
- The content is imported on the ATC / check system (transaction SYCM) and evaluated by its ATC check [check on the system for the check name and the note that delivers it]. Importing it is a Basis step, not Coreloom's.
- A hit does not change the level; it moves the usage to the top of the C backlog because the next upgrade breaks it.

## 5. Typical successors (verify each on the system before use)
| Classic | Released direction |
|---|---|
| MARA / MAKT reads | product CDS views (I_Product, I_ProductDescription) |
| BKPF / BSEG reads | journal entry views (I_JournalEntry, I_JournalEntryItem; operational item views) |
| VBAK / VBAP reads | I_SalesDocument / I_SalesDocumentItem (sales order views per release) |
| EKKO / EKPO reads | purchase order API views (I_PurchaseOrderAPI01, I_PurchaseOrderItemAPI01) |
| KNA1 / LFA1 reads | I_Customer / I_Supplier |
| T001 | I_CompanyCode |
| MKPF / MSEG | I_MaterialDocumentHeader_2 / I_MaterialDocumentItem_2 |
| GUID function modules | the system UUID class |
| alpha conversion exits | string template ALPHA = IN / OUT |
| number range function modules | number range runtime class |
| job function modules, SUBMIT | application jobs |
| mail function modules | released mail message class |
| enqueue / dequeue | lock object factory; RAP lock master |
| READ_TEXT / SAVE_TEXT | no released successor on many releases [check on the system]: wrapper (level B) |
Language constructs not allowed in cloud code and their replacements: `coreloom-abap-coding/references/abap-cloud.md` sections 1-2 (owner of that table; do not duplicate here). Note: AUTHORITY-CHECK stays allowed in cloud code with released or own authorization objects.

## 6. Closing checklist
- [ ] usage data read; retire candidates listed for a person
- [ ] each D / C finding has a decision, a replacement with evidence, or a recorded gap
- [ ] successors proven on this release and FPS, not taken from a list
- [ ] wrappers counted and levelled; exemptions requested with reasons, not granted by Coreloom
- [ ] changelog hits prioritised
- [ ] plans ordered; each with a behaviour net
