# Template: SALV report with a local class (reference of coreloom-abap-coding)

Status: the pattern (selection guard, typed field list, full-screen SALV, layout save) is proven on S/4HANA 2023 (7.58) under ATC DEFAULT in the owner's reports.
This version (full screen): abaplint 2.120.134 at v758 - 0 parser errors, only style notes and text elements outside the file; NOT yet activated as written - confirm with Coreloom's clean-core check that it rates B and that each view below is released (C1) on your release and feature pack.
Clean core: level B at best on S/4HANA on-prem - classic UI (selection screen, SALV) is not released for ABAP Cloud (note 3578329; SALV classes are "classicAPI" in the Cloudification Repository). SAP data is read ONLY through released CDS views, no SAP table, no CALL TRANSACTION.
If the requirement says "no clean-core exception" or level A: say so before planning and offer the level-A form (released CDS views + RAP / Fiori elements list report, or an analytical query) - never a report that will carry an exception (`coreloom-clean-core-verdict`).
Classic APIs left, all level B, no released SAP GUI successor: CL_SALV_TABLE, CL_SALV_COLUMN_TABLE, CX_SALV_MSG, CX_SALV_NOT_FOUND (plus the SALV objects reached through getters); LVC_FNAME is not in the Cloudification Repository.
Layout: call only `set_key( )` and `set_default( abap_true )` - users can already save layouts by default; any other layout call lowers the clean-core level. The views, data elements and M_MATE_WRK are released.
Full-screen SALV (factory without a container) on purpose: a container (CL_GUI_CONTAINER, custom or docking) adds another classic API; use one only for an editable grid or several controls on one screen (`coreloom-classic-ui`).
History: the earlier text (SELECT on T001W / MARC / MARA, CALL TRANSACTION MM03) was rated level C in the live compile check of 5 Dec and could not be built without a clean-core exception; the next version's default-screen container rated B with CL_GUI_CONTAINER named first.
For 7.40 / 7.31 and classic ECC (no clean-core levels, direct table reads allowed): `template-report-740.md`.
Screen rules, GUI status and text-pool handling: `coreloom-classic-ui`.
Replace views, fields and authorization object with ones read from the system. Released views used here (2023 FPS01 doc, `coreloom-clean-core-verdict/references/contracts-repository-extensions.md` section 8): `I_Plant`, `I_Product`, `I_ProductPlantBasic` (verify released on your release).
Their field names differ from the tables' (Product, Plant, ProductType, BaseUnit); views with an access-control role apply it to this SELECT automatically.

Allowed in: `MESSAGE ... DISPLAY LIKE`, `AUTHORITY-CHECK` at selection / navigation and the SALV display belong to this report's events and local class; never copy them into a class behind RAP / OData or a background-only path (`classic-patterns.md` section 2 table).

