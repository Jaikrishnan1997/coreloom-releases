---
name: coreloom-forms
description: Use for print form and output work - Smart Forms, Adobe forms, SAPscript texts, styles, graphics - when a form is to be read and explained, previewed with sample data, changed, or built from a PDF or paper layout. Sets how the form is read, how sample values are invented, how a layout becomes form elements and how the print is compared with the target. Not for screens or reports.
---
# Print forms: read, preview, change, build from a layout

Release scope: Smart Forms and SAPscript on ECC and S/4HANA on-premise / private cloud, Adobe forms where the document service runs; Public Cloud form templates only as a specification for a key user. Per release: section 6, `coreloom-release-gate`.

Form work ends with a rendered result compared against a target, never with "activated".
By task: which technology, how a driver calls a Smart Form or an Adobe form, PDF / mail / merge, output management (NAST against the newer framework), cloud forms, document-service errors -> `references/calls-and-output.md`; converting a Smart Form to an Adobe form, and the rules for changing any existing form without touching its layout -> `references/adobe-conversion.md`.
Before an Adobe preview, a real-data preview or any conversion: section 7.

## 1. Read before anything
Read the form through Coreloom's form reader (the app's form viewer and the helper ZCFGAI_FORM_READ behind it): pages and windows with position and size, the element tree, the interface (parameters, tables), global definitions, the styles, graphics and standard texts it uses, and the program lines. Then find the callers:
print program or class, output type or output determination, the structure each interface parameter is filled from (`sap_where_used`, `sap_read_source`).
Explain the form in this order: when it prints, what data comes in, page flow (first / next page, main window), what each window shows, the conditions that hide or show elements, the texts by language. Program lines are code: reviewed like code.

## 2. Preview with sample data
Purpose: show the layout without a business document. Rules for the sample values:
- Invent them; never copy rows from a client table into a preview (`coreloom-data-read-policy`). Obvious fakes only: no real names, addresses, tax or bank numbers.
- Size every value to its dictionary type and use the longest realistic case: full-length names, the largest amount with separators and currency, long material texts, the maximum number of address lines.
- Fill item tables with enough rows to force a page break, and include one row of every item kind the form distinguishes.
- One set per language and per branch the form has (first page / next page, with and without discount, foreign currency).
Render through the form renderer (ZCFGAI_FORM_RENDER; nothing is printed, spooled or sent). Program lines of the form run as in a real print and may read the database: say so before rendering a form whose code reads tables, and render in the development or test client only.
A render can therefore carry real values: they reach you masked - copy stand-ins exactly, quote positions and lengths rather than values, never paste rendered content into plans, tickets or documents.
Report what the render shows and what it cannot: cut-off and overflowing fields, empty windows, page breaks, fonts of the output device. The render is evidence, not approval: a person looks at the PDF.

## 3. Change a form
Clean-core and reuse first: is it SAP's form, a customer copy, or a customer form (`coreloom-reuse-first`)? SAP's form is never changed - copy by the client's rule or use the customer form already assigned in output determination.
Change the smallest element set; keep window names and the interface stable unless the request says otherwise - callers depend on both. New texts in every language the form prints in. Styles before hard formatting: reuse the paragraph and character formats that exist; a new one is a named addition, not an inline override.
The change goes through a change plan with the form steps (form, style, text, graphic), preceded by its test run. After activation: render the same sample sets as before and compare page by page.

## 4. Build from a PDF or paper layout
1. **Measure the target:** page size and orientation, margins, each block's position and size, fonts and sizes, lines and boxes, logos, which areas repeat per page and which grow.
2. **Decide with the person, before building:** which block is the item table (the main window), which values are fields (and from where), which are fixed texts, what happens on page two, which languages. Never guess a field's source from its caption.
3. **Map to form elements:** fixed areas -> windows; growing table -> main window with a table and header / footer; fixed text -> text elements; values -> fields of the interface structures; logo -> a graphic already in the system or a new one by plan. Use existing styles; propose a new style only when no format fits.
4. **Interface:** dictionary structures typed per `coreloom-ddic-build`; one structure for header data, one table type for items.
5. **Build by plan, render, compare:** overlay the render on the target, list every difference (position, font, missing value, break), fix, repeat. Stop after three rounds without progress and show the differences.
A scan gives positions, not truth: captions, legal texts and numbers are typed by a person or confirmed line by line.

## 5. Driver side
The print program fills the interface and nothing else: no layout decisions in code, no data selection inside the form. Output determination (condition records or the newer rule-based output) is customizing - a runbook for the consultant role, not part of the form plan.

Allowed in: `FP_JOB_OPEN` / form call / `FP_JOB_CLOSE` and `SSF_FUNCTION_MODULE_NAME` + the generated module only in the driver (print program, output-management callback, report);
in background DEST and NODIALOG are mandatory; a NACE entry routine opens no dialog when the screen flag is off, sends no type E message (`NAST_PROTOCOL_UPDATE` + return code) and does not COMMIT WORK - the output run owns the unit of work (verify on your release).

## 6. Releases
Smart Forms and SAPscript exist on every on-premise release; Adobe forms need the document service (check, do not assume); cloud form templates are outside this skill. The form reader, renderer and form steps run through the ZCFGAI helpers (S/4HANA 2023 syntax): where Health does not show them, sections 2-4 are not possible through Coreloom:
read what ADT shows (print program, interface structures), say so, and deliver the change as a specification for a person.

## 7. Prerequisites and conversion inventory (owner decisions 13 Nov 2026)
First `coreloom_form_prereq` (read only; runs no report or test). Per check ok / missing / unknown, what it proves, what it cannot, who fixes it:
- ADS: destination ADS of type G exists (a count, no host or user read), ICF /sap/bc/fp and /sap/bc/fpads active. That ADS answers is proven only by SAP's test FP_PDF_TEST_00: Basis runs it, the owner records the result in the app - never run or request it yourself.
- Hold-only device: locked in SPAD (requests stay in the spool, nothing prints), no frontend / mail / pool device.
- Client: development / test / production; SAP client category P counts as production. Authorizations: display per form kind, output to the device.
The engine refuses, with the fix in the error (pass it on, no way round): Adobe preview without ADS ok; Adobe save and conversion without ADS ok or outside the development client.
The print-program run: refused outside development clients, without a hold-only device, or for a program not on the client's verified list (empty by default; only the owner adds one after verifying it, audited). Reading, outline and the inventory need no ADS.
Then `coreloom_form_convert_inventory` (analysis only, nothing generated): SAPscript -> Smart Form (default) or Adobe; Smart Form -> Adobe; an Adobe form is the target already.
Each part gets converts 1:1 / with a stated change / needs a person / not possible, with the reason (SAP's documented migration limits), plus the driver programs' form calls with parameters. Page with offset = nextOffset. Every "person" and "not possible" item is a row of the plan's logic list; a "not possible" item without an accepted solution stops the conversion.
Changing, debugging or printing an existing SAPscript / Smart Form / Adobe form (driver traps, OTF-spool-PDF routes, NACE driver, printer and font symptoms): `references/forms-legacy-lessons.md`.
SAPscript / Smart Forms rules and print output (interface and currency references, regeneration, ITCPO / SSFCOMPOP and new spool, barcodes, duplex / tray / copies, fonts and Unicode, spool errors, translation): `references/print-spool-smartforms.md`.
Adobe forms (SFP) objects, SFPOUTPUTPARAMS field map, bundling and PDF return, ADS troubleshooting, and SAP Forms service by Adobe on BTP (plans, connecting S/4HANA on-premise or the ABAP environment, fallback, REST API, template store): `references/adobe-forms-service.md`.
