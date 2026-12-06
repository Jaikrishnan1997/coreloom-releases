# Template: interactive report - hotspot drill-down and AT LINE-SELECTION (reference of coreloom-object-templates)

Kind: `program` (executable report). Release: 7.58 (S/4HANA 2023); below 7.40 replace inline declarations, NEW and string templates (`coreloom-abap-coding/references/template-report-740.md`).
minRelease: r740b | maxRelease: r816 | cloud: no (classic UI) - new ABAP SQL with `@` and commas 7.40 SP05.
Checked: both programs with their text pools with abaplint 2.120.135 at v758 - 0 findings (pack rule set, see SKILL.md). NOT yet activated on a live system - live proof pending (real-SAP matrix).
The full SALV report shape (selection screen, layout, variants, ATC rules): `coreloom-abap-coding/references/template-report.md`; screens and text pools: `coreloom-classic-ui`. Clean core: a classic report is level B (SALV); a Fiori list (view entity + Fiori elements) is the released alternative - say why the report is needed.

## 1. Objects and order
Name: at most 40. Inside it: selection-screen parameter / select-option 8, text symbol 3, message number 3. (Coreloom's name table; a /NS/ prefix counts.)
1. Message class (messages 001 "No data for the selection", 002 "Request &1 status &2") and the dictionary objects read - active first.
2. The program `ZXX_REQUEST_DRILL` (at most 40). Its text pool in the same plan: title, selection text P_WERKS (`template-text-elements.md`).
3. A transaction if users start it from a menu (`template-transaction.md`).

## 2. SALV with a hotspot (the default)
<!-- file: zxx_request_drill.prog -->
```abap
REPORT zxx_request_drill.

PARAMETERS p_werks TYPE werks_d OBLIGATORY.

CLASS lcl_app DEFINITION FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    METHODS run IMPORTING iv_werks TYPE werks_d.
  PRIVATE SECTION.
    TYPES: BEGIN OF ty_row,
             req_id TYPE zxx_req-req_id,
             werks  TYPE zxx_req-werks,
             status TYPE zxx_req-status,
           END OF ty_row,
           ty_rows TYPE STANDARD TABLE OF ty_row WITH EMPTY KEY.
    CONSTANTS c_drill_column TYPE lvc_fname VALUE 'REQ_ID'.
    DATA mt_rows TYPE ty_rows.
    METHODS on_link_click FOR EVENT link_click OF cl_salv_events_table
      IMPORTING row column.
    METHODS show_detail IMPORTING is_row TYPE ty_row.
ENDCLASS.

CLASS lcl_app IMPLEMENTATION.
  METHOD run.
    DATA lo_alv TYPE REF TO cl_salv_table.
    SELECT req_id, werks, status
      FROM zxx_req
      WHERE werks = @iv_werks
      ORDER BY req_id
      INTO TABLE @mt_rows.
    IF sy-subrc <> 0.
      MESSAGE s001(zxx_req) DISPLAY LIKE 'W'.
      RETURN.
    ENDIF.
    TRY.
        cl_salv_table=>factory( IMPORTING r_salv_table = lo_alv
                                CHANGING  t_table      = mt_rows ).
        CAST cl_salv_column_table( lo_alv->get_columns( )->get_column( c_drill_column )
          )->set_cell_type( if_salv_c_cell_type=>hotspot ).
        SET HANDLER on_link_click FOR lo_alv->get_event( ).
        lo_alv->get_functions( )->set_default( abap_true ).
        lo_alv->display( ).
      CATCH cx_salv_msg cx_salv_not_found INTO DATA(lx_salv).
        MESSAGE lx_salv TYPE 'S' DISPLAY LIKE 'E'.
    ENDTRY.
  ENDMETHOD.

  METHOD on_link_click.
    IF column <> c_drill_column.
      RETURN.
    ENDIF.
    READ TABLE mt_rows INTO DATA(ls_row) INDEX row.
    IF sy-subrc = 0.
      show_detail( ls_row ).
    ENDIF.
  ENDMETHOD.

  METHOD show_detail.
    MESSAGE i002(zxx_req) WITH is_row-req_id is_row-status.
  ENDMETHOD.
ENDCLASS.

START-OF-SELECTION.
  NEW lcl_app( )->run( p_werks ).
```
Drill-down targets in `show_detail`: a second SALV in a popup (`set_screen_popup`), a detail screen, or `CALL TRANSACTION ... WITH AUTHORITY-CHECK AND SKIP FIRST SCREEN` after SET PARAMETER ID. Double click on any cell instead of a hotspot: event `double_click` of `cl_salv_events_table`, same parameters.

## 3. Classic list with AT LINE-SELECTION (only to maintain an existing WRITE list - new lists are SALV: WRITE lists are not accessible or exportable)
<!-- file: zxx_request_list.prog -->
```abap
REPORT zxx_request_list.

PARAMETERS p_werks TYPE werks_d OBLIGATORY.

CLASS lcl_list DEFINITION FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    METHODS write_list IMPORTING iv_werks TYPE werks_d.
    METHODS detail IMPORTING iv_req_id TYPE zxx_req-req_id.
ENDCLASS.

DATA gv_req_id TYPE zxx_req-req_id.
DATA go_list TYPE REF TO lcl_list.

CLASS lcl_list IMPLEMENTATION.
  METHOD write_list.
    TYPES: BEGIN OF ty_row,
             req_id TYPE zxx_req-req_id,
             status TYPE zxx_req-status,
           END OF ty_row.
    DATA lt_rows TYPE STANDARD TABLE OF ty_row WITH EMPTY KEY.
    DATA ls_row  TYPE ty_row.
    SELECT req_id, status
      FROM zxx_req
      WHERE werks = @iv_werks
      ORDER BY req_id
      INTO TABLE @lt_rows.
    IF sy-subrc <> 0.
      MESSAGE s001(zxx_req).
      RETURN.
    ENDIF.
    LOOP AT lt_rows INTO ls_row.
      gv_req_id = ls_row-req_id.
      WRITE: / gv_req_id HOTSPOT ON, ls_row-status.
      HIDE gv_req_id.
    ENDLOOP.
    CLEAR gv_req_id.
  ENDMETHOD.

  METHOD detail.
    WRITE: / TEXT-001, iv_req_id.
  ENDMETHOD.
ENDCLASS.

START-OF-SELECTION.
  go_list = NEW #( ).
  go_list->write_list( p_werks ).

AT LINE-SELECTION.
  IF gv_req_id IS NOT INITIAL.
    go_list->detail( gv_req_id ).
  ENDIF.
  CLEAR gv_req_id.
```

## 4. Pitfalls
- SELECT that fills a list: ORDER BY (ATC P3 without it); field list, never SELECT *; sy-subrc checked.
- Hotspot handler: check the column, then READ ... INDEX row with sy-subrc; the table the ALV shows must stay a class attribute (the ALV keeps a reference to it).
- AT LINE-SELECTION: HIDE stores the field per line; clear it after the list and after each detail, or a click on a heading repeats the last row.
- Event blocks hold one call each; logic in methods (no new FORM).
- A detail list or popup stacks list levels (sy-lsind); at most 20 levels.
- Text pool complete (R, S per selection field, I per TEXT-nnn); messages from the message class.

## 5. Closing checklist
- [ ] SALV with hotspot unless a WRITE list is required; handler checks column and index
- [ ] SELECT with field list, WHERE on key fields, ORDER BY, sy-subrc
- [ ] text pool and message class in the same plan; drill-down target checks its own authorization
- [ ] no line over 255 characters
