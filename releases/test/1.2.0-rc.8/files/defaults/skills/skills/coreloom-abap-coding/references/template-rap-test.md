# Template: unit tests for the behaviour pool (reference of coreloom-abap-coding)

Status: 7.58; test class shape of SAP's 2023 reference scenario. abaplint 2.120.90 at v758: one parser error on CREATE OBJECT ... FOR TESTING (the only way to create a handler; abaplint does not know the addition), nothing else. NOT yet run as written: live proof pending. Below 7.58: `unit-tests.md`.
Tests the pool of `template-rap-pool.md`, in its test include, in the same plan.
Signatures: a validation call passes FAILED + REPORTED; a determination REPORTED only, never FAILED (live 7.58, 6 Dec 2026). Every kind: the table at the top of `template-rap-pool.md`.

Allowed in: `FOR TESTING`, `RISK LEVEL`, `DURATION`, `CREATE OBJECT ... FOR TESTING` of a handler, the CDS test environment and `cl_abap_unit_assert` - this test include only, never in the pool's productive classes. Never here: COMMIT / ROLLBACK ENTITIES, `new_message( )`. `DEFERRED FOR TESTING` goes in the pool's local types (`unit-tests.md` table in section 2).

## 1. Test include of the pool
<!-- file: zbp_r_xxrequest.clas.testclasses -->
```abap
CLASS ltd_auth DEFINITION FINAL FOR TESTING.
  PUBLIC SECTION.
    INTERFACES lif_auth.
    DATA mt_granted TYPE STANDARD TABLE OF activ_auth WITH EMPTY KEY.
ENDCLASS.

CLASS ltd_auth IMPLEMENTATION.
  METHOD lif_auth~is_granted.
    rv_granted = xsdbool( line_exists( mt_granted[ table_line = iv_actvt ] ) ).
  ENDMETHOD.
ENDCLASS.

"! @testing BDEF:ZR_XXREQUEST
CLASS ltc_request DEFINITION FINAL FOR TESTING DURATION SHORT RISK LEVEL HARMLESS.
  PRIVATE SECTION.
    TYPES tt_db       TYPE STANDARD TABLE OF zxx_req WITH EMPTY KEY.
    TYPES tt_msgno    TYPE STANDARD TABLE OF symsgno WITH EMPTY KEY.
    TYPES ty_keys     TYPE TABLE FOR VALIDATION zr_xxrequest\\request~validaterequestid.
    TYPES ty_failed   TYPE RESPONSE FOR FAILED LATE zr_xxrequest.
    TYPES ty_reported TYPE RESPONSE FOR REPORTED LATE zr_xxrequest.
    CONSTANTS c_uuid1  TYPE sysuuid_x16 VALUE '0000000000000000000000000000AA01'.
    CONSTANTS c_uuid2  TYPE sysuuid_x16 VALUE '0000000000000000000000000000AA02'.
    CONSTANTS c_id     TYPE zxx_req_id VALUE 'A1'.
    CONSTANTS c_root   TYPE string VALUE 'ZR_XXREQUEST'.
    CONSTANTS c_child  TYPE string VALUE 'ZR_XXREQUESTITEM'.
    CLASS-DATA go_cut TYPE REF TO lhc_request.
    CLASS-DATA go_env TYPE REF TO if_cds_test_environment.
    DATA mo_auth     TYPE REF TO ltd_auth.
    DATA ms_failed   TYPE ty_failed.
    DATA ms_reported TYPE ty_reported.
    CLASS-METHODS class_setup.
    CLASS-METHODS class_teardown.
    METHODS setup.
    METHODS teardown.
    METHODS message_numbers RETURNING VALUE(rt_msgno) TYPE tt_msgno.
    METHODS id_initial_fails_with_001   FOR TESTING.
    METHODS id_duplicate_fails_with_004 FOR TESTING.
    METHODS id_unique_passes            FOR TESTING.
    METHODS edit_only_follows_update    FOR TESTING.
ENDCLASS.

CLASS ltc_request IMPLEMENTATION.
  METHOD class_setup.
    CREATE OBJECT go_cut FOR TESTING.
    go_env = cl_cds_test_environment=>create_for_multiple_cds(
               VALUE #( ( i_for_entity = c_root ) ( i_for_entity = c_child ) ) ).
    go_env->enable_double_redirection( ).
  ENDMETHOD.

  METHOD class_teardown.
    go_env->destroy( ).
  ENDMETHOD.

  METHOD setup.
    go_env->clear_doubles( ).
    mo_auth = NEW #( ).
    lhc_request=>go_auth = mo_auth.
  ENDMETHOD.

  METHOD teardown.
    CLEAR lhc_request=>go_auth.
  ENDMETHOD.

  METHOD message_numbers.
    rt_msgno = VALUE #( FOR ls_row IN ms_reported-request WHERE ( %msg IS BOUND )
                        ( CAST if_t100_message( ls_row-%msg )->t100key-msgno ) ).
  ENDMETHOD.

  METHOD id_initial_fails_with_001.
    go_env->insert_test_data( VALUE tt_db( ( req_uuid = c_uuid1 ) ) ).

    go_cut->validaterequestid( EXPORTING keys     = VALUE ty_keys( ( RequestUuid = c_uuid1 ) )
                               CHANGING  failed   = ms_failed
                                         reported = ms_reported ).

    cl_abap_unit_assert=>assert_equals( exp = c_uuid1
                                        act = VALUE sysuuid_x16( ms_failed-request[ 1 ]-RequestUuid OPTIONAL ) ).
    cl_abap_unit_assert=>assert_equals( exp = VALUE tt_msgno( ( zcm_xx_request=>id_required-msgno ) )
                                        act = message_numbers( ) ).
    cl_abap_unit_assert=>assert_equals( exp = if_abap_behv=>mk-on
                                        act = ms_reported-request[ 2 ]-%element-RequestId ).
  ENDMETHOD.

  METHOD id_duplicate_fails_with_004.
    go_env->insert_test_data( VALUE tt_db( ( req_uuid = c_uuid1 req_id = c_id )
                                           ( req_uuid = c_uuid2 req_id = c_id ) ) ).

    go_cut->validaterequestid( EXPORTING keys     = VALUE ty_keys( ( RequestUuid = c_uuid2 ) )
                               CHANGING  failed   = ms_failed
                                         reported = ms_reported ).

    cl_abap_unit_assert=>assert_equals( exp = c_uuid2
                                        act = VALUE sysuuid_x16( ms_failed-request[ 1 ]-RequestUuid OPTIONAL ) ).
    cl_abap_unit_assert=>assert_equals( exp = VALUE tt_msgno( ( zcm_xx_request=>id_not_unique-msgno ) )
                                        act = message_numbers( ) ).
  ENDMETHOD.

  METHOD id_unique_passes.
    go_env->insert_test_data( VALUE tt_db( ( req_uuid = c_uuid1 req_id = c_id ) ) ).

    go_cut->validaterequestid( EXPORTING keys     = VALUE ty_keys( ( RequestUuid = c_uuid1 ) )
                               CHANGING  failed   = ms_failed
                                         reported = ms_reported ).

    cl_abap_unit_assert=>assert_initial( ms_failed-request ).
    cl_abap_unit_assert=>assert_initial( message_numbers( ) ).
    " the clear row of the state area must still be there
    cl_abap_unit_assert=>assert_equals( exp = lif_c=>area-id
                                        act = VALUE string( ms_reported-request[ 1 ]-%state_area OPTIONAL ) ).
  ENDMETHOD.

  METHOD edit_only_follows_update.
    DATA ls_request  TYPE STRUCTURE FOR GLOBAL AUTHORIZATION REQUEST zr_xxrequest\\request.
    DATA ls_result   TYPE STRUCTURE FOR GLOBAL AUTHORIZATION RESULT zr_xxrequest\\request.
    DATA ls_reported TYPE RESPONSE FOR REPORTED EARLY zr_xxrequest.
    mo_auth->mt_granted = VALUE #( ( lif_c=>actvt-update ) ).
    ls_request-%action-Edit = if_abap_behv=>mk-on.

    go_cut->get_global_authorizations( EXPORTING requested_authorizations = ls_request
                                       CHANGING  result                   = ls_result
                                                 reported                 = ls_reported ).

    cl_abap_unit_assert=>assert_equals( exp = if_abap_behv=>auth-allowed
                                        act = ls_result-%action-Edit ).
  ENDMETHOD.
ENDCLASS.
```

