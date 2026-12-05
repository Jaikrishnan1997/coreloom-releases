# Print, spool and classic forms: SAPscript and Smart Forms rules (reference of coreloom-forms)

Status: restated in own words from the SAP Help Portal "Output Management" support wiki (slices 1-3), read 29 Nov 2026; the wiki is NetWeaver 7.0-era material, so everything is unproven until checked on the system; "check" = flagged in the notes. Driver call code: `calls-and-output.md`; known traps: `forms-legacy-lessons.md`; conversion: `adobe-conversion.md`.

## 1. SAPscript vs Smart Forms vs Adobe: facts behind the choice
| Point | SAPscript | Smart Forms | Adobe |
|---|---|---|---|
| state | closed, fixes only (note 2294198) | live | live, SAP's direction |
| client | client-dependent (copy via Utilities > Copy from client or RSTXSCRP) | client-independent, generates a function module | client-independent |
| PDF | OTF conversion, PDF 1.3 only (note 841850); PDF/A needs a conversion step (note 883381) | same as SAPscript | native, interactive, signature |
| tables / colours | tab-simulated, no colour | real tables, borders, colours, background picture | yes |
| main windows | up to 99 (labels, addresses) | exactly one, or none | flowed subforms |
| page formats | one per form | several | several |
| licence | base system | base system | Java / ADS side may cost: check note 750784 and the client's licence before proposing |
SAPscript to Smart Forms: data selection moves before the call. Wizard: SMARTFORMS Utilities > Migration > Import SAPscript Form, mass report SF_MIGRATE (forms named <old>_SF, function FB_MIGRATE_FORM); layouts always need rework - a rebuild is often better.

## 2. SAPscript driver and form command rules (existing forms only)
- A form without a MAIN window works, but WRITE_FORM must be called at least once (dummy element). Extra page: CONTROL_FORM with NEW-PAGE (page name optional).
- NEW-WINDOW (in the form or via CONTROL_FORM) jumps to the next MAIN window (numbered 0..98) even if the current one is not full; on the last one it acts as NEW-PAGE. It fails with UNOPENED / UNSTARTED outside an open, started form: check sy-subrc.
- Same items twice on a page (cheque stub): both windows MAIN; a VAR window repeats only the last item.
- Repeating header / footer inside MAIN: TOP/ENDTOP and BOTTOM/ENDBOTTOM; an empty pair switches them off. Last page outside MAIN: &PAGE& = &SAPSCRIPT-FORMPAGES& as an alternative to the next-page test.
- Page subtotal / carry forward: count lines in the driver, WRITE_FORM a page-total element, then CONTROL_FORM NEW-PAGE; grand total at AT LAST. Running totals in the layout: DEFINE a symbol plus PERFORM ... IN PROGRAM with STATICS in the routine (values arrive as characters).
- OPEN_FORM / WRITE_FORM / CLOSE_FORM exceptions include CODEPAGE and SPOOL_ERROR: map every one; wiki samples leave them empty.
- Symbol options: (N) length, +off(N), (Z) no leading zeros, (S) no sign, (<) / (>) sign side, (C) compress, (.N) decimals, (T) no thousands separator, (R) right, (I) suppress initial, (K) skip conversion exit (char-like / string / int only), (*) dictionary length; combinable, e.g. (8R).
- Trap: (.N) on an amount or quantity with a currency / unit reference raises SSFCOMPOSER602 - leave the decimals to the reference.
- Text inside the ampersands (&Customer: KNA1-KUNNR&) prints only when the value is non-initial; text outside always prints.
- SET DATE MASK / SET TIME MASK / SET SIGN stay active for all following fields until reset with an empty mask.
- Standard forms and drivers live in client 000, listed in TNAPR (FONAM form, PGNAM program): copy, never change. Original language DE: Utilities > Convert original language, then Form > Check > Text. Own form on a standard driver via NACE processing routines (NACE applications only).
- Tools: RSTXDBUG debugger; RSTXFCAT / RSTXSCAT / RSTXTCAT find forms, styles, texts; RSTXFCOM compare; RSTXFDEL repair. Transport: RSWBO052 with R3TR FORM (RSTXR3TR: check).

