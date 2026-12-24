# Modularization, read-once and value homes (reference of coreloom-abap-coding)

Status: SAP's public Clean ABAP guide (OO, constants, tables) restated for brownfield; release rows doc. Read when: a FORM, a repeated read, a reading method, or a business literal is planned.

## 1. Where new logic goes (every release, ECC included)
| Situation | New logic goes into | Never |
|---|---|---|
| new report | a class; events only create it and call one method each | new FORMs |
| existing FORM-based report | smallest change in the owning FORM; new behaviour beyond a few statements = a local-class method called from it | converting the whole program |
| modules, exit includes, function modules, RFC entries | thin shell calling a class | logic in the shell |
| logic used by two programs, services or jobs | one global class (CDS view for reads) in the owning package | copies; shared includes |
| 7.02 / 7.31 | classes (declare up front); FORM only where a framework demands it | a new function group for logic |
New FORMs, PERFORM ... IN PROGRAM and PERFORM ON COMMIT for new logic are findings (reduce_procedural_code, no_external_form_calls).

## 2. Read once: the data-access layer
1. One data set is read once per run (dialog step, job step, OData request); the same table and WHERE twice is a finding, also across methods.
2. Reads of one business object live in ONE reading class (or CDS view) of the owning package, behind an interface (callers and tests hold the interface; a double replaces it): typed filters in, narrow typed tables out. Callers do not SELECT those tables themselves.
3. Before a new read: search a reader (`coreloom_knowledge_search`, `sap_where_used`, `sap_search_objects`) and a released view.
4. A buffer: hashed by read key, filled on first use, resettable, per internal session; never shared across users or for data the run changes.
5. Per-row lookups (texts, master data, read-only modules): distinct keys, one read (join, FROM @itab 7.52+, guarded FAE), hashed table.
6. Large reads: package size or cursor (sql-exact-rules.md), never single rows.
### Reader template with its SQL test double (abaplint 2.120.90 at v758 and v752: 0 issues with a supplied table; SQL test environment 7.52+, doc)
ZXX_ORDER (client, order_id key, status, amount, currency) stands in; real tables use data elements.
<!-- file: zif_xx_order_reader.intf -->
```abap
INTERFACE zif_xx_order_reader PUBLIC.
  TYPES: BEGIN OF ty_order,
           order_id TYPE zxx_order-order_id,
           status   TYPE zxx_order-status,
           amount   TYPE zxx_order-amount,
           currency TYPE zxx_order-currency,
         END OF ty_order.
  TYPES tt_orders TYPE STANDARD TABLE OF ty_order WITH EMPTY KEY.
  TYPES tt_order_ids TYPE RANGE OF zxx_order-order_id.
  METHODS read_orders
    IMPORTING it_order_ids     TYPE tt_order_ids
    RETURNING VALUE(rt_orders) TYPE tt_orders.
ENDINTERFACE.
```
<!-- file: zcl_xx_order_reader.clas (main + test include) -->
```abap
CLASS zcl_xx_order_reader DEFINITION PUBLIC FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    INTERFACES zif_xx_order_reader.
ENDCLASS.

CLASS zcl_xx_order_reader IMPLEMENTATION.
  METHOD zif_xx_order_reader~read_orders.
    SELECT order_id, status, amount, currency
      FROM zxx_order
      WHERE order_id IN @it_order_ids
      ORDER BY order_id
      INTO TABLE @rt_orders ##SUBRC_OK.
  ENDMETHOD.
ENDCLASS.
```
```abap
CLASS ltc_read_orders DEFINITION FINAL FOR TESTING
  DURATION SHORT RISK LEVEL HARMLESS.
  PRIVATE SECTION.
    CLASS-DATA go_sql_env TYPE REF TO if_osql_test_environment.
    DATA mo_cut TYPE REF TO zif_xx_order_reader.
    CLASS-METHODS class_setup.
    CLASS-METHODS class_teardown.
    METHODS setup.
    METHODS reads_only_selected_ids FOR TESTING.
ENDCLASS.

CLASS ltc_read_orders IMPLEMENTATION.
  METHOD class_setup.
    go_sql_env = cl_osql_test_environment=>create( i_dependency_list = VALUE #( ( 'ZXX_ORDER' ) ) ).
  ENDMETHOD.
  METHOD class_teardown.
    go_sql_env->destroy( ).
  ENDMETHOD.
  METHOD setup.
    go_sql_env->clear_doubles( ).
    DATA lt_rows TYPE STANDARD TABLE OF zxx_order WITH EMPTY KEY.
    lt_rows = VALUE #( ( order_id = '0000000001' status = 'N' )
                       ( order_id = '0000000002' status = 'A' ) ).
    go_sql_env->insert_test_data( lt_rows ).
    mo_cut = NEW zcl_xx_order_reader( ).
  ENDMETHOD.
  METHOD reads_only_selected_ids.
    DATA(lt_orders) = mo_cut->read_orders(
      VALUE #( ( sign = 'I' option = 'EQ' low = '0000000002' ) ) ).
    cl_abap_unit_assert=>assert_equals( act = lines( lt_orders ) exp = 1 ).
    cl_abap_unit_assert=>assert_equals( act = lt_orders[ 1 ]-status exp = 'A' ).
  ENDMETHOD.
ENDCLASS.
```
Plan check: list each read with its WHERE; identical lines merge; a table another class already reads = call it or say why not.

## 3. One home per value
| Value | Home | Not |
|---|---|---|
| text a user reads | message or text symbol / selection text (translated) | constants, SO10 |
| long form text | standard text (SO10) or the form's text module | code |
| fixed technical value | named constant typed from the field, grouped; enum from 7.51 | bare literal |
| value business may change (thresholds, plants, accounts, document types, recipients) | own customizing table + maintenance view, keyed by its org unit | constant |
| job run parameter | selection parameter + variant; TVARVC only if jobs share it | hidden literal |
| rule business changes often | BRF+ if the client runs it, else customizing | a CASE edited each quarter |
A business literal in a condition is a finding; constant -> customizing is a design change (own plan line, rows on a customizing request).

## 4. Closing checklist
- [ ] no new FORM; no read twice; reader or released view searched first; buffers resettable per session; literals in their home