## 2. Why it is written this way
| Line | Reason |
|---|---|
| friend through `CLASS ltc_request DEFINITION DEFERRED FOR TESTING.` in the pool's local types and FRIENDS on the handler | VERIFIED on S/4HANA 2023 (7.58) 4 Dec 2026: a plain DEFERRED line fails activation with 'Here, "FRIENDS" is only allowed with local "DEFERRED FOR TESTING" classes'. A LOCAL handler class may name as FRIEND only a local test class declared DEFERRED FOR TESTING |
| CREATE OBJECT ... FOR TESTING | a handler cannot be created with NEW |
| CDS test environment with double redirection | READ ENTITIES and the SELECT on the active table both read the doubles |
| no ROLLBACK / COMMIT ENTITIES in the test include | Coreloom rule (live test); `clear_doubles( )` in setup resets the data |
| responses typed once as attributes, read by entity alias and key field names | live: "%TKY is not a component", "LS_FAILED unknown": %tky only on derived-type variables; no undeclared locals |
| asserts on the failed key, the message numbers, the element flag | content, not row counts: "one row" passes for the wrong row too |
| named types; constants for ids and entity names | no derived types in method signatures; no repeated literals |
| authority double injected in setup | no test depends on the tester's roles |

Derived types - ONE backslash rule (`rap-eml.md` section 4); a fix edits the one wrong name, never all backslashes:
- association of the root: `TABLE FOR CREATE zr_xxrequest\_Item` - root entity = BDEF name, then ONE backslash;
- entity or alias: `TABLE FOR UPDATE zr_xxrequest\\Item` - TWO between BDEF and entity / alias;
- action or validation: `TABLE FOR VALIDATION zr_xxrequest\\request~validaterequestid` - `\\alias~handler`.

