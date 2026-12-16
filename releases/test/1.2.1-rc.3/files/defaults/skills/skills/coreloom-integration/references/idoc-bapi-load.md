# IDoc / ALE, BAPI wrappers and mass data loads (reference of coreloom-integration)

Status: restated from SAP's ABAP Development wiki review (29 Nov 2026), own wording; rows marked "check" are unproven live.
Not repeated here (coreloom-abap-coding references): commit and BAPI call rules `coreloom-abap-coding/references/api-luw.md`; JSON / XML `coreloom-abap-coding/references/json-xml.md`; old-to-modern task map `coreloom-abap-coding/references/classic-patterns.md`.

## 1. Pick the load route (first that fits)
| Need | Route |
|---|---|
| one-time initial load at go-live | Migration Cockpit, Fiori app "Migrate Your Data"; own objects / rules in LTMOM. LTMC, LSMW and DX-WB are not the S/4 path (check LTMC on the release) |
| recurring create / change from a partner or file | released API or RAP BO, then a released BAPI behind one wrapper class |
| standard posting logic only reachable as an inbound IDoc | build the IDoc in ABAP and hand it to the ALE inbound layer (section 3) |
| no API, no IDoc | BDC (section 6), stated as a recorded gap |
| never | INSERT / UPDATE / MODIFY on SAP tables (IFLOT, LFA1, CUVTAB...): bypasses checks, number ranges, texts, change documents |
Vendors and customers are Business Partners on S/4: XK01 / XD02 recordings, BAPI_VENDOR_* / BAPI_CUSTOMER_* writes and LFA1 inserts are wrong; use the BP API (check the released one).

## 2. ALE / IDoc objects and statuses
| Step | Transaction |
|---|---|
| segment, basic type, extension | WE31, WE30 (release the segment, then the type) |
| message type, link to basic type | WE81, WE82 |
| inbound function module, its attributes, process code | WE57, BD51, WE42 |
| logical systems, RFC destination, port | SALE / BD54, SM59, WE21 |
| distribution model, partner profiles | BD64 (generate partner profiles), WE20 / BD82 |
| change pointers: global, per message type, fields | BD61, BD50, BD52; reduced message type BD53, filters BD59 |
| create from pointers / clean pointers | BD21 (RBDMIDOC; TBDME names the FM per message type) / BD22 (RBDCPCLR) |
| monitor, test, reprocess | WE02 / WE05, WE19, BD87 |
| send collected (30 -> 03), post waiting inbound (64), tRFC queue | RSEOUT00, RBDAPP01 (packets, parallel option), SM58 |
| acknowledgements | message type ALEAUD; RBDSTATE at the receiver moves the sender's IDoc 03 -> 41 |
Statuses beyond the integration skill: outbound 01 created, 30 ready, errors 02 / 04 / 05 / 25 / 26 / 29; inbound 50 added, errors 56 / 60 / 61 / 63 / 65, 66 waiting for serialization, 69 edited, 70 the kept original of an edited IDoc. Status texts live in TEDS1 / TEDS2. EDIDC-DIRECT: 1 outbound, 2 inbound. Tables: EDIDC control, EDID4 data, EDIDS status.
- Output-controlled IDocs (orders, invoices) come from NAST through the EDI / ALE processing routine; RSNAST00 sends pending output.
- RBDSTATE picks its window from its own last run; run it from SM37, not an external scheduler, or confirmations are lost (SAP note 402430, check).

## 3. IDoc coding rules
- Standard message type and basic type first; own fields in an extension segment; a custom basic type only for own objects.
- Read segments by SEGNAM into the segment's dictionary structure, never by offsets into SDATA (breaks when the segment changes):
```abap
DATA ls_e1edk01 TYPE e1edk01.
LOOP AT idoc_data INTO DATA(ls_data) WHERE segnam = 'E1EDK01'.
  ls_e1edk01 = ls_data-sdata.
ENDLOOP.
```
- Reading a stored IDoc: IDOC_READ_COMPLETELY; for "find IDoc by business number" first use the selections of WE02 / BD87, not an EDID4 scan.
- Outbound: fill the control record (message type, basic type) and data records, call MASTER_IDOC_DISTRIBUTE; the IDoc leaves only after the caller's commit. Inside a BAdI or exit no commit - the application's own commit carries it.
- Receiver, port and partner come from the distribution model / partner profile, not literals (check that receivers are derived when left empty). Check segment counts against IDOCSYN-OCCMAX before sending.
- Inbound function module: copy the interface of a standard IDOC_INPUT_* module; per IDoc write one status row (53 or 51 with message class, number and variables), fill RETURN_VARIABLES and WORKFLOW_RESULT; no COMMIT inside - the ALE layer commits per IDoc or packet.
- Wrapping a standard inbound module (e.g. ORDERS): call it, then add your logic; constants (vendor, org units) come from customizing, never from code; no front-end file I/O in inbound.
- File-to-IDoc load (when no API exists): validate the whole file first, check the partner agreement (EDI_AGREE_PARTNER_READ, EDI_AGREE_IN_MESSTYPE_READ), own system by OWN_LOGICAL_SYSTEM_GET, then IDOC_INBOUND_ASYNCHRONOUS; standard checks then run as for a partner IDoc.
- Fix and reprocess without a new IDoc: edit in WE02 (creates 70 + 69), then BD87; RBDMANI2 for 51, RBDAGAIE for 69 (check names). By program: EDI_DOCUMENT_OPEN_FOR_EDIT, EDI_CHANGE_DATA_SEGMENT, EDI_DOCUMENT_CLOSE_EDIT. Status change by program: EDI_DOCUMENT_OPEN_FOR_PROCESS, the status FM, EDI_DOCUMENT_CLOSE_PROCESS, commit; or the standard RC1_IDOC_SET_STATUS. Never re-send a 53.
- Serialization: object channel or IDoc-level serialization; BAPI-generated ALE IDocs cannot use IDoc-level serialization. A BAPI's ALE interface is generated in BDBG.

