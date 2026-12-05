# Module data maps and S/4HANA table changes (reference of coreloom-consultant)

Status: restated from SAP's ABAP Development wiki review (29 Nov 2026), own wording; rows marked "check" are unproven live (confirm in ADT, API State, before naming them in a plan). First checks and API lists per module stay in `modules/*.md`; old-to-modern code forms in `coreloom-abap-coding/references/classic-patterns.md`.

## 1. Ground rules before reading any ECC-era table list
- Wiki programs (variance reports, MM/SD lists) are ECC: take their table map and rules, never their code.
- A compatibility (proxy) view lets old SELECTs run on S/4 but is slower and may differ in fields: name the S/4 source in the spec.
- Never INSERT/UPDATE/DELETE an SAP table, a compatibility view or its successor; post through the owning API (`coreloom-abap-coding/references/api-luw.md`).
- Released CDS view first (C1 contract); a raw table only when no released view carries the field, said in the spec.
- Field length changes on S/4: material number up to 40 characters (MATNR), SD document category VBTYP 4 characters; never cut keys to ECC lengths.
- Customer values seen in samples (control keys, phase keys, Z movement types, Z BOM fields, user fields) are client config: confirm meaning with the owner, put them in a customizing table or parameter.

## 2. MM - inventory and purchasing
| Need | ECC source | S/4HANA 2023 |
|---|---|---|
| material document header/items | MKPF / MSEG | table MATDOC; MKPF, MSEG are compatibility views over it; read released I_MaterialDocumentItem_2 / header view (check) |
| goods movements per order | AUFM | also a compatibility view over MATDOC; filter MATDOC on the order number |
| stock quantities | MARD, MCHB, MSKU... totals | quantities are computed from MATDOC through proxy views; tables keep only master fields; use a released stock view (check name) |
| valuation, standard price | MBEW (STPRS / PEINH) | MBEW reads are redirected (compatibility); price still STPRS / PEINH; material ledger is always active, actual costing optional: ask which price the report means |
| PO header/item/schedule/history | EKKO, EKPO, EKET, EKBE, EKKN | same tables; reads through released PO views (check API01 names); deletion indicator EKPO-LOEKZ (L deleted, S blocked) |
| PO conditions | KONV via EKKO-KNUMV | PRCD_ELEMENTS (same KNUMV key) |
| service lines | ESLL / ESUC under EKPO-PACKNO, real lines have PACKAGE initial, skip DEL | classic service tables still exist; newer service entry sheet / lean services use their own model: check which the client runs |
| logistics invoice | RBKP / RSEG | same; reverse with BAPI_INCOMINGINVOICE_CANCEL (reset clearing first if paid) |
- Goods movements: post with BAPI_GOODSMVT_CREATE (code 01 GR to PO/delivery); success needs no E or A line in RETURN, not an empty RETURN.
- PO deletion or cancel: BAPI_PO_CHANGE with the deletion flag (or the released PO RAP BO, check); internal handle classes (CL_PO_HEADER_HANDLE_MM) are not released. PO history is never deleted: archive.

## 3. PP-PI process orders - data map
| Object | Table / key | Notes |
|---|---|---|
| order header | AUFK + AFKO (view CAUFV), AFPO item | AUFK-AUTYP 40 = process order, 10 = production order, 30 = maintenance order; AFKO-AUFPL links operations, AFKO-RSNUM reservations, OBJNR status |
| operations / phases | AFVC + AFVV on AUFPL + APLZL | phase AFVC-PHFLG = X, parent operation via PVZNR; control key STEUS; six standard-value slots VGW01-06 / VGE01-06, activity types LAR01-06, parameter texts TC20/TC21 |
| confirmations | AFRU (RUECK, RMZHL) | yield LMNGA, scrap XMNGA, actuals ISM01-06; STOKZ marks a cancelled one, STZHL the counter it cancels |
| components | RESB (RSNUM, RSPOS, RSART) | skip XLOEK deleted; DUMPS phantom, SCHGT bulk, RGEKZ backflush; BDMNG required, ENMNG withdrawn, SHKZG sign |
| master recipe / routing | MAPL -> PLKO / PLPO (PLNTY 2 recipe, N routing), PLAS, PLMZ component allocation | valid = latest valid-from not in future, not deleted |
| BOM | MAST -> STKO / STAS / STPO (usage STLAN 1 production, 5 sales) | explosion CS_BOM_EXPL_MAT_V2 (widely used, not released: check); application per plant/order type in T399X |
| production version | MKAL | write via CM_FV_PROD_VERS_DB_UPDATE then the consistency check, no BDC (FM not released: check) |
| status | JEST (OBJNR, STAT, INACT), texts TJ02T, user status TJ30T | filter on status number (I0002 REL, I0045 TECO, I0076 deletion flag: confirm in TJ02T), never on language text; one JEST read for all OBJNR, not STATUS_READ per order |
| planned orders, MRP | PLAF; MD04 list FM MD_STOCK_REQUIREMENTS_LIST_API | released planned-order view in `modules/pp.md`; MRP list API release state: check |
| work centre, cost | CRHD (OBJID = AFVC-ARBID), CRTX, CRCO -> cost centre / activity type | activity prices: COST/CSSL in ECC; on S/4 check on the system which table or released view holds the plan price |
- Authorization: AUTHORITY-CHECK object C_AFKO_AWK (plant, order type) before reading order data, at selection time.
- Released order views: I_ManufacturingOrder family, order operation / component / confirmation views (check exact names); a process-order specific view: check.

