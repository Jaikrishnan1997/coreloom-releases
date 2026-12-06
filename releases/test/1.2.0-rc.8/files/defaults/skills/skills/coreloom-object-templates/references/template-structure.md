# Template: structure and include structure (reference of coreloom-object-templates)

Kind: `structure` (also a structure included into a table or another structure). Release: 7.58 (S/4HANA 2023) ADT dictionary source; ECC / no ADT dictionary endpoint: the same fields as an SE11 build sheet (`coreloom-ddic-build` section 4).
minRelease: r757 | maxRelease: r816 | cloud: yes (ABAP for Cloud Development) - DDL source through ADT; older releases: the same fields as an SE11 build sheet.
Checked: no offline tool parses dictionary DDL; syntax follows the ABAP keyword documentation 7.58 (DEFINE STRUCTURE, INCLUDE). NOT yet activated on a live system - live proof pending (real-SAP matrix).
Field typing order, labels, naming: `coreloom-ddic-build` sections 1-2 (read first). A type used by one program only is a local TYPES, not a dictionary structure.

## 1. Objects and order
Name: at most 30. Inside it: structure component 30. (Coreloom's name table; a /NS/ prefix counts.)
1. Domains and data elements of every component (with all labels) - active first.
2. A structure that is included: before the structure or table that includes it.
3. The structure `ZXX_S_REQUEST` (at most 30 characters; no `_` at position 2-3). Activate.
4. Its users (tables, table types, programs) after it, bottom-up (`coreloom-dependency-build`).

## 2. Skeleton
<!-- file: zxx_s_request.tabl (structure) -->
```cds
@EndUserText.label : 'Request data for upload'
@AbapCatalog.enhancement.category : #NOT_EXTENSIBLE
define structure zxx_s_request {
  req_id : zxx_req_id;
  werks  : werks_d;
  @Semantics.quantity.unitOfMeasure : 'zxx_s_request.meins'
  menge  : zxx_req_qty;
  meins  : meins;
}
```
<!-- file: zxx_s_admin.tabl (structure to include into tables) -->
```cds
@EndUserText.label : 'Administrative data'
@AbapCatalog.enhancement.category : #NOT_EXTENSIBLE
define structure zxx_s_admin {
  created_by            : abp_creation_user;
  created_at            : abp_creation_tstmpl;
  local_last_changed_by : abp_locinst_lastchange_user;
  local_last_changed_at : abp_locinst_lastchange_tstmpl;
  last_changed_at       : abp_lastchange_tstmpl;
}
```
Including it - in a table (`define table zxx_req { ... }`), after the key fields:
```cds
  include zxx_s_admin;
```
With a group name (ABAP addresses it as `ls_row-admin`): `admin : include zxx_s_admin;`. The same structure twice needs a suffix of at most 3 characters: `monday : include zxx_s_day with suffix _mo;`.

## 3. Pitfalls
- Every component typed by a data element; amount and quantity components name their reference field (`@Semantics.amount.currencyCode` / `@Semantics.quantity.unitOfMeasure`, `'<structure>.<field>'`) - activation fails without it.
- Enhancement category always stated (`#NOT_EXTENSIBLE` unless appends are wanted); a missing one is an activation warning and blocks appends later.
- A structure included into a TABLE must be flat: no string tables, references or nested tables (allowed in plain structures only); its enhancement category must be compatible with the table's.
- Component name plus suffix at most 30 characters; no reserved word (table TRESE), no SAP system field name.
- Changing an included structure changes every table that includes it: where-used first, conversion risk (`coreloom-ddic-build` section 3).
- RFC and ALV need a dictionary structure; a CDS entity can also serve as a type for reads.

## 4. Closing checklist
- [ ] name at most 30, Z / Y, no `_` at position 2-3; description set
- [ ] every component has a data element with labels; reference fields for amounts / quantities
- [ ] enhancement category stated; included structures flat when used in a table
- [ ] included structure activated before its includer; where-used read for a change
- [ ] no line over 255 characters
