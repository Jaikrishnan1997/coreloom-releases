# Template: SALV report with a local class (reference of coreloom-abap-coding)

Status: the pattern (selection guard, typed field list, SALV in the default container with own toolbar function, layout save, authority-checked navigation) is proven on S/4HANA 2023 (7.58) under ATC DEFAULT in the owner's reports.
This text: abaplint 2.120.90 at v758 - 0 parser errors, 0 findings. NOT yet activated as written: live proof pending. For 7.40 and 7.31: `template-report-740.md`.
Screen rules, GUI status and text-pool handling: `coreloom-classic-ui`.
Replace table, fields, authorization object and transaction with ones read from the system; prefer a released view to a table where one covers the fields.

Allowed in: `MESSAGE ... DISPLAY LIKE`, `AUTHORITY-CHECK` at selection / navigation and SALV containers belong to this report's events and local class; never copy them into a class behind RAP / OData or a background-only path (`classic-patterns.md` section 2 table).

## 1. Text elements to create with the report (the gate line "Text elements" checks them)
| Kind | Id | Text |
|---|---|---|
| text symbol | T01 | Selection |
| text symbol | F01 | Refresh |
| text symbol | C01 | Material type |
| text symbol | E01 | Enter at least one selection criterion |
| text symbol | E02 | No data found |
| text symbol | E03 | No authorization for the selected plants |
| text symbol | E04 | Maximum rows must be at least 1 |
| selection text | S_MATNR, S_WERKS | dictionary reference |
| selection text | P_MAX | Maximum rows (30 characters at most) |

