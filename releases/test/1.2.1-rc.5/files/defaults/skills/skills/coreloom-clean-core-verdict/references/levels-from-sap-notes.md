# Clean core levels per SAP Note 3578329 (read in SAP for Me, 2026-11-02)

Note split: extensibility is note 3578329; integration is note 3690029 (separate rating: public-cloud readiness + modern standards, upgrade stability NOT included). If a scenario touches both, choose the technology with the integration note and implement the extension with 3578329.

Source: SAP Note 3578329 "Frameworks, Technologies and Development Patterns in Context of Clean Core Extensibility", version 21, released 05.08.2026. Detail notes read: 3589866 (SD/LE user exits and VOFM, version 8, released 17.06.2026).
Columns in the note: Clean Core Level | Upgrade Stable | Public Cloud Ready | Public Cloud Ready Alternative.
Read from screenshots of the note table; rows not listed here were not read. Re-read the note before relying on a row for a decision.

## Rules stated in the note
- Levels apply only to clean core extensibility: calling a framework's APIs from custom code, extending SAP objects within a framework, or creating own objects related to a framework.
- Not covered: calling a standard SAP remote API from another system, or using standard functionality (archiving, ILM, batch jobs) with no custom code.
- Several frameworks show multiple levels (for example A/B): the level depends on whether released (C1) or classic APIs are used. If C1 released and classic APIs both exist for a framework, the note says to use the released ones first.
- Combining techniques changes the level: a user exit (B) that contains an implicit enhancement (D) makes the extension D (note 3589866).
- Single-implementation extension techniques allow only one active implementation at a time.

## Levels read from the table
| Area | Item | Level | Upgrade stable | Public cloud ready | Alternative named in note |
|---|---|---|---|---|---|
| Automation | Application Jobs | A/B | yes | conditional | depends on released framework APIs |
| Automation | Classical batch jobs (SM37), Technical Job Repository | B | yes | no | |
| Automation | Post-Processing Framework (PPF) | B | yes | no | |
| Automation | Classic substitution/validation (GGB0/GGB1) | B | yes | | Fiori app "Manage Substitution and Validation Rules" (A) |
| Automation | Batch Input / BDC | B/C | conditional | no | BDC framework and BDC_* function modules = B; the individual batch input sessions on SAP transactions get a different level (text cut off on screen; read the note) |
| Enhancement | Extension Components Library (XCO) | A | yes | yes | |
| Enhancement | Kernel-based BAdI | A | yes | yes | |
| Enhancement | Classic BAdI | B | yes | no | kernel-based BAdI |
| Enhancement | Customer exits SMOD/CMOD | B | yes | no | kernel-based BAdI (check table MODSAP to tell exit types apart) |
| Enhancement | Explicit enhancement options excluding BAdIs (points/sections) | D | no | no | kernel-based BAdI |
| Enhancement | Implicit enhancement options (source code, FM interfaces, class components) | D | no | no | kernel-based BAdI |
| Enhancement | DDIC field extensions (appends) | A/B/C/D | conditional | conditional | key-user custom fields and logic; C0 extensibility in ABAP Cloud; see note 3632977 |
| Enhancement | SD/LE user exits (form routines) and VOFM routines | B/D | conditional | no | kernel-based BAdI; see note 3589866 |
| Enhancement | Business Transaction Events (BTE) | B | yes | no | kernel-based BAdI; see note 3641991 |
| Integration | ALE and IDoc | B | yes | no | process integration technologies |
| Integration | AIF | A/B | yes | conditional | see note 3622023 |
| Integration | OData via SEGW | B | yes | no | RAP |
| Integration | OData via service definition/binding (RAP) | A | yes | yes | |
| Integration | BAPI framework | B | yes | no | RAP |
| Integration | Individual SAP BAPIs in extensions | B/C/D | conditional | no | successor of the individual BAPI; level depends on its release/classification |
| Integration | ODP framework RFC APIs | D | no | no | see note 3255746 |
| Integration | SOAP proxy generation | A/B | yes | conditional | see note 3594071 |
| Other | BOPF | B | yes | no | |
| Other | CDS views (technology) | A | yes | yes | |
| Other | Individual SAP CDS views | A/B/C/D | conditional | conditional | successor of the view; level depends on its release state |
| Other | Business Object Repository (BOR) | B | yes | no | RAP events, SAP Event Mesh (see note 3478579) |
| Other | RAP / RAP extensibility | A | yes | yes | |
| Other | SAP Query | C | yes | no | CDS views |
| Other | Logical databases | C | | | CDS views (changelog v20) |
| Other | ABAP shared memory objects | B | | | (changelog v18) |
| Output | SAPscript, SmartForms | B | yes | no | Output Management print forms |
| Output | Adobe Forms | A/B | yes | conditional | |
| Output | Spool | B | yes | no | |
| Output | Cloud printing | A/B | yes | conditional | |
| Output | NAST | B | yes | no | |
| Process flow | Classic Workflow | B | yes | no | BTP SAP Build Process Automation |
| Process flow | Flexible Workflow | B | yes | no | BTP SAP Build Process Automation |
| Process flow | BRF+ | A/B | yes | conditional | |
| Reuse | Change documents, number ranges, application log | A/B | yes | conditional | |
| Reuse | SAPoffice, SAPphone, object link, appointment calendar, case management, records management | B | yes | no | |
| UI | Standard dialogs, dynamic documents, ABAP reports, transaction variants (SHD0) | B | yes | no | Fiori/UI5 for reports |
| UI | ALV display functionality | B | yes | no | Fiori/UI5 |
| UI | ALV edit (experimental) | C | yes | no | |
| UI | Floor Plan Manager, Web Dynpro, WebClient UI | listed (levels not read for all) | | | Fiori elements / Fiori |
| UI | Fiori/SAPUI5, key user adaptation, cloud-ready adaptation project | listed as upgrade stable and public cloud ready | | | |

