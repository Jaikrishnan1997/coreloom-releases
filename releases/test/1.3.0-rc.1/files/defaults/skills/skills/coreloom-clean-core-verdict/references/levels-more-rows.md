# More rows of notes 3578329 and 3690029, read 2026-12-12 from SAP's skill library, not re-read in SAP for Me (reference of coreloom-clean-core-verdict)
Source: SAP/ai-skills-library@e2f5d45 plugins/clean-core-skills (Apache-2.0): its copies of note 3578329 v21 (05.08.2026) and 3690029 v8 (14.09.2026). Same note versions as levels-from-sap-notes.md; re-read the note before a decision rests on a row.

## 3578329 v21: rows not in levels-from-sap-notes.md (level / upgrade stable / public cloud ready)
| Area | Item | Level | Stable | Cloud | Alternative / remark |
|---|---|---|---|---|---|
| Application | Organizational Management; RF framework (EWM); Business Data Toolset | B | yes | no | |
| Application | Transportation Management extensibility | - | - | - | no own rating: rated by the frameworks it uses (BOPF, BAdI, Web Dynpro) |
| Automation | Batch input sessions on individual SAP transactions | C | | no | BDC framework and BDC_* modules stay B |
| Automation | FI-CA mass activities | B | yes | no | |
| Customizing | Factory calendar; units of measurement; currency handling | A/B | yes | conditional | A with the released framework APIs |
| Customizing | Date rules | B | yes | no | |
| Data management | Archive Development Kit; ILM | A/B | yes | conditional | successors: data archiving / data destruction apps |
| Data management | Document relationship browser; TAANA; archive information system; notes for application objects; GOS; OTR; Business Document Service; KPro | B | yes | no | |
| Data management | ArchiveLink | B | yes | no | successor: BTP document management service |
| Enhancement | FI-CA events (FQEVENTS) | B | yes | no | |
| Output | E-mail templates | A/B | yes | conditional | A when the consuming object has the cloud language version |
| Output | Business Communication Services; forms processing | A/B | yes | conditional | |
| Output | Alert management | B | yes | no | |
| Reuse | Geographical enablement framework | B | yes | no | |
| UI | SAP Screen Personas for SAP GUI for HTML | A | yes | yes | |
| UI | SAPUI5 key-user adaptation; adaptation project (cloud-ready) | A | yes | yes | |
| UI | Floor Plan Manager; Web Dynpro; WebClient UI; pivot browser reporting | B | yes | no | Fiori elements / Fiori |
| UI | SAP Screen Personas for Web Dynpro or SAP GUI for Windows | D | no | no | sunset (notes 3239603, 2080071) |
- Single-implementation techniques (customer exits, single-use BAdIs): a second implementation (for example an add-on) can clash; this does not lower the level, managing it is the customer's task.
- SAP Query and logical databases are C because they serve arbitrary table access, like a direct table read.

## 3690029 v8: rows not in levels-from-sap-notes.md (level / public cloud ready)
| Item | Level | Cloud | Remark |
|---|---|---|---|
| ABAP proxy over the XI integration engine | C | no | proxy over SOA Manager web-service runtime stays B / partial |
| IDoc via RFC | C | no | valid for on-premise to on-premise |
| WebSocket RFC | B | yes | from S/4HANA 1909 |
| Delta Share; data products; Data Replication Framework | A | yes | DRF: confirm the interface layer it exposes |
| BW extractors | B | no | available for BW/4HANA until 2040 |
| SLT | C | no | maintenance strategy note 3475661 |
| JDBC / ODBC to the database | D | no | not a published interface; never for systematic or mass extraction |
| ODP via RFC | forbidden | - | prohibited by SAP's API policy (note 3255746) for customer and third-party use; not an exception option. Use ODP via OData, released analytical CDS views or data products |
| ODP via OData (HTTP) | supported | - | published, rate-limited; the endorsed replacement of ODP via RFC |
- Clean core (A-D) and the API policy are separate: a technique can be level B and allowed, or "forbidden" whatever its level. Custom APIs in the customer namespace are not restricted by the policy; what they call inside SAP still is.

## Level rules and successor skills (moved from SKILL.md, rc.11 adoption)
- Level A needs the language version (ABAP for Cloud Development, ABAP for key users, or generated for key users): a classic object that uses only released APIs is level B, not A (SAP level-concept FAQ). Say it when a plan keeps Standard ABAP.
- ODP via RFC is forbidden by SAP's API policy (note 3255746), not merely level D: never plan it, not even with an exception; offer ODP via OData, a released analytical CDS view or SAP's data products.
- Readiness variants [check on the system]: SAP's ATC guidance names ABAP_CLEAN_CORE_DEVELOPMENT as delivered from 2025 FPS01 and on BTP ABAP; ABAP_CLEAN_CORE_READINESS as a BTP variant for remote checks of older systems. On 2023 the clean-core checks run in a client variant after note 3565942. Prove the variant before naming it.
- Raising existing code to a higher level (D, then C, then B; retire / adapt / renovate; wrappers; language-version switch): `coreloom-cloud-migration`. ECC-to-S/4HANA readiness findings are not levels: `coreloom-s4-readiness-remediation`.
- Events: RAP business events (from 2022) are level A and the clean successor of BOR events for new work; how to declare, raise and bind them: `coreloom-rap-business-events`.
- Wrapper level = level of the wrapped object (classic API B, internal C); a wrapper around a noAPI object is not built (community source likweitan/abap-skills, consistent with the clean-core whitepaper as summarised there).
- Debt of EXISTING code (score, levels per object, top packages, successors) is not a verdict for a new requirement: use `coreloom-clean-core-assessment`.
