# Template: behaviour pool of the request object (reference of coreloom-abap-coding)

Status: 7.58 syntax, handler shapes of SAP's 2023 reference scenario. abaplint 2.120.90 at v758: 0 parser errors (it cannot see EML names or the match with the BDEF: `selfcheck-bdef-dcl.md`). NOT yet activated as written as a whole: live proof pending; the ATC priority 2 finding of 5 Dec (sorted read in `validaterequestid`) is fixed below - re-run ATC to confirm.
Implements every handler of `template-rap-bdef.md`; message constants: `template-rap-messages.md`; tests, DEFERRED line: `template-rap-test.md`. AUTHORITY-CHECK keeps literals (`atc-slin-abaplint.md` section 1).
Messages: always `%msg = NEW zcm_<carrier>( textid = ... severity = ... )`. `new_message( )` / `new_message_with_text( )` exist ONLY in the pool's local handler / saver classes; in a test, helper or global class activation fails (live 7.58, 4 Dec 2026).

Handler signatures: declare only the explicit part; the implicit responses come by kind (a test passes them with CHANGING, typed `RESPONSE FOR ... EARLY` / `LATE` per phase). An extra one fails: 'The formal parameter "FAILED" does not exist'.
| Handler (METHODS ... FOR) | Explicit | Implicit responses | Phase |
|---|---|---|---|
| VALIDATE ON SAVE | keys | failed, reported (proven 7.58) | LATE |
| DETERMINE ON MODIFY / ON SAVE | keys | reported only - never failed (proven 7.58) | EARLY / LATE |
| MODIFY ... FOR ACTION | keys; RESULT result when the BDEF declares a result | mapped, failed, reported | EARLY |
| INSTANCE AUTHORIZATION / INSTANCE FEATURES | keys, REQUEST, RESULT | failed, reported | EARLY |
| GLOBAL AUTHORIZATION (proven 7.58) / GLOBAL FEATURES | REQUEST, RESULT | reported only | EARLY |
| PRECHECK, LOCK | entities or keys (lock: `%key`) | failed, reported | EARLY |
Tests per kind: `template-rap-test.md` section 3.

Sorted / hashed tables: never `DELETE` / `LOOP` / `READ` with a WHERE or key on a non-key column (ATC priority 2 'possible sequential read on a sorted table', R009); filter in the source table or the SQL (`validateplant`).

Allowed in: `IN LOCAL MODE` only in the own BO's pool; `%tky` in every handler, `%key` in lock; `AUTHORITY-CHECK` only in `lcl_auth` behind `lif_auth`, called from the authorization methods and the precheck; no COMMIT / ROLLBACK, MESSAGE or database write in a handler. Full table: `rap-eml.md` section 4.

## 1. Global class
<!-- file: zbp_r_xxrequest.clas -->
```abap
CLASS zbp_r_xxrequest DEFINITION PUBLIC ABSTRACT FINAL FOR BEHAVIOR OF zr_xxrequest.
ENDCLASS.

CLASS zbp_r_xxrequest IMPLEMENTATION.
ENDCLASS.
```

