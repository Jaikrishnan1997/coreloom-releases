# Template: table function + AMDP (reference of coreloom-object-templates)

Kind: `cds_view` (table function) + `class` (AMDP). Release: 7.58 (S/4HANA 2023) on SAP HANA; table functions from 7.50. The same pattern inside a full CDS stack: `coreloom-abap-coding/references/template-cds-stack.md` section 6.
minRelease: r750 | maxRelease: r816 | cloud: yes (own objects) - table functions 7.50; HANA only.
Checked: table function and AMDP class with abaplint 2.120.135 at v758 - 0 findings (pack rule set, see SKILL.md; abaplint does not parse the SQLScript body - SAP's activation does). NOT yet activated on a live system - live proof pending (real-SAP matrix).
Only for what a view entity cannot express (window functions, last row per key, procedural SQLScript). A join or an aggregate: a view entity.

## 1. Objects and order
Name (CDS view entity / DDL source): at most 30. Inside it: element or data source alias 30, association / composition name 30, parameter 30. (Coreloom's name table; a /NS/ prefix counts.)
Name (class): at most 30. Inside it: local class 30, method 30. (Coreloom's name table; a /NS/ prefix counts.)
1. Tables / views the SQLScript reads - active first.
2. The AMDP class definition with `if_amdp_marker_hdb` and the method `FOR TABLE FUNCTION` (stub body).
3. The table function `ZI_XxStockAge` (at most 30). Class and table function refer to each other: activate them together in one group.
4. A view entity on top of the table function for consumers, with its access control (the table function itself bypasses access control).

## 2. Skeleton
<!-- file: zi_xxstockage.ddls -->
```cds
@EndUserText.label: 'Age of the last goods receipt per material'
@ClientHandling.type: #CLIENT_DEPENDENT
define table function ZI_XxStockAge
  with parameters
    @Environment.systemField: #CLIENT
    p_clnt     : abap.clnt,
    p_key_date : abap.dats
  returns
  {
    client   : abap.clnt;
    Material : matnr;
    Plant    : werks_d;
    AgeDays  : abap.int4;
  }
  implemented by method zcl_xx_stock_age_amdp=>get_data;
```
<!-- file: zcl_xx_stock_age_amdp.clas -->
```abap
CLASS zcl_xx_stock_age_amdp DEFINITION PUBLIC FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    INTERFACES if_amdp_marker_hdb.
    CLASS-METHODS get_data FOR TABLE FUNCTION zi_xxstockage.
ENDCLASS.

CLASS zcl_xx_stock_age_amdp IMPLEMENTATION.
  METHOD get_data BY DATABASE FUNCTION FOR HDB LANGUAGE SQLSCRIPT
                  OPTIONS READ-ONLY
                  USING zxx_gr_hist.
    lt_last = SELECT client, matnr, werks, MAX( budat ) AS budat
                FROM zxx_gr_hist
               WHERE client = :p_clnt
                 AND budat <= :p_key_date
               GROUP BY client, matnr, werks;
    RETURN SELECT client,
                  matnr AS material,
                  werks AS plant,
                  DAYS_BETWEEN( TO_DATE( budat ), TO_DATE( :p_key_date ) ) AS agedays
             FROM :lt_last;
  ENDMETHOD.
ENDCLASS.
```
Consumers: a view entity `select from ZI_XxStockAge( p_clnt: $session.client, p_key_date: $parameters.p_key_date )`; ABAP SQL fills `p_clnt` itself (`@Environment.systemField: #CLIENT`).

## 3. Pitfalls
- Client handling, the pack's form: `@ClientHandling.type: #CLIENT_DEPENDENT`, no `@ClientHandling.algorithm`, first parameter `p_clnt` with `@Environment.systemField: #CLIENT`, the client as first return element, and the SQLScript filters `:p_clnt` itself - otherwise it reads every client.
- Every table or view the body reads is listed in `USING`; CDS view entities by their entity name.
- Reading a CDS view with session-variable client handling (most released `I_` views): `CDS SESSION CLIENT` is documented as a declaration option (`AMDP OPTIONS`), which `FOR TABLE FUNCTION` methods cannot take; the working form here is not proven yet.
- Prefer the base tables with the `:p_clnt` filter above. If a CDS view is required, follow SAP's syntax-check message exactly; never add or remove an option only to satisfy an offline check.
- The SELECT list returns the elements in the order of `returns`, with the same names (SQLScript names are upper case: alias them).
- No ABAP types or ABAP SQL in the body; dates are character `YYYYMMDD`: convert with `TO_DATE` before date functions.
- `OPTIONS READ-ONLY`; no COMMIT, no writes; the method is static (`CLASS-METHODS`).
- ATC: an AMDP bypasses access control and table buffers - wrap it in a view entity with a role for any user-facing read.

## 4. Closing checklist
- [ ] a view entity cannot express it (reason on the card)
- [ ] client form as above; return list matches `returns` in order and name
- [ ] every read object in `USING`; read-only; static method
- [ ] consumer view with access control; activated as one group
- [ ] no line over 255 characters