## 3. Smart Forms: interface, global data, Program Lines, currency reference
- Interface tabs Import / Export / Tables / Exceptions become the generated module's parameters; every type must be a dictionary type (no local types). Form name type TDSFNAME (check), module name type RS38L_FNAM; admin table STXFADM.
- Call once per document. Several documents or one page counter across forms: SSF_OPEN, the module with CONTROL_PARAMETERS-NO_OPEN / NO_CLOSE = 'X', then SSF_CLOSE; without the bracket the module opens and closes its own spool.
- Program Lines: every global variable read must be in the node's input parameters, every one written in its output parameters, otherwise "variable not defined". Code is reviewed like code; selections belong in the driver.
- Currency / quantity reference, in this order: the Currency/Quantity tab of the global data; else the dictionary reference field of the structure the amount comes from - and that structure must be declared as GLOBAL data, otherwise SSFCOMPOSER 601 "reference field unknown". Rule: declare the currency-carrying structure globally whenever an amount comes from a structure.
- Currency decimals follow the currency settings (T005X-based), not the user's decimal format.
- SFSY fields: PAGE, FORMPAGES (this form), JOBPAGES (whole request), COPYCOUNT (1 = original), COPYCOUNT0 (0 = original), WINDOWNAME, PAGENAME, PAGEBREAK, MAINEND, EXCEPTION (own form exceptions via the user-exception macro).
- "*" instead of total pages: window too narrow or not of type Final; widen it, use format (3CZ), or make it Final (KBA 2310409).
- Window kinds: Main, Secondary, Final (processed last: totals, page counts), Copies. Page width is fixed across pages; only height may differ. Every page needs a next page; two pages naming each other give front / back.
- Templates are fixed grids, always page-protected; their overflow shows only at run time. Tables: protect a line type or a folder of lines.
- Subtotals: table "Calculation" tab (sum / average / count, time After Loop - Before Loop cannot see future rows) or sort events with program lines.
- Dynamic logo: graphic node "determined dynamically" only switches BMON / BCOL via an ampersand parameter; missing colour version gives "graphic cannot be displayed".
- After every module call read SSF_READ_ERRORS, not only sy-subrc.
- Preview without dialog: NO_DIALOG and PREVIEW = 'X' with OUTPUT_OPTIONS-TDDEST filled. Double-byte text overlapping in preview: pass CONTROL_PARAMETERS-LANGU.

## 4. Regeneration and debugging
- The generated module is never transported; SSF_FUNCTION_MODULE_NAME rebuilds it on first call in the target. Manual: run it in SE37 with FORMNAME; mass: RSTXGALL (note number not in the notes: check).
- Debug: F8 test gives the generated module; or a Program Lines node with BREAK <user>; never BREAK-POINT. Trace: SFTRACE (SMARTFORM_TRACE before 6.10).