## Not in the note
- Module pool (dynpro) programming is not a separate row. The nearest rows are "Standard dialogs" and "ABAP Reports" (B), and screen-related items in the UI section.
- "Event Mesh" appears only as an alternative for BOR: RAP events and SAP Event Mesh.

## Confirmed from note 3589866
- Classic SD/LE user exits are technically modifications, but SAP tools ignore them in modification detection, so they are treated as level B.
- The note lists the ZZ-includes in scope (for example MV45AFZA to MV45AFZF, MV45AFZZ, MV61AFZA/B, RV60AFZA to RV60AFZZ, RV61AFZA/B, MV50AFZ*, FV50VFZZ; read from the on-screen list, not exhaustive) and says VOFM requirements and formulas and the customer exit EXIT_SAPLV60B_008 are level B.
- If another technique is used inside the exit, the overall level can drop (example in the note: implicit enhancement inside a user exit = D).

## Still open
- The note's own wording of the A-D definitions is in the linked SAP white paper, not read.

---
# Addendum 2026-11-02: the six remaining notes (read in SAP for Me through Chrome)

## 3632977 v4 (27.03.2026) Clean Core Extensibility: DDIC Extensions  [read fully]
| Extension type | Level |
|---|---|
| Customizing include | B if created in a customer system; D if created by a partner as part of an add-on (can clash with other add-ons/customer includes) |
| Append structure | A / B / C / D, see the note under this table |
| Append view | B |
| Fixed value append | B |
| Extension index | B |
| Append search help | B |

Append structure levels: A = created by Custom Fields app (key user) OR manually in ADT with ABAP for Cloud Development language version on an extension include released for extend (C0).
  B = manually with Standard ABAP language version on an extension include; or on a structure/table that is "promoted (*)" by the application.
  C = anything not A, B or D.
  D = structure/table documented "must-not-be-used (*)" by the application

Rules: promoted/must-not-be-used information is NOT in the cloudification repository (it is in the application documentation); there is NO ATC check reporting these levels; do not use key-user extensibility for an append delivered in an add-on; prefer key user / developer extensibility; convert manually created append fields to key-user custom fields where possible;
if the application offers an extension include, append to the include, which is preferred over a customizing include. Breakage examples: same component name in two appends; MOVE-CORRESPONDING removed in an API implementation. Related: note 3699976 (find business context for a db table).

