# SAPscript, Smart Forms and Adobe forms - lessons and traps (reference of coreloom-forms)

Status: restated from SAP's ABAP Development wiki review (29 Nov 2026), own wording; rows marked "check" are unproven live (confirm the object or report on the system first). Read when an existing classic form must be changed, debugged or printed; technology choice and call patterns are in `calls-and-output.md`, conversion in `adobe-conversion.md`.

## 1. SAPscript: only to keep an existing form running
| Topic | Rule |
|---|---|
| driver order | OPEN_FORM, START_FORM, WRITE_FORM per window / element, END_FORM, CLOSE_FORM; CLOSE_FORM runs on every path |
| several layouts in one spool (portrait + landscape) | OPEN_FORM without a form name, then START_FORM / WRITE_FORM / END_FORM per form, one CLOSE_FORM |
| window kinds | MAIN carries the growing item data and flows over pages; VAR / CONST / GRAPH windows are fixed per page |
| long texts | in the layout use the INCLUDE command (name, object, id, language); READ_TEXT is only for ABAP code |
| extra values without touching the driver | PERFORM ... IN PROGRAM in the layout; input and output are ITCSY name / value tables, values are character strings |
| footer only on the last page | condition on the next-page symbol being 0 |
| keep a block together | PROTECT ... ENDPROTECT |
| boxes and lines | POSITION / SIZE once, then BOX; a line is a box with width or height 0 |
| tools | translation SE63; backup / restore of a form RSTXSCRP; any spool to PDF RSTXPDFT4 (check each on the release) |
| ampersand in the line editor | an ampersand starts a symbol: mask it when it is literal text |
Never start a new SAPscript form; inventory of custom forms: TADIR object FORM with a Z / Y name.

## 2. Smart Forms: traps seen in practice
| Symptom / need | Cause and fix |
|---|---|
| "no runtime object exists" after import | the generated module is missing or stale: run the form's check to see the real error, then activate (regenerate) it in the target system |
| debug a node | open the generated function module (name from SSF_FUNCTION_MODULE_NAME) and search it for the node, text or variable name; set the breakpoint there |
| page break on a condition | counter in program lines inside the loop, alternative node on the counter, command node "go to new page", then reset the counter |
| print only some pages without the dialog | page selection field TDPAGESLCT of the output options ("1-3" or "2,5") |
| SSFCOMPOSER250 (table row over about 176 cm) | one cell holds too much text: split the text over rows or use a loop instead of a table |
| barcode not centred | the composer does not know the barcode width: give the barcode its own window sized to it and place the window |
| error on spool attribute S_LZPL_SETUP | the attribute is set twice with different values: set it once, send other commands as print controls |
| translations missing in the next system | custom forms are translated in SE63; collect them into a request with the translation recording (SLXT, object type SSF, check "object exists"), then trim the request in SE09 (check) |
| SAP standard form translated, copy is not | the attribute "translate into all languages" travels with SAP's form only; translate the copy yourself |
| copied sample code | old samples call a different variable than the one filled with the module name, or skip sy-subrc after the name lookup: compare with `calls-and-output.md` section 3 |

## 3. Adobe forms: scripting lessons
- Scripting (FormCalc or JavaScript) is for presentation only: show / hide (presence hidden), read-only (access), highlight a field (border fill colour), page numbers, conditional text. Data, selections and totals come from the driver or data provider.
- Prefer layout-ready / calculate events for page-dependent values; date handling in FormCalc (number-to-date, date-to-number) uses a pattern, keep the same pattern for parse and format.
- Switching a picture: embed the candidates and assign the chosen one to an image field in a script; images loaded from a URL are blocked by Adobe Reader since 8.1.
- A form-wide "make everything read-only" is a loop over the fields of the page content in script, not one setting per field.
- Do not read layout files or form-builder internals (FP* classes, layout tables) in custom code: unreleased; use them only for a one-time quality check, and say so (check).

