# Release matrix (reference for coreloom-release-gate)

Orientation only. A row tells you what to CHECK on the connected system; it is never the proof. Proof = the object or statement exists there (definition read, syntax check at the system's release, ADT discovery).

## A. Product to SAP_BASIS (source: SAP product documentation; proven by Coreloom: the 2023 row only)
| Product | SAP_BASIS | Note |
|---|---|---|
| ECC 6.0 EHP0-3 | 7.00 | no ADT: outside Coreloom's write scope |
| ECC 6.0 EHP4 / EHP5 | 7.01 / 7.02 | no ADT: outside Coreloom's write scope |
| ECC 6.0 EHP6 | 7.31 | ADT from SP4; classic syntax only |
| ECC 6.0 EHP7 | 7.40 | expression syntax arrives by support package |
| ECC 6.0 EHP8 | 7.50 | last ECC; CDS (parameters, table functions on HANA); no RAP |
| S/4HANA 1511 / 1610 / 1709 | 7.50 / 7.51 / 7.52 | simplification list applies from here |
| S/4HANA 1809 / 1909 | 7.53 / 7.54 | first RAP in 1909 |
| S/4HANA 2020 / 2021 / 2022 / 2023 | 7.55 / 7.56 / 7.57 / 7.58 | 2023 is Coreloom's proven base |
| S/4HANA 2025 | unverified (read CVERS) | - |
Always confirm with CVERS.

## B. ABAP syntax by SAP_BASIS (write the older form when the release is lower)
Status: **doc** = stated in SAP's ABAP release notes, not run by Coreloom on that release; **unverified** = from memory, check the keyword on the system; **proven** = seen on 758.
| Needs at least | Feature | Older form | Status |
|---|---|---|---|
| 7.02 | string templates, string functions, chained method calls, pragmas | CONCATENATE, offset / length | doc |
| 7.40 SP02 | inline declarations, NEW, VALUE, CONV, table expressions itab[ ... ] | DATA + CREATE OBJECT, APPEND, READ TABLE | doc |
| 7.40 SP05 | host variables and comma lists in SQL, CASE in SQL, MOVE-CORRESPONDING for tables, CORRESPONDING operator, FOR over a table, DDL-based CDS views | classic SQL, loops | doc |
| 7.40 SP08 | REDUCE, FILTER, FOR with UNTIL / WHILE, GROUP BY in LOOP, BASE, CDS views with parameters (HANA) | loops with helper variables | doc |
| 7.50 | SQL UNION, host expressions, IS INSTANCE OF, CDS table functions (HANA), INT8 | separate selects | doc |
| 7.51 | enumerated types, SQL cross join and common table expressions | constants, joins | doc |
| 7.52 | internal tables as SQL data source (FROM @itab), dictionary tables as source code in ADT | FOR ALL ENTRIES | doc |
| 7.54 | RAP (behaviour definitions, EML), new date / time types, calculation assignments | BOPF or own code | doc; RAP feature set of 1909 unverified |
| 7.55 | CDS view entities, strict behaviour definitions, draft | classic CDS view (sqlViewName) | unverified |
| 7.56 / 7.57 | later RAP features (business events, interface behaviour definitions, strict(2)) | - | unverified |
| 7.58 | everything in `coreloom-abap-onprem` | - | proven |
Never use a row from memory for a release between two rows, and never rely on an unverified row: read the keyword in the system's syntax check.

## C. ECC against S/4HANA: check before you name it
| Area | ECC | S/4HANA | Check |
|---|---|---|---|
| Customers / vendors | XD01-03, XK01-03, FD/FK; KNA1, LFA1 own the data | business partner (BP); KNA1 / LFA1 filled by integration | BAPI or API used for master data |
| Material number | 18 characters | up to 40 characters | every field typed with a fixed length 18 |
| Material documents | MKPF / MSEG | MATDOC (MKPF / MSEG as compatibility views) | writes to the old tables, performance of old reads |
| Stock totals | MARD, MCHB and others hold totals | totals computed; tables partly compatibility views | direct updates, custom aggregates |
| Finance line items | BSEG with BSIS / BSAS / BSID / BSAD / BSIK / BSAK, totals GLT0 and others | ACDOCA; index and total tables are views | custom writes to index or total tables |
| Controlling documents | COEP, COBK separate | actual line items in ACDOCA (COEP kept for some value types) | reconciliation logic |
| Sales documents | VBUK / VBUP status tables, VBFA | status fields in VBAK / VBAP, VBFA changed | every read of VBUK / VBUP |
| Pricing | KONV | PRCD_ELEMENTS | every read or write of KONV |
| Credit management | FD32 (FI-AR) | FSCM credit management (UKM) | user exits of credit checks |
| Output | NAST with condition technique | NAST still possible; BRF+ output management for new documents | which one the document type uses |
| Rebates | VBO1 | settlement management (condition contracts) | - |
| Foreign trade | SD foreign trade | GTS or the S/4 successor | - |
| Warehouse | LE-WM | EWM (embedded) or stock room management | which one is active |
| Data aging / archive of logs | - | changed objects | - |
Transactions that no longer exist on S/4HANA are listed in SAP's simplification item catalog on help.sap.com for the target release: name the item when a design depends on one.

## D. Platform limits to state up front
| Platform | Not available | Use instead |
|---|---|---|
| ECC (any) | RAP, view entities, released-API contracts, Fiori elements on RAP | classic reports, dynpro, BAPIs, Gateway (SEGW) OData V2 where SAP_GWFND is installed |
| S/4HANA on-premise / private cloud | nothing structural; unreleased objects cost clean-core level | released successor, wrapper with a recorded gap |
| Public Cloud / BTP ABAP | classic dynpro, SAP GUI reports, direct SQL on SAP tables, function modules that are not released, file system access | released CDS, RAP, released classes, communication arrangements |
| Non-HANA database | AMDP, table functions, HANA-only CDS features | Open SQL, classic views |