## 1. Text elements to create with the report (the gate line "Text elements" checks them)
| Kind | Id | Text |
|---|---|---|
| text symbol | T01 | Selection |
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
             matnr TYPE matnr,
             werks TYPE werks_d,
             mtart TYPE mtart,
             meins TYPE meins,
           END OF ty_row,
           tt_row TYPE STANDARD TABLE OF ty_row WITH EMPTY KEY.
    METHODS run.
  PRIVATE SECTION.
    TYPES tt_werks_range TYPE RANGE OF werks_d.
    CONSTANTS c_actvt_display TYPE activ_auth VALUE '03'.
    CONSTANTS c_sign_include  TYPE ddsign VALUE 'I'.
    CONSTANTS c_option_equal  TYPE ddoption VALUE 'EQ'.
    CONSTANTS c_col_matnr     TYPE lvc_fname VALUE 'MATNR'.
    CONSTANTS c_col_mtart     TYPE lvc_fname VALUE 'MTART'.
    DATA mt_rows    TYPE tt_row.
    DATA mt_allowed TYPE tt_werks_range.
    DATA mo_salv    TYPE REF TO cl_salv_table.
    METHODS read_allowed_plants.
    METHODS select_data.
    METHODS display.
    METHODS set_columns.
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
  ENDMETHOD.

  METHOD read_allowed_plants.
    CLEAR mt_allowed.
    SELECT Plant AS werks FROM I_Plant
      WHERE Plant IN @s_werks
      ORDER BY Plant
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
    SELECT pp~Product     AS matnr,
           pp~Plant       AS werks,
           p~ProductType  AS mtart,
           p~BaseUnit     AS meins
      FROM I_ProductPlantBasic AS pp
      INNER JOIN I_Product AS p ON p~Product = pp~Product
      WHERE pp~Product IN @s_matnr
        AND pp~Plant   IN @mt_allowed
      ORDER BY pp~Product, pp~Plant
      INTO CORRESPONDING FIELDS OF TABLE @mt_rows
      UP TO @p_max ROWS.
  ENDMETHOD.

  METHOD display.
    TRY.
        cl_salv_table=>factory(
          IMPORTING r_salv_table = mo_salv
          CHANGING  t_table      = mt_rows ).
      CATCH cx_salv_msg INTO DATA(lx_msg).
        MESSAGE lx_msg TYPE 'S' DISPLAY LIKE 'E'.
        RETURN.
    ENDTRY.
    mo_salv->get_functions( )->set_all( abap_true ).
    DATA(lo_layout) = mo_salv->get_layout( ).
    lo_layout->set_key( VALUE #( report = sy-repid ) ).
    lo_layout->set_default( abap_true ).
    set_columns( ).
    mo_salv->display( ).
  ENDMETHOD.

  METHOD set_columns.
    DATA(lo_columns) = mo_salv->get_columns( ).
    lo_columns->set_optimize( abap_true ).
    TRY.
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
| released CDS views (`I_Plant`, `I_ProductPlantBasic`, `I_Product`) instead of T001W / MARC / MARA | clean-core level C ("SAP table not released") and the exception it needs (live compile check 5 Dec) |
| no CALL TRANSACTION to an SAP transaction | clean-core level C in the same check; navigation is a separate decision (section 4) |
| full-screen factory (no container) | CL_GUI_CONTAINER as one more classic API in the clean-core check; the extra WRITE that a container on the list screen needs |
| typed row structure with dictionary types | ALV columns without texts; unit and material shown unconverted (ALV applies the conversion exit to dictionary-typed columns - keep internal values) |
| cast into a variable before the column call | the key method exists only on the table-column class |
| short text blanked, medium / long set | an optimised column shows the 10-character short text |
| every text from a text symbol | "Strings without text elements are not translated" |
| report logic in a class | test seams do not exist in executable programs; logic that needs tests moves to a global class |

## 4. Variants
- Result as a popup: set the popup position on the SALV object before display.
- Own toolbar button (refresh, push): full screen needs a copy of the standard SALV GUI status and the added-function event (`coreloom-classic-ui/references/alv-screens.md` section 2); add_function alone works only in a container - each adds classic objects, so add only when asked.
- Status icon column: the icon constants come from type group ICON, which is neither released nor classified as a classic API - leave it out unless asked.
- Selected rows: the selections object returns indexes into the displayed table; refresh after changing rows.
- Integration report: preview from database reads only, push from a toolbar function for selected rows, answers mapped onto the rows, the log written once per push.
- Large result: a background job that writes a spool or log; never an ALV of millions of rows.
- Navigation to the SAP object (e.g. display product): not in this template. CALL TRANSACTION / SUBMIT of an SAP transaction rated level C in the live check of 5 Dec.
  Clean options: build the list as a Fiori elements app on the released views and use intent-based navigation, or ask for a recorded clean-core exception before adding a GUI jump. The classic double-click to a transaction is shown only in `template-report-740.md` (ECC).
- A field no released view carries: say "standard offers no released view for X" before any fallback; then a wrapper (classic API, level B) or a table read with a recorded exception (level C) - never silently.

## 5. Closing checklist
- [ ] every text symbol and selection text of section 1 is in the plan's text elements
- [ ] authorization object and fields read from the system; check before the read
- [ ] SAP data only from released CDS views; each view's release state (C1) read on the system ("verify released on your release"); no SAP table in any SELECT
- [ ] no CALL TRANSACTION / SUBMIT of SAP transactions; no GUI container unless an editable grid needs it; clean-core check shows level B (the best a report gets) before the plan is approved
- [ ] requirement asks for no clean-core exception / level A: stopped before planning and offered the RAP / Fiori elements or analytical-query form instead
- [ ] empty-selection guard matches what "everything" means for this report
- [ ] no logic that needs a test left in the report