## 4. OTF, spool and PDF routes for classic forms
| Source | Route |
|---|---|
| SAPscript | OPEN_FORM option TDGETOTF, CLOSE_FORM returns the OTF, CONVERT_OTF with format PDF |
| Smart Form | control parameter GETOTF (with NO_DIALOG), OTF in JOB_OUTPUT_INFO, CONVERT_OTF |
| existing OTF spool request | CONVERT_OTFSPOOLJOB_2_PDF |
| classical list spool | CONVERT_ABAPSPOOLJOB_2_PDF |
| Adobe form | the PDF comes back as an XSTRING: use it directly, no OTF step |
- Binary table to XSTRING and back: SCMS_BINARY_TO_XSTRING / SCMS_XSTRING_TO_BINARY with the exact byte length; never build the XSTRING by concatenating lines.
- Spool of a submitted list: take the spool number the submit returns; never rebuild the spool title and scan TSP01 for the newest entry.
- Spool written by a NAST output (ECC; still valid while the application stays on NAST): the number is in the output processing log (table CMFP, linked from the NAST record) - check the message fields on the system before relying on them.
- PDF preview inside SAP GUI only: HTML viewer control in a container (LOAD_DATA with type application/pdf, then SHOW_URL), free the container on exit. Not in Fiori, not in background.
- Files: GUI download only in dialog; in background OPEN DATASET in binary mode on a validated logical path. Never a hard-coded C:\ path, never a PDF stored in a Z table to be downloaded later.
- Workflow: no frontend access from a workflow step; attach the PDF to the work item or send it by mail (BCS, commit rules in `calls-and-output.md` section 5).

## 5. NACE (classic output) driver specifics (ECC and S/4 applications still on NAST)
- Entry routine with two parameters: return code (0 = processed) and the screen flag (set = preview requested); never a dialog when the flag is off.
- Read the NAST record: object key (document number), output language (NAST-SPRAS into the document / control parameters), printer and print-immediately settings into the output options.
- Form name from the processing routine entry in TNAPR (Smart Form / PDF form field) instead of a literal, so customizing can swap forms (check the field per form type).
- Every failure goes into the processing log with NAST_PROTOCOL_UPDATE and a non-zero return code; no message of type E that stops the output run.
- Delivery notes: print data via LE_SHP_DLV_OUTP_READ_PRTDATA, choosing the header / item / address blocks with its read flags (check signature).
- Fill the output parameters (device, preview, no dialog) before FP_JOB_OPEN; wiki samples often skip this and the name lookup's return code.

## 6. Printer, font and graphic traps
| Symptom | Cause and fix |
|---|---|
| "#" printed instead of a character (typographic quote, special sign) | character missing in the device type's character set: prove it in the OTF, then cascading fonts or the Unicode print solution (notes 812821, 1812076); cascading fonts with access method C: check |
| huge spool for a multi-page form | logo sent on every page: in SE78 mark the graphic as resident in printer memory |
| barcode prints wrong height / width | SAPscript / Smart Forms barcodes are system barcodes in SE73 with device-type print controls (prefix / suffix): a basis change, not a form change |
| TrueType barcode font misprints | set the font only in the character format's font settings, leave its barcode part empty; font uploaded in SE73 |
| logo upload | SE78 (also for Smart Forms and Adobe graphics); RSTXLDMC and TIFF-as-text are legacy; never insert into the graphic tables from own code |
| label printer (ZPL and similar) | printer-native code in a SAPscript text is legacy; prefer an Adobe form with barcode objects and a label device type (check printer support) |

## 7. Closing checklist
- [ ] the form kind is known and a classic form stays classic unless conversion was asked (`adobe-conversion.md`)
- [ ] no copied wiki driver code: name lookup, return codes and output parameters checked against `calls-and-output.md`
- [ ] PDF route from section 4 named; no frontend download in background, workflow or Fiori
- [ ] translations and graphics travel in the same request as the form
- [ ] print symptoms (#, spool size, barcode) handled as device / basis issues, not by editing the layout