## 5. Output and spool parameters set by the program
- Application values win: SAPscript ITCPO in OPEN_FORM (TDDEST, TDIMMED, TDNEWID, TDFINAL, TDCOPIES, TDDELETE, TDCOVER); Smart Forms OUTPUT_OPTIONS type SSFCOMPOP (TDDEST, TDIMMED, TDNEWID, TDNOPRINT, TDNOARCH, TDCOPIES, TDCOVER). Adobe: FP_JOB_OPEN IE_OUTPUTPARAMS (REQNEW, REQDEL; COVER unverified).
- USER_SETTINGS defaults to 'X' (the user's printer defaults win): pass space to use only program values.
- Background jobs: SAPscript and Smart Forms IGNORE the job step's print parameters (only ABAP lists use them): fill ITCPO / SSFCOMPOP from configuration. GET_PRINT_PARAMETERS reads values for lists.
- Output is appended to an open spool with the same attributes (note 85318): set TDNEWID / REQNEW for a new request. SM37 shows at most one spool per step: look in SP01 (note 422136).
- Cover page (TDCOVER): space none, 'X' print, 'D' per device.
- Access methods: frontend G / F cannot print from background (no GUI) - create the spool, print from SP01; not for mass print. GUI for HTML needs PDF1 / PDFUC with print immediately. NULL device works for lists and SAPscript, not Smart Forms or ADS (note 181571).

## 6. Page format, copies, duplex, tray
- Cropped print with good preview: SPAD device Output Attributes horizontal / vertical shift (mm), new spools only. Custom paper: SPAD page format assigned to the device type; for SAPWIN types also create it in Windows (note 163136). Overlapping lines: lower lines per inch in the paragraph format.
- Copies: 2 = original + 1, maximum 255 (KBA 2651354 above 255). A Copies window produces one stream with all copies and ignores the device copy counter; "group copies" (1-1-2-2) costs performance.
- Duplex and tray: SPAD Print Mode / Paper Tray only on new-list-driver device types (note 143375), else printer init commands; in the form: Print Mode (Smart Forms Output Options, SAPscript Print Attributes) or page resource TRY01 / TRY02 (SAPscript: note 1570644). Classic spool only, not ADS.
- Back-side terms: FRONT -> CONTACTS -> FRONT, CONTACTS without main window (check on the printer).

## 7. Barcodes
- Prefer the new barcode technology in Smart Forms (rendered as an image, any graphics-capable device): overview note 1557674, syntax 645158, QR 2030263, Datamatrix 2001392, minimum release KBA 2816016, QR not selectable in SE73 note 2340474; SAPscript needs note 1558595.
- Steps: SE73 System Bar Codes (name, symbology, alignment) in a workbench request, then a character format (SE71, or SMARTSTYLES Character Formats > Bar Code) on the field; visible only in preview / print.
- Limits: SAPscript barcode data at most 70 characters (notes 197177, 497380); old-technology barcodes show as a striped box in preview / PDF and fail on frontend printing.

## 8. Fonts and Unicode printing
- Developers use SE73 system fonts; printing resolves printer fonts per device type, else the nearest via font conversion. TrueType: SE73 Install TrueType Font / RSTXSF01 (KBA 1605966), keep "Do not replace other fonts"; PDF fonts RSTXPDF2 (non-Unicode), RSTXPDF2UC (Unicode, KBA 1606076).
- After device type, font, support pack or Unicode changes: RSTXDELL with client '*', then print a NEW spool - old spools keep the bad data.
- Unicode route: device type SWINCF (SAPSprint or G, notes 812821, 894444); after transporting it run RSCPSETCASCADINGFONTS (note 1481855). Unicode PDF: SWINCF or PDFUC, language key irrelevant.
- RTL: the form's original language must be RTL (note 1258722). Grey colour logo: convert to 256 colours before SE78 upload (KBA 1897125).

## 9. Spool errors and housekeeping
| Symptom | Cause and fix |
|---|---|
| SPOOL_INTERNAL_ERROR "spool overflow" | number range SPO_NUM exhausted: raise to 999,999 in SNRO client 000 (note 48284) |
| "invalid writer-count" | RSPO1043 released locks of a running job: keep its 10080-minute setting (note 16534) |
| "no more memory for open spool handle" | raise em/global_area_MB (note 329021) |
| SM21 DB_RTAB_ERROR on TSP0K | access method L without query command: set "do not query host spooler" |
Housekeeping: RSPO1041 (replaces RSPO0041/1040) as a periodic job with retention agreed with the business, test mode first (variant KBA 3042383); RSPO1043 daily.

## 10. Translation
- SE63: ABAP objects > Other long texts > FS Forms and Styles > SSF; save active. Into a request: RS_LXE_RECORD_TORDER (object type SSF) or SLXT, verify in SE09.
- SMLT warning "language not imported, since orig. lang. is missing" (rc 8): the form simply lacks that language - ignorable.

## 11. Closing checklist
- [ ] technology fact-checked against section 1 (licence, PDF level, client dependency) before proposing
- [ ] spool parameters set by the program: USER_SETTINGS space, TDNEWID / REQNEW, device from configuration
- [ ] every amount from a structure has its currency structure declared globally; Program Lines list their inputs and outputs
- [ ] SSF_READ_ERRORS and all exceptions (CODEPAGE, SPOOL_ERROR) evaluated
- [ ] after font / device changes RSTXDELL run and a new spool printed; regeneration (RSTXGALL) planned after transport
- [ ] translations in the same request; barcode and font fixes routed to basis