## 2. Source
<!-- file: zxx_material_list.prog -->
```abap
REPORT zxx_material_list.

DATA gv_matnr TYPE matnr.
DATA gv_werks TYPE werks_d.

SELECTION-SCREEN BEGIN OF BLOCK b01 WITH FRAME TITLE TEXT-t01.
  SELECT-OPTIONS s_matnr FOR gv_matnr.
  SELECT-OPTIONS s_werks FOR gv_werks.
  PARAMETERS p_max TYPE i DEFAULT 5000.
SELECTION-SCREEN END OF BLOCK b01.

CLASS lcl_report DEFINITION FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    TYPES: BEGIN OF ty_row,
             icon   TYPE icon_d,
             matnr  TYPE matnr,
             werks  TYPE werks_d,
             mtart  TYPE mtart,
             meins  TYPE meins,
           END OF ty_row,
           tt_row TYPE STANDARD TABLE OF ty_row WITH EMPTY KEY.
    METHODS run.
  PRIVATE SECTION.
    TYPES tt_werks_range TYPE RANGE OF werks_d.
    CONSTANTS c_fc_refresh     TYPE salv_de_function VALUE 'ZREFRESH'.
    CONSTANTS c_tcode_display  TYPE syst_tcode VALUE 'MM03'.
    CONSTANTS c_parid_material TYPE memoryid VALUE 'MAT'.
    CONSTANTS c_actvt_display  TYPE activ_auth VALUE '03'.
    CONSTANTS c_sign_include   TYPE ddsign VALUE 'I'.
    CONSTANTS c_option_equal   TYPE ddoption VALUE 'EQ'.
    CONSTANTS c_col_icon       TYPE lvc_fname VALUE 'ICON'.
    CONSTANTS c_col_matnr      TYPE lvc_fname VALUE 'MATNR'.
    CONSTANTS c_col_mtart      TYPE lvc_fname VALUE 'MTART'.
    DATA mt_rows    TYPE tt_row.
    DATA mt_allowed TYPE tt_werks_range.
    DATA mo_salv    TYPE REF TO cl_salv_table.
    METHODS read_allowed_plants.
    METHODS select_data.
    METHODS display.
    METHODS add_functions.
    METHODS set_columns.
    METHODS on_added_function FOR EVENT added_function OF cl_salv_events_table
      IMPORTING e_salv_function.
    METHODS on_double_click FOR EVENT double_click OF cl_salv_events_table
      IMPORTING row column.
ENDCLASS.

CLASS lcl_report IMPLEMENTATION.
  METHOD run.
    IF s_matnr[] IS INITIAL AND s_werks[] IS INITIAL.
      MESSAGE TEXT-e01 TYPE 'S' DISPLAY LIKE 'E'.
      RETURN.
    ENDIF.
    read_allowed_plants( ).
    IF mt_allowed IS INITIAL.
      MESSAGE TEXT-e03 TYPE 'S' DISPLAY LIKE 'E'.
      RETURN.
    ENDIF.
    select_data( ).
    IF mt_rows IS INITIAL.
      MESSAGE TEXT-e02 TYPE 'S' DISPLAY LIKE 'W'.
      RETURN.
    ENDIF.
    display( ).
    WRITE: / space.
  ENDMETHOD.

  METHOD read_allowed_plants.
    CLEAR mt_allowed.
    SELECT werks FROM t001w
      WHERE werks IN @s_werks
      ORDER BY werks
      INTO TABLE @DATA(lt_plants).
    IF sy-subrc <> 0.
      RETURN.
    ENDIF.
    LOOP AT lt_plants INTO DATA(ls_plant).
      AUTHORITY-CHECK OBJECT 'M_MATE_WRK'
        ID 'ACTVT' FIELD c_actvt_display
        ID 'WERKS' FIELD ls_plant-werks.
      IF sy-subrc = 0.
        INSERT VALUE #( sign   = c_sign_include
                        option = c_option_equal
                        low    = ls_plant-werks ) INTO TABLE mt_allowed.
      ENDIF.
    ENDLOOP.
  ENDMETHOD.

  METHOD select_data.
    CLEAR mt_rows.
    SELECT c~matnr, c~werks, a~mtart, a~meins
      FROM marc AS c
      INNER JOIN mara AS a ON a~matnr = c~matnr
      WHERE c~matnr IN @s_matnr
        AND c~werks IN @mt_allowed
      ORDER BY c~matnr, c~werks
      INTO CORRESPONDING FIELDS OF TABLE @mt_rows
      UP TO @p_max ROWS.
    IF sy-subrc <> 0.
      RETURN.
    ENDIF.
    LOOP AT mt_rows ASSIGNING FIELD-SYMBOL(<ls_row>).
      <ls_row>-icon = COND #( WHEN <ls_row>-mtart IS INITIAL THEN icon_led_yellow
                                ELSE icon_led_green ).
    ENDLOOP.
  ENDMETHOD.

  METHOD display.
    TRY.
        cl_salv_table=>factory(
          EXPORTING r_container  = cl_gui_container=>default_screen
          IMPORTING r_salv_table = mo_salv
          CHANGING  t_table      = mt_rows ).
      CATCH cx_salv_msg INTO DATA(lx_msg).
        MESSAGE lx_msg TYPE 'S' DISPLAY LIKE 'E'.
        RETURN.
    ENDTRY.
    add_functions( ).
    DATA(lo_layout) = mo_salv->get_layout( ).
    lo_layout->set_key( VALUE #( report = sy-repid ) ).
    lo_layout->set_save_restriction( if_salv_c_layout=>restrict_none ).
    lo_layout->set_default( abap_true ).
    mo_salv->get_selections( )->set_selection_mode( if_salv_c_selection_mode=>row_column ).
    set_columns( ).
    DATA(lo_events) = mo_salv->get_event( ).
    SET HANDLER on_added_function FOR lo_events.
    SET HANDLER on_double_click FOR lo_events.
    mo_salv->display( ).
  ENDMETHOD.

  METHOD add_functions.
    DATA(lo_functions) = mo_salv->get_functions( ).
    lo_functions->set_all( abap_true ).
    TRY.
        lo_functions->add_function(
          name     = c_fc_refresh
          icon     = CONV #( icon_refresh )
          text     = CONV #( TEXT-f01 )
          tooltip  = CONV #( TEXT-f01 )
          position = if_salv_c_function_position=>right_of_salv_functions ).
      CATCH cx_salv_existing cx_salv_wrong_call INTO DATA(lx_func).
        MESSAGE lx_func TYPE 'S' DISPLAY LIKE 'E'.
    ENDTRY.
  ENDMETHOD.

  METHOD set_columns.
    DATA(lo_columns) = mo_salv->get_columns( ).
    lo_columns->set_optimize( abap_true ).
    TRY.
        DATA(lo_icon) = CAST cl_salv_column_table( lo_columns->get_column( c_col_icon ) ).
        lo_icon->set_icon( if_salv_c_bool_sap=>true ).
        DATA(lo_matnr) = CAST cl_salv_column_table( lo_columns->get_column( c_col_matnr ) ).
        lo_matnr->set_key( abap_true ).
        DATA(lo_mtart) = lo_columns->get_column( c_col_mtart ).
        lo_mtart->set_short_text( VALUE #( ) ).
        lo_mtart->set_medium_text( CONV #( TEXT-c01 ) ).
        lo_mtart->set_long_text( CONV #( TEXT-c01 ) ).
      CATCH cx_salv_not_found INTO DATA(lx_col).
        MESSAGE lx_col TYPE 'S' DISPLAY LIKE 'E'.
    ENDTRY.
  ENDMETHOD.

  METHOD on_added_function.
    IF e_salv_function = c_fc_refresh.
      select_data( ).
      mo_salv->refresh( ).
    ENDIF.
  ENDMETHOD.

  METHOD on_double_click.
    READ TABLE mt_rows INDEX row ASSIGNING FIELD-SYMBOL(<ls_row>).
    IF sy-subrc <> 0 OR column <> c_col_matnr.
      RETURN.
    ENDIF.
    SET PARAMETER ID c_parid_material FIELD <ls_row>-matnr.
    TRY.
        CALL TRANSACTION c_tcode_display WITH AUTHORITY-CHECK AND SKIP FIRST SCREEN.
      CATCH cx_sy_authorization_error INTO DATA(lx_auth).
        MESSAGE lx_auth TYPE 'S' DISPLAY LIKE 'E'.
    ENDTRY.
  ENDMETHOD.
ENDCLASS.

AT SELECTION-SCREEN.
  IF p_max < 1.
    MESSAGE TEXT-e04 TYPE 'E'.
  ENDIF.

START-OF-SELECTION.
  NEW lcl_report( )->run( ).
```