## 4. Planned vs actual (variance) rules
- Standard = BOM or recipe quantity scaled by the order quantity (planned, produced or confirmed: a spec switch) x (1 + scrap %); the reservation is an alternative standard: ask which.
- Actual consumption = order movements 261 minus 262; receipt 101 minus 102; by-product 531 minus 532. Summing by debit/credit sign (MATDOC SHKZG) also catches client movement types: list them in the spec.
- By-products are negative BOM items: flip the sign before comparing. Cancelled confirmations are subtracted.
- Bottleneck phase: the order yield may come from the phase with a named control key, not from the header - a spec question.
- Units: convert every quantity to the base unit before adding; material alternative units (MARM, UMREZ / UMREN) need MD_CONVERT_MATERIAL_UNIT or MATERIAL_UNIT_CONVERSION; CDS unit_conversion( ) and UNIT_CONVERSION_SIMPLE cover only dimension units (T006), e.g. KG via MARA-NTGEW / GEWEI. On failure flag the row; never round silently (piece-unit round-up is a business rule to confirm).
- Value = quantity x price / price unit; guard every division (base quantity, standard, PEINH); percent variance capped as the spec says.
- Before building: check the standard variance apps and CO-PC reports (KKS2 results) - the request may be met without code.

## 5. SD documents and pricing
| Need | ECC | S/4HANA 2023 |
|---|---|---|
| order, delivery, billing | VBAK/VBAP/VBEP, LIKP/LIPS, VBRK/VBRP, flow VBFA | same tables |
| document status | VBUK / VBUP | status fields moved into the header and item tables; do not read VBUK/VBUP for these documents (check other categories) |
| sales index tables | VAKPA, VAPMA and similar | eliminated (check on the system); select the document tables or released views |
| document conditions | KONV (KNUMV, KPOSN, STUNR, ZAEHK) | PRCD_ELEMENTS, same key; KONV is no longer filled: change every read to PRCD_ELEMENTS |
| condition records | Annn tables -> KONH / KONP / KONM | same model; released condition record views (check); find tables via T685-KOZGF -> T682I-KOTABNR -> T681 (table name), confirm in DD02L |
| rebates | KONA, KOTEnnn, VBOX | SD rebates replaced by Settlement Management (condition contracts): (ECC) for new agreements |
| credit | KNKK, credit tables | FSCM credit management |
| output | NAST | BRF+ output management alongside NAST (`modules/sd.md`) |
- Percentage conditions are stored scaled (ECC per mille, factor 10): derive the scale from the condition definition, check on the system, never hard-code /10.
- Dynamic read of condition tables: refuse to read a table when no selection field exists in it; validity date in the WHERE, not deleted afterwards; whitelist table names (`coreloom-abap-coding/references/classic-patterns.md`).
- Copy control and routines (VTAA, VTLA, VTFA, VTFL, VTFF; VOFM 600-999) are configuration: a change there is a consultant step, the routine code is the developer's.

## 6. FI / CO
| Need | ECC | S/4HANA 2023 |
|---|---|---|
| line items | BSEG (cluster RFBLG in ECC) | ACDOCA is the journal; BSEG still written and transparent; read released I_JournalEntryItem / I_OperationalAcctgDocItem |
| open / cleared items | BSID/BSAD, BSIK/BSAK, BSIS/BSAS | compatibility views: no writes, slow on volume; reset clearing via FBRA (CALL_FBRA not released: check) |
| totals | GLT0, FAGLFLEXT, COSP/COSS | compatibility views over ACDOCA |
| plan data | COSP/COSS plan | new planning in ACDOCP; classic plan tables: check |
| master data checks | SKA1/SKB1, CSKS, PRPS, ANLA | same; CSKS and similar have validity periods (DATBI in key): select valid on the posting date |
- Account assignment wrapper: map external type to category (K cost centre, P WBS, A asset...), validate each target first, return readable BAPIRET2.
- WBS external/internal: CONVERSION_EXIT_ABPSN_INPUT; GL and cost centre: ALPHA input.

## 7. PM / EAM
- Maintenance order: AUFK (AUTYP 30) + AFIH, operations AFVC/AFVV, components RESB; location ILOA; partners IHPA.
- Notification: QMEL (shared with QM) + QMIH, items QMFE, causes QMUR, tasks QMSM.
- Technical objects: EQUI / EQUZ (time segments) / EQKT text; IFLOT / IFLOTX; measuring points IMPTT, documents IMRG; plans MPLA / MPOS / MHIS.
- Create functional locations with BAPI_FUNCLOC_CREATE (labeling and edit mask matter: CONVERSION_EXIT_TPLNR); released APIs in `modules/pm-eam.md`.

## 8. Master data across modules
- Customer and vendor are business partners (BUT000); KNA1/KNB1/KNVV, LFA1/LFB1/LFM1 still hold the data via CVI; links CVI_CUST_LINK / CVI_VEND_LINK (partner GUID). XD01/XK01/VD01 open BP. Write only via the BP API; VMD_EI_API_EXTRACT reads the vendor tree (release: check).
- Classification: AUSP / CABN / KSSK direct reads -> BAPI_OBJCL_* or released classification views (check).
- HCM: confirm the client's HCM setup first (`modules/hcm.md`); infotypes via HR_READ_INFOTYPE or the PNPCE logical database for authorization, never raw PAnnnn selects.

## 9. Closing checklist
- [ ] every ECC table in the spec is named with its S/4 source (MATDOC, PRCD_ELEMENTS, ACDOCA, BP, status fields)
- [ ] no write to a table, compatibility view or successor; posting via the owning API
- [ ] movement types, status numbers and control keys confirmed in customizing, not copied from a sample
- [ ] quantities converted to one unit before summing; all divisions guarded
- [ ] every "check" object confirmed on the release before it is named in a plan