## 3. Tests to add per handler
| Handler | Assert |
|---|---|
| validation | negative: FAILED holds the key, REPORTED the clear row plus the message (state area, element, number = the constant); positive: FAILED empty, only the clear row; a child's message carries the path |
| validatePlant | plus an SQL test environment for the plant view; initial, unknown, known plant |
| determination | `CHANGING reported` only (see top). REPORTED empty; buffer read back; a second run changes nothing |
| action, features | result has one row per key with the whole instance; one table-driven test status -> flags, incl. an unknown status |
| authorizations | global: whole result for a full request, Edit-only, one message when denied; instance: granted / other plant, draft-only follows create |
Tests work on ACTIVE instances; draft tables are not doubled. Consumers of the object: the business-object test double (`unit-tests.md`).

## 4. Closing checklist
- [ ] one test per branch of every handler, named for the expected outcome
- [ ] environment created once, doubles cleared in setup, marked rollback in teardown, environment destroyed
- [ ] authority double injected and removed; risk level harmless, duration short; no commit
- [ ] every assert compares content with a typed expected value


Rule (verified on 7.58, 4 Dec 2026): a local test class never calls `new_message( )` / `new_message_with_text( )` (handler/saver only); it builds expected messages with `NEW zcm_<carrier>( ... )` and checks `reported` / `failed`.