## 3. What the template guards against
| Line | Finding or error it prevents |
|---|---|
| selection guard as the first statement of the run | "No WHERE condition" / a blank screen reading a master table - on every way to start the report (execute, background, variant) |
| row limit checked at AT SELECTION-SCREEN | UP TO with 0 reads everything, a negative value is a runtime error |
| machine values in typed constants; literals only as operands of AUTHORITY-CHECK and MESSAGE ... TYPE | "Strings without text elements are not translated" (`atc-slin-abaplint.md` section 1) |
| allowed-plant range built before the SELECT | data shown without authorization; empty range reading everything (the report stops when the range is empty) |
| field list + ORDER BY + UP TO | SELECT *, unordered first rows |
| typed row structure with dictionary types | ALV columns without texts; unit and material shown unconverted (ALV applies the conversion exit to dictionary-typed columns - keep internal values) |
| cast into a variable before the column call | icon and key methods exist only on the table-column class |
| short text blanked, medium / long set | an optimised column shows the 10-character short text |
| every text from a text symbol | "Strings without text elements are not translated" |
| CALL TRANSACTION with the authority addition and its exception caught | ATC security finding; a missing authorization raises the catchable authorization exception (SAP keyword documentation 7.40 and 7.54, read 2026-11-12) |
| WRITE of a blank after display | the list screen hosting the container is shown |
| report logic in a class | test seams do not exist in executable programs; logic that needs tests moves to a global class |

## 4. Variants
- Result as a popup: set the popup position on the SALV object before display.
- Selected rows: the selections object returns indexes into the displayed table; refresh after changing rows.
- Integration report: preview from database reads only, push from a toolbar function for selected rows, answers mapped onto the rows, the log written once per push.
- Large result: a background job that writes a spool or log; never an ALV of millions of rows.

## 5. Closing checklist
- [ ] every text symbol and selection text of section 1 is in the plan's text elements
- [ ] authorization object and fields read from the system; check before the read
- [ ] empty-selection guard matches what "everything" means for this report
- [ ] no logic that needs a test left in the report
