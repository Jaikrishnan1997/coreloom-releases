# ALV, selection screens, dynpro and lists in classic UI (reference of coreloom-classic-ui)

Status: restated from SAP's ABAP Development wiki review (29 Nov 2026), own wording; rows marked "check" are unproven live. Base SALV report (full screen) and layout save: `coreloom-abap-coding/references/template-report.md` (7.40/7.31: `coreloom-abap-coding/references/template-report-740.md`). Old-advice and scenario rows: `coreloom-abap-coding/references/classic-patterns.md`.

## 1. Pick the output technology
| Need | Use | Not |
|---|---|---|
| read-only table | CL_SALV_TABLE | REUSE_ALV_* (not released for customers, flagged by clean-core checks; read only in legacy code) |
| header / item two-level list | CL_SALV_HIERSEQ_TABLE | REUSE_ALV_HIERSEQ_LIST_DISPLAY |
| read-only hierarchy | CL_SALV_TREE | RS_TREE_CONSTRUCT / RS_TREE_LIST_DISPLAY |
| cell editing, own toolbar buttons, cell styles, drop-downs | CL_GUI_ALV_GRID in a container | editing a SALV (it has no supported cell edit) |
| tree with checkboxes / item events | CL_GUI_ALV_TREE on a dynpro | node keys parsed by offset |
| several grids on one screen | one parent container, CL_GUI_SPLITTER_CONTAINER, one grid per cell | containers created per PBO |
| new UI on S/4HANA | Fiori elements on a CDS view / RAP BO, after the clean-core verdict | Web Dynpro, POWL, HTML viewer pages, GRAPH_* charts |
| any of the above in a background job | no GUI control at all: check sy-batch, write spool / file / log | creating a container in batch |
Sample programs to read before writing grid events: BCALV_GRID_* (print events, double click, exceptions, toolbar, context menu) and BCALV_EDIT_* (edit switch, validation protocol, add rows, checkbox, drop-down, own F4).

## 2. SALV beyond the template
- Row / cell colour: add a column typed LVC_T_SCOL to the output structure, fill it per row, register it with the columns object (set_color_column). Whole-column colour: set_color on the column.
- Hide zeros in a column: set_zero with false. Client or GUID columns: set_technical.
- Clickable cell: cast to CL_SALV_COLUMN_TABLE, set_cell_type to hotspot (or checkbox_hotspot) and handle LINK_CLICK of CL_SALV_EVENTS_TABLE; DOUBLE_CLICK fires on any cell.
- Totals: get_aggregations( )->add_aggregation on amount / quantity columns only; subtotals by get_sorts( )->add_sort with the subtotal flag on the break column. Unit and currency columns must be in the structure with dictionary reference, or totals mix units.
- Header area: set_top_of_list with a CL_SALV_FORM_LAYOUT_GRID (labels and texts from text symbols); replaces HTML top-of-page of the old modules.
- Own buttons in full-screen mode: copy the standard status of function group SALV_METADATA_STATUS into the program (status name: check), set it with set_screen_status, handle ADDED_FUNCTION. add_function works only in container mode (the container is one more classic API); in full screen it raises (check).
- Popup list: set_screen_popup with coordinates, a copied popup status for the buttons, close_screen in the handler.
- Selected rows: get_selections( )->get_selected_rows returns indexes into the displayed table; set the selection mode first (multiple / row_column).
- Every getter that names a column can raise CX_SALV_NOT_FOUND, factory raises CX_SALV_MSG: catch and report, never an empty CATCH.
- Variant on the selection screen: a layout parameter with F4 and default from CL_SALV_LAYOUT_SERVICE (check method names on the system).

