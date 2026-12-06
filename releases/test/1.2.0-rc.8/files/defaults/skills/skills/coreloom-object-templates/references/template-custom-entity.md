# Template: custom entity + query provider class (reference of coreloom-object-templates)

Kind: `cds_view` (custom entity) + `class` (query provider). Release: 7.58 (S/4HANA 2023); custom entities from 7.54 / 7.53 (`coreloom-abap-coding/references/cds-syntax-annotations.md`).
minRelease: r753 | maxRelease: r816 | cloud: yes - custom entities 7.54.
Checked: entity, class and exception class with abaplint 2.120.135 at v758 - 0 findings (pack rule set, see SKILL.md; the RAP query interfaces as stubs of their documented signatures). NOT yet activated on a live system - live proof pending (real-SAP matrix).
Use it only for read-only data that no view can model (an API, a BAPI, a computation). Data in tables: a view entity (push-down, access control).

## 1. Objects and order
Name (CDS view entity / DDL source): at most 30. Inside it: element or data source alias 30, association / composition name 30, parameter 30. (Coreloom's name table; a /NS/ prefix counts.)
Name (class): at most 30. Inside it: local class 30, method 30. (Coreloom's name table; a /NS/ prefix counts.)
1. Data elements of the elements; the source the class reads (released view, API, BAPI wrapper).
2. Exception class `ZCX_XX_REQSTATUS_QUERY` inheriting from `CX_RAP_QUERY_PROVIDER` (abstract: raise your own subclass).
3. The query class `ZCL_XX_REQSTATUS_QUERY` - create a stub with the interface first, then the entity, then the full implementation (they refer to each other: activate together).
4. The custom entity `ZCE_XxReqStatus` (at most 30; DDL source name = entity name).
5. Service definition exposing it, binding, publish (`coreloom-abap-coding/references/rap-services-errors.md`); UI annotations in a metadata extension.

## 2. Skeleton
<!-- file: zce_xxreqstatus.ddls -->
```cds
@EndUserText.label: 'Request status from an external source'
@ObjectModel.query.implementedBy: 'ABAP:ZCL_XX_REQSTATUS_QUERY'
define custom entity ZCE_XxReqStatus
{
      @EndUserText.label: 'Request'
  key RequestId     : zxx_req_id;
      @EndUserText.label: 'Plant'
      Plant         : werks_d;
      @EndUserText.label: 'Status'
      Status        : zxx_req_status;
      @Semantics.amount.currencyCode: 'Currency'
      Amount        : zxx_req_amount;
      Currency      : waers;
}
```
<!-- file: zcx_xx_reqstatus_query.clas -->
```abap
CLASS zcx_xx_reqstatus_query DEFINITION PUBLIC INHERITING FROM cx_rap_query_provider FINAL CREATE PUBLIC.
ENDCLASS.

CLASS zcx_xx_reqstatus_query IMPLEMENTATION.
ENDCLASS.
```
<!-- file: zcl_xx_reqstatus_query.clas -->
```abap
CLASS zcl_xx_reqstatus_query DEFINITION PUBLIC FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    INTERFACES if_rap_query_provider.
  PRIVATE SECTION.
    TYPES ty_rows TYPE STANDARD TABLE OF zce_xxreqstatus WITH EMPTY KEY.
    TYPES ty_plant_range TYPE RANGE OF werks_d.
    METHODS read_source
      IMPORTING it_plant       TYPE ty_plant_range
      RETURNING VALUE(rt_rows) TYPE ty_rows.
ENDCLASS.

CLASS zcl_xx_reqstatus_query IMPLEMENTATION.
  METHOD if_rap_query_provider~select.
    DATA lt_plant TYPE ty_plant_range.
    DATA lt_all   TYPE ty_rows.
    DATA lt_page  TYPE ty_rows.
    DATA lv_last  TYPE int8.
    DATA lt_filter TYPE if_rap_query_filter=>tt_name_range_pairs.

    TRY.
        lt_filter = io_request->get_filter( )->get_as_ranges( ).
      CATCH cx_rap_query_filter_no_range INTO DATA(lx_range).
        RAISE EXCEPTION NEW zcx_xx_reqstatus_query( previous = lx_range ).
    ENDTRY.
    LOOP AT lt_filter ASSIGNING FIELD-SYMBOL(<ls_filter>) WHERE name = 'PLANT'.
      lt_plant = CORRESPONDING #( <ls_filter>-range ).
    ENDLOOP.

    " always consume paging and sort, even when the source cannot use them
    DATA(lv_offset) = io_request->get_paging( )->get_offset( ).
    DATA(lv_size)   = io_request->get_paging( )->get_page_size( ).
    DATA(lt_sort)   = io_request->get_sort_elements( ).

    " a mandatory filter that arrives empty: empty result, never a full read
    IF lt_plant IS NOT INITIAL.
      lt_all = read_source( lt_plant ).
    ENDIF.
    IF lt_sort IS INITIAL.
      SORT lt_all BY requestid.
    ENDIF.

    IF io_request->is_total_numb_of_rec_requested( ).
      io_response->set_total_number_of_records( lines( lt_all ) ).
    ENDIF.
    IF io_request->is_data_requested( ).
      IF lv_size = if_rap_query_paging=>page_size_unlimited.
        lv_last = lines( lt_all ).
      ELSE.
        lv_last = lv_offset + lv_size.
      ENDIF.
      LOOP AT lt_all ASSIGNING FIELD-SYMBOL(<ls_row>) FROM lv_offset + 1 TO lv_last.
        INSERT <ls_row> INTO TABLE lt_page.
      ENDLOOP.
      io_response->set_data( lt_page ).
    ENDIF.
  ENDMETHOD.

  METHOD read_source.
    " replace: API call, BAPI or computation; authority check here (no access control applies)
    SELECT req_id AS requestid, werks AS plant, status, netwr AS amount, waerk AS currency
      FROM zxx_req
      WHERE werks IN @it_plant
      ORDER BY req_id
      INTO CORRESPONDING FIELDS OF TABLE @rt_rows.
    IF sy-subrc <> 0.
      CLEAR rt_rows.
    ENDIF.
  ENDMETHOD.
ENDCLASS.
```
Service definition line: `expose ZCE_XxReqStatus as RequestStatus;`

## 3. Pitfalls
- `set_data` exactly once when data is requested and `set_total_number_of_records` exactly once when the count is requested - calling one that was not requested, or not calling one that was, is a runtime error.
- Always read the paging and sort elements, even when the source cannot use them: an unconsumed request ends in a runtime error; apply offset / page size (`page_size_unlimited` = all) and give a stable default order.
- Filters arrive as ranges with upper-case element names and string values; an OR across elements raises `cx_rap_query_filter_no_range` (not a provider exception): catch it, raise your own subclass.
- Nothing else leaves `select`: helpers declare no exceptions; the provider exception class is abstract.
- No access control on a custom entity (`@AccessControl` is not allowed): check authorization in the class or read a protected view.
- A custom entity cannot be read by ABAP SQL and has no draft; a mandatory filter that arrives empty returns an empty result, never a full read.
- Element list: a semicolon after every element; amounts / quantities name their reference element.

## 4. Closing checklist
- [ ] a view entity cannot model the data (reason on the card)
- [ ] `implementedBy` names the class in upper case with the `ABAP:` prefix
- [ ] paging, sort, filter, count and data handled as above; own exception subclass
- [ ] authorization in the class; empty mandatory filter = empty result
- [ ] exposed in a service; no line over 255 characters
