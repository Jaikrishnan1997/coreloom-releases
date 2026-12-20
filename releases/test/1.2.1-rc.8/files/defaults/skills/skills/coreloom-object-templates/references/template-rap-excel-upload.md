# Template: Excel upload in RAP without UI5 code (reference of coreloom-object-templates)

Name: the upload action, its two abstract entities and the parser class follow `references/name-budget.md`.

Release scope - check the connected release FIRST (`coreloom-release-gate`); the right pattern depends on it:

| Release | File picker in the action dialog (pattern A) | Stored file + process action (pattern B) | Excel parser |
|---|---|---|---|
| SAP BTP ABAP environment, S/4HANA Cloud public edition | works | works | `XCO_CP_XLSX` |
| S/4HANA 2025 on-premise / private (ABAP 8.16, SAPUI5 1.136) | works (public sample built on it) | works | `XCO_CP_XLSX` |
| S/4HANA 2023 on-premise / private (ABAP 7.58, SAPUI5 1.120) | NOT proven: an on-premise 2023 metadata issue is reported for the action-dialog stream; prove it on the system before promising it | use this | `XCO_CP_XLSX` (present on 2023, released) |
| S/4HANA 2022 | not available | check the system | check that `XCO_CP_XLSX` exists before planning |
| S/4HANA 2021 and below, ECC | not available | not available (no RAP large objects) | no released parser: say clean core is not possible; a classic upload program is a fallback the person must accept |

## 1. Pattern A - static action with a file parameter (no UI5 code, no table)
Objects and order:
1. Root abstract entity for the dialog (e.g. an optional note) with `_File : composition [1] of <file entity>`.
2. Abstract file entity: `Attachment : abap.rawstring(0)` with `@Semantics.largeObject: { mimeType: 'MimeType', fileName: 'FileName', contentDispositionPreference: #ATTACHMENT, acceptableMimeTypes: [ 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ] }`, plus `MimeType` (`@Semantics.mimeType: true`, hidden) and `FileName` (hidden); `_Param : association to parent ...`.
3. Abstract behaviour definition: `abstract; strict ( 2 ); with hierarchy;` - one `define behavior` per entity, `association _File;`, and `field ( mandatory : execute ) Attachment;`.
Entities 1 and 2 point at each other: activate them together (`coreloom-dependency-build`).
4. On the business object: `static action uploadExcel deep parameter <root abstract entity>;` (projection: `use action uploadExcel;`).
5. Metadata extension: `@UI.lineItem: [{ type: #FOR_ACTION, dataAction: 'uploadExcel', label: 'Upload' }]` - the button with the file picker.
6. Handler: `DATA(ls_file) = ls_key-%param-_file.` then parse `ls_file-attachment` (section 3); empty file = failed + message.

## 2. Pattern B - for S/4HANA 2023 (works without the action-dialog stream)
1. An upload entity (draft-enabled root on an own table) with a large-object field: `rawstring` + `@Semantics.largeObject` + mime type + file name, so the object page shows Upload.
2. An instance action `processFile` on that entity reads the stored file, creates the target objects with EML of the released business object, writes the result messages, then clears the file field.
3. Keep upload rows small: delete processed uploads (or keep only the log) so the table does not grow with file contents.

## 3. Reading the Excel (both patterns)
- `xco_cp_xlsx=>document->for_file_content( iv_file_content = lv_xstring )->read_access( )->get_workbook( )->worksheet->at_position( 1 )`.
- Pattern: `xco_cp_xlsx_selection=>pattern_builder->simple_from_to( )->from_column( ... 'A' )->to_column( ... )->from_row( ...( 2 ) )->get_pattern( )` (row 1 = header).
- `->row_stream( )->operation->write_to( REF #( lt_rows ) )->set_value_transformation( xco_cp_xlsx_read_access=>value_transformation->string_value )->execute( )` into a structure of string components; convert and check every row yourself (dates arrive as Excel serial numbers, leading zeros are lost).
- `DELETE lt_rows WHERE table_line IS INITIAL.`; catch the XCO exceptions and report "not a readable .xlsx".

## 4. Pitfalls
- Create through the released business object with EML (e.g. a `_TP` interface), never BAPI or direct table writes; check authorizations there.
- A file written by a script, not saved by Excel, can be unreadable for XCO: tell the user to open and save it once in Excel.
- Large files: create in the background (bgPF) and log with the application log; one commit per business document.
- The mandatory flag on the stream parameter may be ignored by the UI: always check for an empty file in the handler.

## 5. Closing checklist
- [ ] release checked and the pattern picked from the table above
- [ ] abstract entities activated together; abstract behaviour definition `with hierarchy`
- [ ] parser reads row 2 onward, empty rows removed, every value converted and checked
- [ ] creation via a released business object with EML; messages per row
