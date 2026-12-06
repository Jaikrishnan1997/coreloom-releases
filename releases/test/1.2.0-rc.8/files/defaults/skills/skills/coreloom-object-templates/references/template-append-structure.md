# Template: append structure on a custom table (reference of coreloom-object-templates)

Kind: `structure` (append, DDL `extend type`). Release: 7.58 (S/4HANA 2023) ADT dictionary source; without ADT dictionary endpoints: SE11 build sheet.
minRelease: r757 | maxRelease: r816 | cloud: no (classic extensibility) - DDL source through ADT; older releases: SE11 build sheet.
Checked: no offline tool parses dictionary DDL; syntax follows the ABAP keyword documentation 7.58 (EXTEND TYPE). NOT yet activated on a live system - live proof pending (real-SAP matrix).
Appends on SAP tables are classic extensibility: clean-core verdict first (`coreloom-clean-core-verdict`); prefer the Custom Fields app or the SAP extension include where the table has one.

## 1. Decide first
Name: at most 30. Inside it: structure component 30. (Coreloom's name table; a /NS/ prefix counts.)
- You own the table and it is in your package / software component: change the table itself - an append to your own table is an anti-pattern.
- The table belongs to another component, team or partner delivery: an append keeps your fields out of their object - use this template.

## 2. Objects and order
1. The base table's enhancement category allows the append: `#EXTENSIBLE_CHARACTER_NUMERIC` (character and numeric fields) or `#EXTENSIBLE_ANY`; `#NOT_EXTENSIBLE` refuses it and `#EXTENSIBLE_CHARACTER` refuses numeric types. Read it (`sap_read_definition`).
2. Data elements of the new fields (with labels) - active first.
3. The append structure `ZXX_REQ_EXT` (at most 30). Activating it re-activates the base table.
4. Consumers: CDS views that should show the fields (an extension of the view, or the view itself when you own it), programs.

## 3. Skeleton
<!-- file: zxx_req_ext.tabl (append) -->
```cds
@EndUserText.label : 'Request extension fields'
@AbapCatalog.enhancement.category : #NOT_EXTENSIBLE
extend type zxx_req with zxx_req_ext {
  zzpriority : zxx_priority;
  zzremark   : zxx_remark;
}
```

## 4. Pitfalls
- Field names start with ZZ or YY, so they never clash with fields the table's owner adds later.
- No key fields in an append; fields are added at the end; no field of type STRING / RAWSTRING when the table is buffered or the category forbids it.
- The append is its own transport object; it must travel with (or after) the base table and its data elements.
- A large table: activation adjusts the database table - plan it for a quiet time in production; check the row count first (`test_sql_select` COUNT).
- RAP and CDS on the table do not see the new fields automatically: extend the view and the projection explicitly.
- Deleting an append later deletes the column data: never part of an automatic plan.

## 5. Closing checklist
- [ ] the owner decision of section 1 recorded; clean-core verdict for an SAP table
- [ ] base table enhancement category allows the field types
- [ ] append name at most 30, fields ZZ / YY, each with a data element and labels
- [ ] consumers (views, projection, UI) extended in the same plan or listed as follow-up
- [ ] no line over 255 characters