## 3. Grid control (CL_GUI_ALV_GRID)
| Topic | Rule |
|---|---|
| catalog | LVC_FIELDCATALOG_MERGE with the dictionary structure name, then change single LVC_S_FCAT rows; REF_TABLE / REF_FIELD give texts and F4 to program fields; OUTPUTLEN and COLTEXT only without a dictionary reference |
| hidden columns | NO_OUT = user may show it from the layout; TECH = never offered |
| amounts | CFIELDNAME / QFIELDNAME point at the currency / unit column; DO_SUM only there |
| layout (LVC_S_LAYO) | CWIDTH_OPT, ZEBRA, SEL_MODE, GRID_TITLE; row colour INFO_FNAME, cell colour CTAB_FNAME, cell style / button / read-only STYLEFNAME, traffic light EXCP_FNAME |
| subtotals | DO_SUM on the value field plus SUBTOT on the break field in LVC_T_SORT (SPOS, FIELDNAME, UP / DOWN) |
| hide standard buttons | table UI_FUNCTIONS of CL_GUI_ALV_GRID=>MC_FC_* constants into IT_TOOLBAR_EXCLUDING; for change-only grids exclude the MC_FC_LOC_* row functions (insert, append, copy, delete, move) |
| own button | handler for TOOLBAR appends to E_OBJECT->MT_TOOLBAR (function, icon, text, quickinfo); USER_COMMAND gets the code; SET HANDLER before set_table_for_first_display |
| hyperlink | table LVC_T_HYPE (handle + URL), an integer handle column named in the catalog, passed as IT_HYPERLINK |
| editing | EDIT in the catalog (or a style per cell), register_edit_event with MC_EVT_MODIFIED (fires on leaving the cell) or MC_EVT_ENTER, set_ready_for_input to switch |
| DATA_CHANGED | loop ER_DATA_CHANGED->MT_GOOD_CELLS, read with get_cell_value, set dependent cells with modify_cell, reject with add_protocol_entry; never change the bound table behind the grid inside the handler |
| before save / any PAI read | check_changed_data on every grid, so pending input reaches the table |
| refresh | refresh_table_display with IS_STABLE row and column set, so the user keeps the scroll position |
Handlers live in a local class, one method per event, each calling one method of the program's logic class. PAI of a screen with controls calls CL_GUI_CFW=>DISPATCH for events registered as application events.

## 4. Trees and containers
- CL_SALV_TREE: factory with an empty table of the row type, then get_nodes( )->add_node with related node and relationship (last child), data row and text; keep a map business key -> node key; expand after building.
- CL_GUI_ALV_TREE: set_table_for_first_display with an empty global output table, add_node per level in parent-first order, register events (double click, checkbox), frontend_update at the end; read checked items after dispatch.
- Splitter: get_container( row, column ) returns the cell container; set_row_height / set_column_width resize (0 hides a cell).
- Free controls and containers when the screen is left; never create them when sy-batch is set.

