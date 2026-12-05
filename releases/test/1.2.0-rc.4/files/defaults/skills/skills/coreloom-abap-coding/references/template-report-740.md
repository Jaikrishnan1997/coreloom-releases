# Template: report for 7.40 and 7.31 - classic ABAP SQL, FOR ALL ENTRIES, SALV (reference of coreloom-abap-coding)

Status: written for SAP_BASIS 7.40 SP02 (ECC 6.0 EHP7): classic SQL without host-variable escapes and comma lists, inline declarations and constructor operators only where SP02 has them. abaplint 2.120.90 at v740sp02 (the pack's rule set without the two rules that demand escaped SQL):
0 parser errors; notes only - 3 x "check sy-subrc" after SELECT ... INTO TABLE (SAP does not ask for it; the caller handles the empty result), 2 x "unsecure FAE" (that rule reports every FOR ALL ENTRIES, guard or not). doc, NOT proven: Coreloom has not activated anything on a 7.40 or 7.31 system; SAP's syntax check there decides. For 7.58 use `template-report.md`.
On ECC Coreloom writes programs and classes only: the text elements below are created with the program where the system has the route, otherwise by the developer (`coreloom-release-gate`). Tables and authorization object are read from the system first.

Classic ECC variant (clearly ECC only): it reads SAP tables directly (T001W, EKKO, EKPO, LFA1) and may jump to a transaction - correct on ECC, which has no clean-core levels. Never copy it to S/4HANA: there the same reads and CALL TRANSACTION rate clean-core level C (live check 5 Dec); use `template-report.md` (released CDS views, no CALL TRANSACTION).
Classic navigation on ECC only (double click on the SALV events object, after SET PARAMETER ID 'BES' for the order number): `CALL TRANSACTION 'ME23N' WITH AUTHORITY-CHECK AND SKIP FIRST SCREEN.` inside TRY ... CATCH cx_sy_authorization_error (the authority addition is in SAP keyword documentation 7.40, read 2026-11-12; without it ATC reports a security finding).

Allowed in: the dialog statements here (MESSAGE, SALV display) only in the report's events and local class; `classic-patterns.md` section 2 table.

## 1. Text elements
| Kind | Id | Text |
|---|---|---|
| text symbol | T01 | Selection |
| text symbol | E01 | Enter a plant or a purchasing document |
| text symbol | E02 | No data found |
| text symbol | E03 | No authorization for the selected plants |
| selection text | S_WERKS, S_EBELN | dictionary reference |

## 2. Source (open purchase order items with the vendor name - FOR ALL ENTRIES as asked for)
<!-- file: zxx_open_po_items.prog -->
```abap
REPORT zxx_open_po_items.

DATA gv_werks TYPE werks_d.
DATA gv_ebeln TYPE ebeln.

SELECTION-SCREEN BEGIN OF BLOCK b01 WITH FRAME TITLE text-t01.
SELECT-OPTIONS s_werks FOR gv_werks.
SELECT-OPTIONS s_ebeln FOR gv_ebeln.
SELECTION-SCREEN END OF BLOCK b01.

CLASS lcl_report DEFINITION FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    METHODS run.
  PRIVATE SECTION.
    TYPES: BEGIN OF ty_row,
             ebeln TYPE ekpo-ebeln,
             ebelp TYPE ekpo-ebelp,
             werks TYPE ekpo-werks,
             matnr TYPE ekpo-matnr,
             menge TYPE ekpo-menge,
             meins TYPE ekpo-meins,
             lifnr TYPE ekko-lifnr,
             name1 TYPE lfa1-name1,
           END OF ty_row,
           tt_row TYPE STANDARD TABLE OF ty_row WITH DEFAULT KEY,
           BEGIN OF ty_head,
             ebeln TYPE ekko-ebeln,
             lifnr TYPE ekko-lifnr,
           END OF ty_head,
           tt_head TYPE SORTED TABLE OF ty_head WITH UNIQUE KEY ebeln,
           BEGIN OF ty_vendor,
             lifnr TYPE lfa1-lifnr,
             name1 TYPE lfa1-name1,
           END OF ty_vendor,
           tt_vendor      TYPE SORTED TABLE OF ty_vendor WITH UNIQUE KEY lifnr,
           tt_werks_range TYPE RANGE OF werks_d.
    CONSTANTS c_actvt_display TYPE activ_auth VALUE '03'.
    CONSTANTS c_sign_include  TYPE ddsign VALUE 'I'.
    CONSTANTS c_option_equal  TYPE ddoption VALUE 'EQ'.
    DATA mt_rows    TYPE tt_row.
    DATA mt_allowed TYPE tt_werks_range.
    METHODS read_allowed_plants.
    METHODS read_items.
    METHODS read_heads
      RETURNING VALUE(rt_head) TYPE tt_head.
    METHODS read_vendors
      IMPORTING it_head          TYPE tt_head
      RETURNING VALUE(rt_vendor) TYPE tt_vendor.
    METHODS add_vendors.
    METHODS display.
ENDCLASS.

CLASS lcl_report IMPLEMENTATION.
  METHOD run.
    IF s_werks[] IS INITIAL AND s_ebeln[] IS INITIAL.
      MESSAGE text-e01 TYPE 'S' DISPLAY LIKE 'E'.
      RETURN.
    ENDIF.
    read_allowed_plants( ).
    IF mt_allowed IS INITIAL.
      MESSAGE text-e03 TYPE 'S' DISPLAY LIKE 'E'.
      RETURN.
    ENDIF.
    read_items( ).
    IF mt_rows IS INITIAL.
      MESSAGE text-e02 TYPE 'S' DISPLAY LIKE 'W'.
      RETURN.
    ENDIF.
    add_vendors( ).
    display( ).
  ENDMETHOD.

  METHOD read_allowed_plants.
    DATA lt_plants TYPE STANDARD TABLE OF t001w-werks WITH DEFAULT KEY.

    CLEAR mt_allowed.
    SELECT werks FROM t001w
      INTO TABLE lt_plants
      WHERE werks IN s_werks
      ORDER BY werks.
    IF sy-subrc <> 0.
      RETURN.
    ENDIF.
    LOOP AT lt_plants INTO DATA(lv_werks).
      AUTHORITY-CHECK OBJECT 'M_BEST_WRK'
        ID 'ACTVT' FIELD c_actvt_display
        ID 'WERKS' FIELD lv_werks.
      IF sy-subrc = 0.
        INSERT VALUE #( sign   = c_sign_include
                        option = c_option_equal
                        low    = lv_werks ) INTO TABLE mt_allowed.
      ENDIF.
    ENDLOOP.
  ENDMETHOD.

  METHOD read_items.
    CLEAR mt_rows.
    SELECT ebeln ebelp werks matnr menge meins
      FROM ekpo
      INTO CORRESPONDING FIELDS OF TABLE mt_rows
      WHERE ebeln IN s_ebeln
        AND werks IN mt_allowed
        AND loekz = space
        AND elikz = space
      ORDER BY ebeln ebelp.
  ENDMETHOD.

  METHOD read_heads.
    TYPES: BEGIN OF ty_driver,
             ebeln TYPE ekko-ebeln,
           END OF ty_driver.
    DATA lt_driver TYPE STANDARD TABLE OF ty_driver WITH DEFAULT KEY.
    DATA ls_driver TYPE ty_driver.

    " guard 1: driver without duplicates (typed from the database field: guard 4)
    LOOP AT mt_rows ASSIGNING FIELD-SYMBOL(<ls_row>).
      ls_driver-ebeln = <ls_row>-ebeln.
      APPEND ls_driver TO lt_driver.
    ENDLOOP.
    SORT lt_driver BY ebeln.
    DELETE ADJACENT DUPLICATES FROM lt_driver COMPARING ebeln.
    " guard 2: an empty driver would read the whole table
    IF lt_driver IS NOT INITIAL.
      " guard 3: full primary key in the field list; guard 5: no ORDER BY, the target is sorted
      SELECT ebeln lifnr
        FROM ekko
        INTO TABLE rt_head
        FOR ALL ENTRIES IN lt_driver
        WHERE ebeln = lt_driver-ebeln.
    ENDIF.
  ENDMETHOD.

  METHOD read_vendors.
    TYPES: BEGIN OF ty_driver,
             lifnr TYPE lfa1-lifnr,
           END OF ty_driver.
    DATA lt_driver TYPE STANDARD TABLE OF ty_driver WITH DEFAULT KEY.
    DATA ls_driver TYPE ty_driver.

    LOOP AT it_head ASSIGNING FIELD-SYMBOL(<ls_head>) WHERE lifnr IS NOT INITIAL.
      ls_driver-lifnr = <ls_head>-lifnr.
      APPEND ls_driver TO lt_driver.
    ENDLOOP.
    SORT lt_driver BY lifnr.
    DELETE ADJACENT DUPLICATES FROM lt_driver COMPARING lifnr.
    IF lt_driver IS NOT INITIAL.
      SELECT lifnr name1
        FROM lfa1
        INTO TABLE rt_vendor
        FOR ALL ENTRIES IN lt_driver
        WHERE lifnr = lt_driver-lifnr.
    ENDIF.
  ENDMETHOD.

  METHOD add_vendors.
    DATA(lt_head)   = read_heads( ).
    DATA(lt_vendor) = read_vendors( lt_head ).

    LOOP AT mt_rows ASSIGNING FIELD-SYMBOL(<ls_row>).
      READ TABLE lt_head INTO DATA(ls_head) WITH TABLE KEY ebeln = <ls_row>-ebeln.
      IF sy-subrc <> 0.
        CONTINUE.
      ENDIF.
      <ls_row>-lifnr = ls_head-lifnr.
      READ TABLE lt_vendor INTO DATA(ls_vendor) WITH TABLE KEY lifnr = ls_head-lifnr.
      IF sy-subrc = 0.
        <ls_row>-name1 = ls_vendor-name1.
      ENDIF.
    ENDLOOP.
  ENDMETHOD.

  METHOD display.
    DATA lo_salv TYPE REF TO cl_salv_table.
    DATA lx_msg  TYPE REF TO cx_salv_msg.

    TRY.
        cl_salv_table=>factory(
          IMPORTING r_salv_table = lo_salv
          CHANGING  t_table      = mt_rows ).
      CATCH cx_salv_msg INTO lx_msg.
        MESSAGE lx_msg TYPE 'S' DISPLAY LIKE 'E'.
        RETURN.
    ENDTRY.
    lo_salv->get_functions( )->set_all( abap_true ).
    lo_salv->get_columns( )->set_optimize( abap_true ).
    DATA(lo_layout) = lo_salv->get_layout( ).
    lo_layout->set_key( VALUE #( report = sy-repid ) ).
    lo_layout->set_save_restriction( if_salv_c_layout=>restrict_none ).
    lo_salv->display( ).
  ENDMETHOD.
ENDCLASS.

START-OF-SELECTION.
  NEW lcl_report( )->run( ).
```

## 3. The same result with one join (what to propose in one line when FOR ALL ENTRIES was not required)
Replace read_items, read_heads, read_vendors and add_vendors by this statement in read_items - classic join syntax, valid from 7.31; the field order equals the row type:
<!-- fragment: one statement, checked inside the program above -->
```abap
    SELECT p~ebeln p~ebelp p~werks p~matnr p~menge p~meins k~lifnr v~name1
      FROM ekpo AS p
      INNER JOIN ekko AS k ON k~ebeln = p~ebeln
      LEFT OUTER JOIN lfa1 AS v ON v~lifnr = k~lifnr
      INTO TABLE mt_rows
      WHERE p~ebeln IN s_ebeln
        AND p~werks IN mt_allowed
        AND p~loekz = space
        AND p~elikz = space
      ORDER BY p~ebeln p~ebelp.
```

## 4. What each release cannot take
| Written here (7.40 SP02) | On 7.31 write | From which level the modern form exists |
|---|---|---|
| DATA( ) and FIELD-SYMBOL( ) inline | DATA / FIELD-SYMBOLS at the start of the method, typed from the table fields | 7.40 SP02 |
| NEW lcl_report( )->run( ) | DATA lo_report TYPE REF TO lcl_report. CREATE OBJECT lo_report. lo_report->run( ). | 7.40 SP02 |
| VALUE #( sign = ... ) in INSERT | fill a work area of the range's line type, then INSERT it | 7.40 SP02 |
| VALUE #( report = sy-repid ) | DATA ls_key TYPE salv_s_layout_key. ls_key-report = sy-repid. | 7.40 SP02 |
| classic SQL: blanks between fields, INTO before WHERE, no escapes | the same | SP05: commas and escaped host variables - then the whole statement, INTO last |
| declared SELECT targets | the same | SP08: inline targets; the Boolean function for conditions |
| FOR ALL ENTRIES | the same | 7.52: the internal table as data source (`sql-for-all-entries.md`) |
Not on 7.40 or below: view entities, RAP, table functions (7.50), the SQL test environment (7.52). Chained method calls and string templates work from 7.02. One source, one style: never mix classic and escaped SQL in one statement.

## 5. Closing checklist
- [ ] release line read; no construct newer than it (table of section 4)
- [ ] every text symbol and selection text of section 1 exists; authorization object and fields read from the system
- [ ] every FOR ALL ENTRIES shows the five guards; the join was named as the alternative
- [ ] SELECT targets declared and typed from the table fields; an empty result is handled by the caller
- [ ] SAP's syntax check on the connected system passed - it is the proof, this template is doc