## 2. Local types (include "implementations")
<!-- file: zbp_r_xxrequest.clas.locals_imp -->
```abap
CLASS ltc_request DEFINITION DEFERRED FOR TESTING.

INTERFACE lif_c.
  CONSTANTS:
    BEGIN OF status,
      created  TYPE zxx_req_status VALUE 'N',
      released TYPE zxx_req_status VALUE 'R',
    END OF status,
    BEGIN OF area,
      id       TYPE string VALUE 'VALIDATE_ID',
      plant    TYPE string VALUE 'VALIDATE_PLANT',
      quantity TYPE string VALUE 'VALIDATE_QUANTITY',
    END OF area,
    BEGIN OF actvt,
      create TYPE activ_auth VALUE '01',
      update TYPE activ_auth VALUE '02',
      delete TYPE activ_auth VALUE '06',
    END OF actvt.
ENDINTERFACE.

INTERFACE lif_auth.
  METHODS is_granted
    IMPORTING iv_actvt          TYPE activ_auth
              iv_plant          TYPE werks_d OPTIONAL
    RETURNING VALUE(rv_granted) TYPE abap_bool.
ENDINTERFACE.

CLASS lcl_auth DEFINITION FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    INTERFACES lif_auth.
ENDCLASS.

CLASS lcl_auth IMPLEMENTATION.
  METHOD lif_auth~is_granted.
    IF iv_plant IS INITIAL.
      AUTHORITY-CHECK OBJECT 'ZXX_REQ' ID 'WERKS' DUMMY ID 'ACTVT' FIELD iv_actvt.
      rv_granted = xsdbool( sy-subrc = 0 ).
    ELSE.
      AUTHORITY-CHECK OBJECT 'ZXX_REQ' ID 'WERKS' FIELD iv_plant ID 'ACTVT' FIELD iv_actvt.
      rv_granted = xsdbool( sy-subrc = 0 ).
    ENDIF.
  ENDMETHOD.
ENDCLASS.

CLASS lhc_request DEFINITION INHERITING FROM cl_abap_behavior_handler FRIENDS ltc_request.
  PRIVATE SECTION.
    TYPES: BEGIN OF ty_id,
             req_uuid TYPE zxx_req-req_uuid,
             req_id   TYPE zxx_req-req_id,
           END OF ty_id,
           tt_id TYPE SORTED TABLE OF ty_id WITH UNIQUE KEY req_uuid,
           BEGIN OF ty_plant,
             req_uuid TYPE zxx_req-req_uuid,
             werks    TYPE zxx_req-werks,
           END OF ty_plant,
           tt_plant TYPE SORTED TABLE OF ty_plant WITH UNIQUE KEY req_uuid,
           BEGIN OF ty_werks,
             werks TYPE werks_d,
           END OF ty_werks,
           tt_werks TYPE SORTED TABLE OF ty_werks WITH UNIQUE KEY werks.
    CLASS-DATA go_auth TYPE REF TO lif_auth.
    CLASS-METHODS auth RETURNING VALUE(ro_auth) TYPE REF TO lif_auth.
    CLASS-METHODS auth_flag
      IMPORTING iv_actvt       TYPE activ_auth
                iv_plant       TYPE werks_d OPTIONAL
      RETURNING VALUE(rv_flag) LIKE if_abap_behv=>auth-allowed.
    METHODS get_global_authorizations FOR GLOBAL AUTHORIZATION
      IMPORTING REQUEST requested_authorizations FOR Request RESULT result.
    METHODS get_instance_authorizations FOR INSTANCE AUTHORIZATION
      IMPORTING keys REQUEST requested_authorizations FOR Request RESULT result.
    METHODS get_instance_features FOR INSTANCE FEATURES
      IMPORTING keys REQUEST requested_features FOR Request RESULT result.
    METHODS release FOR MODIFY
      IMPORTING keys FOR ACTION Request~release RESULT result.
    METHODS setinitialstatus FOR DETERMINE ON MODIFY
      IMPORTING keys FOR Request~setInitialStatus.
    METHODS validaterequestid FOR VALIDATE ON SAVE
      IMPORTING keys FOR Request~validateRequestId.
    METHODS validateplant FOR VALIDATE ON SAVE
      IMPORTING keys FOR Request~validatePlant.
ENDCLASS.

CLASS lhc_request IMPLEMENTATION.
  METHOD auth.
    IF go_auth IS NOT BOUND.
      go_auth = NEW lcl_auth( ).
    ENDIF.
    ro_auth = go_auth.
  ENDMETHOD.

  METHOD auth_flag.
    rv_flag = COND #( WHEN auth( )->is_granted( iv_actvt = iv_actvt iv_plant = iv_plant ) = abap_true
                      THEN if_abap_behv=>auth-allowed ELSE if_abap_behv=>auth-unauthorized ).
  ENDMETHOD.

  METHOD get_global_authorizations.
    IF requested_authorizations-%create = if_abap_behv=>mk-on.
      result-%create = auth_flag( lif_c=>actvt-create ).
    ENDIF.
    IF requested_authorizations-%update = if_abap_behv=>mk-on
       OR requested_authorizations-%action-Edit = if_abap_behv=>mk-on.
      result-%update      = auth_flag( lif_c=>actvt-update ).
      result-%action-Edit = result-%update.
    ENDIF.
    IF requested_authorizations-%delete = if_abap_behv=>mk-on.
      result-%delete = auth_flag( lif_c=>actvt-delete ).
    ENDIF.
    IF result-%create = if_abap_behv=>auth-unauthorized
       OR result-%update = if_abap_behv=>auth-unauthorized
       OR result-%delete = if_abap_behv=>auth-unauthorized.
      APPEND VALUE #( %msg    = NEW zcm_xx_request( textid = zcm_xx_request=>not_authorized )
                      %global = if_abap_behv=>mk-on ) TO reported-request.
    ENDIF.
  ENDMETHOD.

  METHOD get_instance_authorizations.
    DATA lt_ids    TYPE tt_id.
    DATA lt_active TYPE tt_plant.
    DATA lv_update LIKE if_abap_behv=>auth-allowed.
    DATA lv_delete LIKE if_abap_behv=>auth-allowed.

    " no active row (draft never saved): create decides
    lt_ids = CORRESPONDING #( keys DISCARDING DUPLICATES MAPPING req_uuid = RequestUuid EXCEPT * ).
    IF lt_ids IS NOT INITIAL.
      SELECT z~req_uuid, z~werks
        FROM @lt_ids AS i
        INNER JOIN zxx_req AS z ON z~req_uuid = i~req_uuid
        INTO TABLE @lt_active.
    ENDIF.
    LOOP AT keys INTO DATA(ls_key).
      READ TABLE lt_active INTO DATA(ls_active) WITH TABLE KEY req_uuid = ls_key-RequestUuid.
      IF sy-subrc = 0.
        lv_update = auth_flag( iv_actvt = lif_c=>actvt-update iv_plant = ls_active-werks ).
        lv_delete = auth_flag( iv_actvt = lif_c=>actvt-delete iv_plant = ls_active-werks ).
      ELSE.
        lv_update = auth_flag( lif_c=>actvt-create ).
        lv_delete = lv_update.
      ENDIF.
      APPEND VALUE #( %tky = ls_key-%tky %update = lv_update %action-Edit = lv_update
                      %delete = lv_delete ) TO result.
    ENDLOOP.
  ENDMETHOD.

  METHOD get_instance_features.
    READ ENTITIES OF zr_xxrequest IN LOCAL MODE
      ENTITY Request FIELDS ( RequestStatus ) WITH CORRESPONDING #( keys )
      RESULT DATA(lt_request)
      FAILED failed.
    LOOP AT lt_request INTO DATA(ls_request).
      DATA(lv_flag) = COND #( WHEN ls_request-RequestStatus = lif_c=>status-released
                              THEN if_abap_behv=>fc-o-disabled ELSE if_abap_behv=>fc-o-enabled ).
      APPEND VALUE #( %tky = ls_request-%tky %delete = lv_flag %action-release = lv_flag
                      %assoc-_Item = lv_flag ) TO result.
    ENDLOOP.
  ENDMETHOD.

  METHOD release.
    MODIFY ENTITIES OF zr_xxrequest IN LOCAL MODE
      ENTITY Request UPDATE FIELDS ( RequestStatus )
      WITH VALUE #( FOR ls_key IN keys ( %tky = ls_key-%tky RequestStatus = lif_c=>status-released ) ).
    READ ENTITIES OF zr_xxrequest IN LOCAL MODE
      ENTITY Request ALL FIELDS WITH CORRESPONDING #( keys )
      RESULT DATA(lt_request).
    result = VALUE #( FOR ls_request IN lt_request ( %tky = ls_request-%tky %param = ls_request ) ).
  ENDMETHOD.

  METHOD setinitialstatus.
    READ ENTITIES OF zr_xxrequest IN LOCAL MODE
      ENTITY Request FIELDS ( RequestStatus ) WITH CORRESPONDING #( keys )
      RESULT DATA(lt_request).
    DELETE lt_request WHERE RequestStatus IS NOT INITIAL.
    IF lt_request IS INITIAL.
      RETURN.
    ENDIF.
    MODIFY ENTITIES OF zr_xxrequest IN LOCAL MODE
      ENTITY Request UPDATE FIELDS ( RequestStatus )
      WITH VALUE #( FOR ls_request IN lt_request ( %tky = ls_request-%tky RequestStatus = lif_c=>status-created ) ).
  ENDMETHOD.

  METHOD validaterequestid.
    DATA lt_ids   TYPE tt_id.
    DATA lt_clash TYPE tt_id.
    DATA lo_msg   TYPE REF TO zcm_xx_request.

    READ ENTITIES OF zr_xxrequest IN LOCAL MODE
      ENTITY Request FIELDS ( RequestId ) WITH CORRESPONDING #( keys )
      RESULT DATA(lt_request).
    lt_ids = CORRESPONDING #( lt_request DISCARDING DUPLICATES MAPPING req_uuid = RequestUuid req_id = RequestId EXCEPT * ).
    IF lt_ids IS NOT INITIAL.
      " ids another saved request already uses; empty ids are reported below, never compared
      SELECT DISTINCT i~req_uuid, i~req_id
        FROM @lt_ids AS i
        INNER JOIN zxx_req AS z ON z~req_id = i~req_id AND z~req_uuid <> i~req_uuid
        WHERE i~req_id IS NOT INITIAL
        INTO TABLE @lt_clash.
    ENDIF.
    LOOP AT lt_request INTO DATA(ls_request).
      APPEND VALUE #( %tky = ls_request-%tky %state_area = lif_c=>area-id ) TO reported-request.
      CLEAR lo_msg.
      IF ls_request-RequestId IS INITIAL.
        lo_msg = NEW #( textid = zcm_xx_request=>id_required ).
      ELSEIF line_exists( lt_clash[ req_uuid = ls_request-RequestUuid ] ).
        lo_msg = NEW #( textid = zcm_xx_request=>id_not_unique request_id = ls_request-RequestId ).
      ENDIF.
      IF lo_msg IS BOUND.
        APPEND VALUE #( %tky = ls_request-%tky ) TO failed-request.
        APPEND VALUE #( %tky = ls_request-%tky %state_area = lif_c=>area-id %msg = lo_msg
                        %element-RequestId = if_abap_behv=>mk-on ) TO reported-request.
      ENDIF.
    ENDLOOP.
  ENDMETHOD.

  METHOD validateplant.
    DATA lt_plants TYPE tt_werks.
    DATA lt_known  TYPE tt_werks.
    DATA lo_msg    TYPE REF TO zcm_xx_request.

    READ ENTITIES OF zr_xxrequest IN LOCAL MODE
      ENTITY Request FIELDS ( Plant ) WITH CORRESPONDING #( keys )
      RESULT DATA(lt_request).
    lt_plants = CORRESPONDING #( lt_request DISCARDING DUPLICATES MAPPING werks = Plant EXCEPT * ).
    IF lt_plants IS NOT INITIAL.
      SELECT p~Plant AS werks
        FROM @lt_plants AS i
        INNER JOIN I_Plant AS p ON p~Plant = i~werks
        WHERE i~werks IS NOT INITIAL
        INTO TABLE @lt_known.
    ENDIF.
    LOOP AT lt_request INTO DATA(ls_request).
      APPEND VALUE #( %tky = ls_request-%tky %state_area = lif_c=>area-plant ) TO reported-request.
      CLEAR lo_msg.
      IF ls_request-Plant IS INITIAL.
        lo_msg = NEW #( textid = zcm_xx_request=>plant_required ).
      ELSEIF NOT line_exists( lt_known[ werks = ls_request-Plant ] ).
        lo_msg = NEW #( textid = zcm_xx_request=>plant_unknown plant = ls_request-Plant ).
      ENDIF.
      IF lo_msg IS BOUND.
        APPEND VALUE #( %tky = ls_request-%tky ) TO failed-request.
        APPEND VALUE #( %tky = ls_request-%tky %state_area = lif_c=>area-plant %msg = lo_msg
                        %element-Plant = if_abap_behv=>mk-on ) TO reported-request.
      ENDIF.
    ENDLOOP.
  ENDMETHOD.
ENDCLASS.

CLASS lhc_item DEFINITION INHERITING FROM cl_abap_behavior_handler.
  PRIVATE SECTION.
    METHODS calcamount FOR DETERMINE ON MODIFY
      IMPORTING keys FOR Item~calcAmount.
    METHODS validatequantity FOR VALIDATE ON SAVE
      IMPORTING keys FOR Item~validateQuantity.
ENDCLASS.

CLASS lhc_item IMPLEMENTATION.
  METHOD calcamount.
    DATA lt_update TYPE TABLE FOR UPDATE zr_xxrequest\\Item.
    DATA lv_amount TYPE zxx_req_i-netwr.

    READ ENTITIES OF zr_xxrequest IN LOCAL MODE
      ENTITY Item FIELDS ( RequestedQuantity NetPrice NetAmount ) WITH CORRESPONDING #( keys )
      RESULT DATA(lt_item).
    LOOP AT lt_item INTO DATA(ls_item).
      TRY.
          lv_amount = ls_item-RequestedQuantity * ls_item-NetPrice.
        CATCH cx_sy_arithmetic_overflow.
          CLEAR lv_amount.
          APPEND VALUE #( %tky = ls_item-%tky
                          %msg = NEW zcm_xx_request( textid   = zcm_xx_request=>amount_overflow
                                                     severity = if_abap_behv_message=>severity-warning ) ) TO reported-item.
      ENDTRY.
      " only rows whose amount is stale: a determination must not trigger itself
      IF lv_amount <> ls_item-NetAmount.
        APPEND VALUE #( %tky = ls_item-%tky NetAmount = lv_amount ) TO lt_update.
      ENDIF.
    ENDLOOP.
    IF lt_update IS NOT INITIAL.
      MODIFY ENTITIES OF zr_xxrequest IN LOCAL MODE
        ENTITY Item UPDATE FIELDS ( NetAmount ) WITH lt_update.
    ENDIF.
  ENDMETHOD.

  METHOD validatequantity.
    READ ENTITIES OF zr_xxrequest IN LOCAL MODE
      ENTITY Item FIELDS ( RequestUuid RequestedQuantity QuantityUnit ) WITH CORRESPONDING #( keys )
      RESULT DATA(lt_item).
    LOOP AT lt_item INTO DATA(ls_item).
      APPEND VALUE #( %tky = ls_item-%tky %state_area = lif_c=>area-quantity ) TO reported-item.
      IF ls_item-RequestedQuantity > 0.
        CONTINUE.
      ENDIF.
      APPEND VALUE #( %tky = ls_item-%tky ) TO failed-item.
      APPEND VALUE #( %tky        = ls_item-%tky
                      %state_area = lif_c=>area-quantity
                      %msg        = NEW zcm_xx_request( textid   = zcm_xx_request=>quantity_not_positive
                                                        quantity = ls_item-RequestedQuantity
                                                        unit     = ls_item-QuantityUnit )
                      %element-RequestedQuantity = if_abap_behv=>mk-on
                      %path = VALUE #( request-%is_draft   = ls_item-%is_draft
                                       request-RequestUuid = ls_item-RequestUuid ) ) TO reported-item.
    ENDLOOP.
  ENDMETHOD.
ENDCLASS.
```

## 3. Closing checklist

Derived types: the one backslash rule, `template-rap-test.md` section 2.

- [ ] `template-rap-bdef.md` section 2 holds: every declared handler is here and nothing else
- [ ] each handler has exactly the implicit responses of the table at the top
- [ ] all EML IN LOCAL MODE with %tky; no EML or SELECT per instance
- [ ] every constant of zcm_xx_request used here exists there; authorization object and its fields read from the system
- [ ] the tests of `template-rap-test.md` are in the same plan