## 5. Selection screens
| Task | Rule |
|---|---|
| defaults for SELECT-OPTIONS | fill and append the range in INITIALIZATION; AT SELECTION-SCREEN OUTPUT runs before every display and overwrites user input |
| show / hide / disable fields | MODIF ID (3 characters) on the fields; LOOP AT SCREEN in AT SELECTION-SCREEN OUTPUT, set active / input / invisible, MODIFY SCREEN |
| react at once to a radio button, checkbox or listbox | give it USER-COMMAND; without it OUTPUT is not run until Enter |
| listbox | PARAMETERS ... AS LISTBOX VISIBLE LENGTH n, values through VRM_SET_VALUES in INITIALIZATION or OUTPUT, not in value request |
| field check | AT SELECTION-SCREEN ON field (or ON BLOCK), only when the field is filled; existence check on the check table, message from the message class |
| own required check | instead of OBLIGATORY (blocks every button): set screen-required = '2' in OUTPUT for the look, raise the error in AT SELECTION-SCREEN only when sscrfields-ucomm is ONLI (check) |
| own F4 | AT SELECTION-SCREEN ON VALUE-REQUEST FOR field, values via F4IF_INT_TABLE_VALUE_REQUEST; it can fill several screen fields with a field mapping |
| read / set other fields during F4 | the screen values are not in the variables yet: DYNP_VALUES_READ, then DYNP_VALUES_UPDATE (DYNPREAD table) for fields not returned by the F4 module |
| toolbar buttons | SELECTION-SCREEN FUNCTION KEY 1..5, texts in SSCRFIELDS-FUNCTXT_0n in INITIALIZATION, codes FC01..FC05 in AT SELECTION-SCREEN; needs TABLES sscrfields (the one TABLES still required) |
| hide Execute | RS_SET_SELSCREEN_STATUS in OUTPUT with ONLI in the exclude table |
| tabs | each page a selection screen AS SUBSCREEN, then TABBED BLOCK with TAB buttons (DEFAULT SCREEN n); titles from text symbols |
| ranges on a dialog screen | selection screen AS SUBSCREEN in TOP, CALL SUBSCREEN area INCLUDING program screen in PBO and CALL SUBSCREEN area in PAI |
| layout | BLOCK WITH FRAME TITLE, BEGIN OF LINE, COMMENT (n) FOR FIELD, POSITION, PUSHBUTTON ... USER-COMMAND, SKIP, ULINE; never rearrange screen 1000 in SE51 (it is regenerated) |
Parameter and select-option names have at most 8 characters; each one needs a selection text (`coreloom-classic-ui` section 2).

## 6. Dynpro and list details
- GUI status per state: SET PF-STATUS ... EXCLUDING a table of function codes (completed document = no save, no edit); field input off via LOOP AT SCREEN in PBO.
- Table control: CONTROLS ... TYPE TABLEVIEW USING SCREEN; set its LINES to the row count in PBO before the loop, LOOP WITH CONTROL in PBO and PAI, CURRENT_LINE to address the row. For new screens a grid control is the better choice.
- F4 inside a table-control row: in POV get the row with DYNP_GET_STEPL, read that row's other field with DYNP_VALUES_READ, return the pick through the F4 module.
- Tab strip: CONTROLS ... TYPE TABSTRIP, one subscreen area, ACTIVETAB set from the tab's function code in PAI; one CALL SCREEN, never one screen per tab in sequence.
- Lock for an edit screen: enqueue when the object is opened for change, dequeue on save, back and exit; compare saved and current data and ask with POPUP_TO_CONFIRM (answers 1 / 2 / A) before leaving. POPUP_TO_CONFIRM replaces the older POPUP_TO_CONFIRM_* variants; popups only in dialog, never in jobs or RAP.
- Classic WRITE lists (AT LINE-SELECTION, HIDE, GET CURSOR, SET LEFT SCROLL-BOUNDARY) still compile but are not for new code: SALV events for drill-down, key columns fixed instead of a scroll boundary.
- Icons: use the ICON_* constants of type pool ICON in an ICON_D column, not text codes.

## 7. Background and export
- A job cannot show ALV: the same report writes a spool list, file or application log; keep the column choice of a saved layout by reading the layout's field catalog (LVC_VARIANT_SELECT without dialog marks hidden columns NO_OUT; check).
- Long texts in an editor control: CL_GUI_TEXTEDIT; convert stream and ITF before SAVE_TEXT; texts need the caller's COMMIT WORK.
- Spool to PDF and frontend download only in dialog; print documents belong to `coreloom-forms`, Excel to an xlsx library (`coreloom-abap-coding/references/classic-patterns.md`).

## 8. Closing checklist
- [ ] technology picked from section 1; no REUSE_ALV_*, list WRITE or Web Dynpro in new code
- [ ] totals only on columns whose unit / currency reference is set
- [ ] editable grid: edit event registered, DATA_CHANGED validates, check_changed_data before every save
- [ ] selection screen: defaults in INITIALIZATION, USER-COMMAND on fields that change the screen, F4 writes other fields only through the DYNP modules
- [ ] no container or popup when sy-batch is set
