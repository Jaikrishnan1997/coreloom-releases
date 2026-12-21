# Smart Form to Adobe form: conversion without losing logic or layout (reference of coreloom-forms)

Status: the protocol is the owner's working method (proven on his conversions on S/4HANA 2023); the feature gaps are from SAP note 1009567 and related notes as read by him (doc) - re-read the note for the system's release. Convert only when asked or when an Adobe-only feature is needed; a Smart Form that works is not a defect.

## 1. Inventory the Smart Form (everything becomes a row of the plan's logic list)
Form interface (import, tables); global definitions (data, types, field symbols); initialization code; EVERY program-lines node with its inputs and outputs; conditions on nodes; loops and tables (sort, events, subtotals); pages and windows (main, secondary, copies window, final window); page breaks and page protection; text elements, text modules and include texts; styles;
graphics and how their names are determined; barcodes; address nodes; output options per node; the languages maintained.
Callers: every driver program, the output type or determination rule, other forms that use the same text modules or styles (`sap_where_used`).
Coreloom builds this inventory with a verdict per item (`coreloom_form_convert_inventory`); prerequisites first (SKILL.md section 7).

## 2. Move the logic out first
Every program-lines node and every initialization calculation becomes a method of ONE data-provider class that fills ONE deep dictionary structure. The form keeps presentation only. This is mandatory: SAP's migration wizard carries layout elements reasonably and ABAP logic inside the form poorly. The class gets unit tests for every calculation (`coreloom-abap-coding`).

## 3. The wizard is a starting point
The Smart Forms tool's migration function creates a PDF-based form and interface, both inactive. Its tables-and-loops option has ended in an endless loop on old support packages (note 2376051 - check it is in the release). Treat the result as a draft to rebuild, not a result to ship.

## 4. Gap check: what Adobe forms do not do the Smart Forms way
| Smart Forms feature | In Adobe | In the conversion |
|---|---|---|
| program lines, sorting, automatic subtotals | no | compute in the data provider; page-dependent subtotals by form scripting |
| copies window, copy counter | no | call the form once per copy with a "copy n" value bound to a text |
| final window | no | scripting on the last page / layout-ready event |
| explicit page break in the data flow, counters per print job | different | break rules of subforms; page numbering is per form |
| central styles | no central reuse | master pages / fragments, or a template form |
| graphics from the classic graphic store | no | graphic handed over through the interface, or embedded |
| text modules and include texts with page protection, outline numbering, tabs, control commands, symbols | partial | simplify; tables instead of tabs; check every include text |
| output to mail / fax devices, OTF, ASCII, HTML | no | request the PDF and send it yourself |
| callbacks into other programs during output, partial printing, cover page | no | redesign in the driver |
| user's date and decimal format | ignored - locale only | pass language and country |
| very large documents | page limit around a thousand pages | split and merge; untagged PDF; small graphics |
| right-to-left languages | per field; whole-form mirroring only on newer designer versions | test such output explicitly |
| paper tray, duplex, print controls | by device type; print controls not supported | device settings (a basis task) |
Every hit is written into the plan with its solution before any layout work starts; a hit with no acceptable solution stops the conversion - report it.

## 5. Rebuild
Master pages for header, footer and logo; flowed subforms for item tables (repeating header row, keep-together rules); page n of m from the form's own fields; address blocks; include texts bound through the interface; fonts and paragraph styles in the form; barcodes as form objects (printer support checked).
The driver switches to the Adobe call pattern (`calls-and-output.md`); the output type points to the new form; the old form stays for rollback.

## 6. Golden master: the acceptance test
In the test client, print BOTH forms for the same documents: one item, exactly the item count that forces a page break, the maximum, long texts, every language, a credit memo, missing optional data. Compare content (extracted text, totals, page count) and layout (page images, with an agreed tolerance). Accept only identical content and layout differences a person approved.
Real documents are printed by a person or under the client's data rules (`coreloom-data-read-policy`); Coreloom's own renders use invented sample data.

## 7. Changing any existing form - layout-preserving rules
- Change only the node or field the request names. Do not regenerate, re-flow, rename or re-order windows or subforms; keep positions, fonts and styles.
- Before editing: all callers, all language versions; translations change in the same plan.
- New data goes into the interface and the data provider - never a SELECT in program lines or script.
- After activation: render the same sample sets as before and compare page by page.
- Logos, addresses and bank data shown on forms are sensitive values: binding names are enough in plans and documents.

## 8. Never
Selections or business calculations inside form nodes or scripts; a literal generated module name; COMMIT or mail send inside RAP or an update task; a GUI download from background or Fiori; copying a whole SAP driver when an extension point or data-provider extension exists; one huge flat interface; a conversion without the golden-master comparison.

## 9. Closing checklist
- [ ] inventory complete; each logic item has a data-provider method and a test
- [ ] every gap of section 4 that applies has a written solution
- [ ] driver switched, old form kept, output assignment named for the consultant
- [ ] golden-master set defined (documents, languages, edge cases) and compared; differences approved by a person