## 4. BAPI wrappers
| Rule | Why |
|---|---|
| every field passed is flagged in the twin X structure, item numbers equal across data / X / account / schedule / condition tables | unflagged fields are ignored; mismatched numbers attach data to the wrong item |
| build X flags generically (RTTI loop over components, flag = not initial) | hundreds of IF blocks hide missing flags |
| change BAPIs: X structure UPDATEFLAG I / U / D; a deleted item from a partner often maps 'X' -> 'D' | the BAPI has its own codes |
| custom fields: EXTENSIONIN rows (BAPIPAREX) with the BAPI_TE_* / BAPE_* structure name and its X twin, value moved by a typed structure over the value parts (240 characters each); a BAdI of the BAPI must take them | a single long MOVE truncates or shifts |
| pass internal formats: ALPHA for keys, ABPSN for WBS, CUNIT for units, internal date; currency and units as the BAPI documents (ISO where its field says so) | external formats fail or post to the wrong object |
| use the TESTRUN / simulate parameter for a dry run, then rollback | no fake vendors or document types for tests |
| collect, sort and de-duplicate RETURN; build own messages in BAPIRET2 form (BALW_BAPIRETURN_GET2) | one result table for caller and log |
| log to the application log, not a Z error table; own keys from a number range or a UUID, never SELECT MAX + 1 | race-free, standard display |
| several documents: group file rows by document key, one call per document with all its items | not one order per row |
| split account assignment change: compare with stored lines, delete removed ones, new serial numbers after the highest; push rounding to one line so shares total 100 | the BAPI does not merge for you |
| no endless DO loop as a debug hook; use a checkpoint group | it hangs production |
Successors to check before using an old BAPI (all "check" on the release):
- purchase order BAPI_PO_CREATE1 / BAPI_PO_CHANGE vs I_PurchaseOrderTP_2 or API_PURCHASEORDER_PROCESS_SRV; sales order BAPI_SALESORDER_CREATEFROMDAT2 vs I_SalesOrderTP
- material BAPI_MATERIAL_SAVEDATA vs the product API; goods movement BAPI_GOODSMVT_CREATE vs API_MATERIAL_DOCUMENT_SRV; requisition BAPI_REQUISITION_CREATE (obsolete) vs BAPI_PR_CREATE or the PR BO
- legacy assets BAPI_FIXEDASSET_OVRTAKE_CREATE (accumulated values negative - check); long texts after create: SAVE_TEXT with object / ID / name checked

## 5. Mass load and file interface skeleton
- Staging table first: file header row plus item rows with a status (new / error / ok / posted / duplicate); processing reads the staging table, locks the set (enqueue), refuses a finished set, and writes document number or error text back per row.
- Test mode on by default; validate every row, collect all errors, show them together (application log plus result list); post only when test mode is off.
- Control totals: record count and amount totals from a trailer or control file compared before posting; a run id from a number range blocks a second run of the same file.
- Restart: before re-posting a row, look for the document already created (its external reference); commit per document as `coreloom-abap-coding/references/api-luw.md` allows, and record the last good row.
- Delta extraction: last run time stamp in an own control table, updated only after success; TVARV(C) as run state is fragile.
- Server files: logical file name (FILE / FILE_GET_NAME), AUTHORITY_CHECK_DATASET, ENCODING UTF-8 stated, then move to a processed folder (external commands via SM69 / SXPG_COMMAND_EXECUTE, not a typed OS command). Excel-made UTF-16 text starts with a byte-order mark - skip it on read.
- Read master data once before the loop into sorted / hashed tables; never SELECT per row.

## 6. BDC when nothing else exists
- Research the screens with System > Status and F1 technical info, record in SHDB, replace constants by fields; CALL TRANSACTION USING with a CTU_PARAMS structure (DISMODE N in jobs, UPDMODE S, DEFSIZE X for a fixed table-control size) and MESSAGES INTO; session method (BDC_OPEN_GROUP / BDC_INSERT / BDC_CLOSE_GROUP, run by RSBDCSUB) only when users must correct in SM35.
- Success = the expected success message in the message table, not sy-subrc; text from MESSAGE_TEXT_BUILD for every message, not only the last.
- Field values in the user's date and decimal format; warnings are skipped; table controls need the page-down OK code and a row counter reset.
- An empty BDCDATA in mode A shows the flow batch input really sees (it differs from dialog).
- Never CALL TRANSACTION inside a posting BAdI or exit; ME22 / XK01 / XD02 style recordings are invalid on S/4.

## 7. Mail, transfer, archives
- Mail: the send job (SAPconnect, RSCONN01 scheduled by basis) dispatches; no WAIT plus SUBMIT RSCONN01 in code. CC is a recipient with the copy flag. Cloud code: CL_BCS_MAIL_MESSAGE (check).
- FTP: the SAPFTP function group is plain, unencrypted FTP - for partners use middleware (Cloud Integration / managed file transfer).
- Zip in memory: CL_ABAP_ZIP (add xstrings, save), CL_ABAP_GZIP for streams.

## 8. Closing checklist
- [ ] route chosen by section 1; no direct write to SAP tables; BP used for vendors and customers
- [ ] IDoc segments read by structure, partners from the partner profile, no commit in inbound modules or exits
- [ ] every BAPI field flagged in its X structure; formats converted; RETURN de-duplicated and logged
- [ ] load has staging, test mode, control totals, duplicate-run guard and restart
- [ ] BDC only with a recorded gap, mode N, message-table success check