## 3478579 v3 (23.07.2024) Business Object Repository in context of Clean Core  [read fully; page shows banner "new version in preparation", content is the previous version]
BOR is legacy, not cloud-ready. Cloud-ready alternative: RAP events (from S/4HANA 2022). Upgrade-stable and acceptable: consuming events of SAP-delivered BOR objects via event linkage (SWE2); customer consumers (function modules or classes) must be ABAPLV5 (ABAP Cloud) compliant; SAP-standard consumers allowed (e.g. /ASU/ ACI_EVENTS_TRIGGER); SAP recommends classes.
NOT covered by upgrade stability: other BOR features (methods, attributes, BAPIs on BOR objects) unless released with C contract or classic API; APIs/tables to access the event linkage; custom BOR objects to create new BOR events.

## 3641991 v1 (11.08.2025) BTEs in the context of Clean Core  [description read]
BTEs are generally upgrade stable within ERP releases, within S/4HANA releases and for ERP-to-S/4 conversions; incompatible changes to BTEs are not intended. Applies to SAP_APPL 600-616, SAP_FIN 617-730, S4CORE 100-109. (3578329 lists BTE as level B.)

## 3690029 v8 (14.09.2026) Integration Technologies and Frameworks in Context of Clean Core Integration  [principles and part of the table read]
Separate from 3578329: this note covers INTEGRATION (calling a standard remote API from another system; how integrations are implemented incl. RFC via released interfaces); 3578329 covers extensibility. If both apply (e.g. IDoc integration + IDoc extension) use the integration note to choose the technology and 3578329 to implement the extension.
Rule of thumb: released API/event or SAP standard integration scenario sufficient? yes -> use standard content. No -> hand over to extensibility; if standard extension points exist use them and follow the cloudification repository. Same A-D level idea: stay clean = highest level for the use case; get clean = move up.
Criteria: public-cloud readiness and modern integration standards (API-managed, event-driven). Upgrade stability is NOT part of this rating. Table covers S/4HANA Cloud private edition. Rows read (level / public cloud ready):
- Eventing via RAP (AMQP/MQTT) A/yes; Eventing via Event Enablement Add-On B/no; Business Events via AIF C/no
- OData A/yes (V4 preferred over V2); OData via RAP service binding A/yes; OData via SEGW B/yes (migrate to RAP); CDS views via service binding A/yes; Web services SOA Manager A/yes
- IDoc via HTTPS B/no; IDoc via RFC C/no; BAPI via RFC B/no; BAPI via SOAP wrapper B/no; ABAP Proxy via SOA Manager B/partial
- Flat file D/no; HTTP(S) A/yes; RFC (CPI-C) B/partial; WebSocket RFC B/yes; AMQP/MQTT/PCP C/yes (use RAP eventing); SFTP D/no; FTP D/no
- OData CDS views A/yes (V4 analytical services endorsed)
Rows between "Business Events via AIF" and "OData", between "ABAP Proxy" and "Flat File", and below "OData CDS views" were NOT read.

## 3838193 v4 (15.10.2026) Clean Core Extensibility: CDS Entity Extensions  [read fully]
Four types: CDS view entity extension (view entity / projection view), custom entity extension, abstract entity extension, view extension for DDIC-based CDS views. Prerequisite: entity allows extensions (default, or @AbapCatalog.extensibility.extensible true). ABAP for Cloud Development / key-user extensibility: only on entities released with C0.
Extension include view (E-View): association _Extension, selects directly from the db table, released C0, E_ prefix. Stable data sources: @AbapCatalog.extensibility.dataSources, the extension include view, its data source (aliased Persistence), or underlying view registered in SCFD_REGISTRY.
Levels: A = Custom Fields app, or manually in ADT with ABAP for Cloud Development; B = manually with Standard ABAP and (own field from a stable data source OR SAP/partner field from a C1-released stable data source); C = all other cases (field from a non-stable source, or SAP/partner field from a non-C1-released source).
Best practice: key user / developer extensibility; else select from stable data sources and prefer extension include views over propagating through the whole CDS stack.

## 3591718 v6 (25.09.2025) WebClient UI Framework in Context of Clean Core  [read fully]
UI configuration tool and the framework enhancement concept (component enhancements) are upgrade stable (see note 2834255). Framework is available in private cloud, NOT in public cloud for custom extensions; use Fiori/SAPUI5 for custom apps.
