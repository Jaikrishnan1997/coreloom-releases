# Budget the base name first (reference of coreloom-object-templates)

Read with `coreloom-abap-coding/references/object-name-limits.md` (the limit of every kind). The numbers are Coreloom's name table: the gate refuses the same names before the card.

## 1. Budget the base name first

Choose the shortest name that still reads, then check what is derived from it:
- a table with draft: at most 14, because the draft table is the table name plus `_D` and both have at most 16;
- a root view whose behaviour pool is named after it (`ZBP_` + view without Z): at most 27 (the pool is the view plus 3 characters and has at most 30);
- a service definition whose binding adds `_O4` or `_O2`: at most 23, because a binding has at most 26;
- an entity alias: at most 26 where a local handler class `lhc_<alias>` is derived, and at most 29 for the association `_<alias>`;
- a function group: at most 26 (SAP adds `SAPL` and `L...TOP`);
- a lock object: starts with `EZ` / `EY`, at most 16;
- a UI5 app: at most 15, and the same name is its ICF node;
- a prefix plus `/NAMESPACE/` counts toward every limit.

With a prefix of N characters the room left is: table 14 - N (with draft), view 27 - N, binding 23 - N. If the room is under 4, choose a shorter prefix for every object before anything is assessed.

Example: `ZXX_SALES_ORDER_ITEMS` (21) as a table is too long - `ZXX_SO_ITEM` (11). `ZBP_R_XX_SALESORDERITEMHEAD` (27) fits a pool; `ZUI_XX_SALESORDERITEM_O4` (24) fits a binding.

## 2. Names inside sources count too
Refused before the card, with the object, the line, the name, its length and the limit:
- behaviour definition: entity alias, action, determination, validation, `implementation in class` - 30 each; draft / persistent table 16;
- CDS: element and data source aliases, association and composition names, parameters - 30 each; `sqlViewName` 16;
- classes and programs: local classes and methods 30; `PARAMETERS` / `SELECT-OPTIONS` 8; text symbols `TEXT-xxx` 3; message numbers 3 digits;
- table fields and structure components 30.

## 3. Per release
- Table fields: 16 on 7.00 / 7.01 until proven otherwise; 30 from 7.02 / 7.31.
- `@AbapCatalog.sqlViewName`: only for `define view` on 7.40 SP05 - 7.54 (required there); never in a view entity.
- A view entity (custom, abstract, projection) has the name of its DDL source; a classic `define view` may differ.
- A kind below its release is not available: CDS 7.40 SP05, access control 7.40 SP10, metadata extension 7.51, behaviour definition / service definition / binding 7.54.
- ABAP Cloud: the same lengths; Z / Y or a registered namespace only; no classic UI kinds (dynpro, GUI status, transaction, Smart Form, CMOD).
- Release unknown: the gate takes the strictest value of the releases Coreloom writes to.

## 4. Closing checklist
- The base names were budgeted before the first name was written: draft table, pool, binding, handler classes and associations fit.
- Every name inside the sources is within its row.
