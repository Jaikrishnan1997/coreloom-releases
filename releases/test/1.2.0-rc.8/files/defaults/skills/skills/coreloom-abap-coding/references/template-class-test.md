# Template: global class with interface, exception class and unit test (reference of coreloom-abap-coding)

Status: the shape (interface + private creation + injected dependency + dynamic T100 exception + friend test class with a framework double) is proven on S/4HANA 2023 (7.58) under ATC DEFAULT in the owner's code. This text: abaplint 2.120.90 at v758 - 0 parser errors, 0 findings. NOT yet activated as written: live proof pending.
Below 7.57 replace FINAL( ) by DATA( ); below 7.52 RAISE EXCEPTION NEW by the TYPE form; below 7.40 SP09 use a local double class instead of the framework (`syntax-by-release.md`).
Replace every name. Every block is one object (the comment above it is its name and kind). The message class ZXX_DUE (001 "Due date &1 is in the past", 002 "Due date is missing") is created by the developer in SE91 before approval - no plan kind.

Allowed in: `FOR TESTING`, `RISK LEVEL` / `DURATION`, `cl_abap_testdouble` and `cl_abap_unit_assert` only in the test include (section 5); the interface, exception class and productive class never reference them. LOCAL FRIENDS of this GLOBAL class uses a plain DEFERRED (`unit-tests.md`).

## 1. Dependency with a side effect behind an interface
<!-- file: zif_xx_clock.intf -->
```abap
INTERFACE zif_xx_clock PUBLIC.
  "! @parameter rv_date | Business date of the user
  METHODS today RETURNING VALUE(rv_date) TYPE d.
ENDINTERFACE.
```
<!-- file: zcl_xx_clock.clas -->
```abap
CLASS zcl_xx_clock DEFINITION PUBLIC FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    INTERFACES zif_xx_clock.
ENDCLASS.
CLASS zcl_xx_clock IMPLEMENTATION.
  METHOD zif_xx_clock~today.
    rv_date = sy-datlo.
  ENDMETHOD.
ENDCLASS.
```

## 2. The public contract
<!-- file: zif_xx_due_check.intf -->
```abap
INTERFACE zif_xx_due_check PUBLIC.
  TYPES ty_state TYPE c LENGTH 10.
  CONSTANTS:
    BEGIN OF c_state,
      on_time TYPE ty_state VALUE 'ONTIME',
      soon    TYPE ty_state VALUE 'SOON',
    END OF c_state.
  "! @parameter iv_due_date | Due date
  "! @parameter rv_state | State, see c_state
  "! @raising zcx_xx_due_check | Due date missing or in the past
  METHODS get_state
    IMPORTING iv_due_date     TYPE d
    RETURNING VALUE(rv_state) TYPE ty_state
    RAISING   zcx_xx_due_check.
ENDINTERFACE.
```

## 3. Exception class (one per component, texts in the message class)
<!-- file: zcx_xx_due_check.clas -->
```abap
CLASS zcx_xx_due_check DEFINITION PUBLIC FINAL
  INHERITING FROM cx_static_check CREATE PUBLIC.
  PUBLIC SECTION.
    INTERFACES if_t100_dyn_msg.
    CONSTANTS:
      BEGIN OF due_in_past,
        msgid TYPE symsgid VALUE 'ZXX_DUE',
        msgno TYPE symsgno VALUE '001',
        attr1 TYPE scx_attrname VALUE 'DUE_DATE',
        attr2 TYPE scx_attrname VALUE '',
        attr3 TYPE scx_attrname VALUE '',
        attr4 TYPE scx_attrname VALUE '',
      END OF due_in_past,
      BEGIN OF due_missing,
        msgid TYPE symsgid VALUE 'ZXX_DUE',
        msgno TYPE symsgno VALUE '002',
        attr1 TYPE scx_attrname VALUE '',
        attr2 TYPE scx_attrname VALUE '',
        attr3 TYPE scx_attrname VALUE '',
        attr4 TYPE scx_attrname VALUE '',
      END OF due_missing.
    DATA due_date TYPE d READ-ONLY.
    METHODS constructor
      IMPORTING textid   LIKE if_t100_message=>t100key OPTIONAL
                previous LIKE previous OPTIONAL
                due_date TYPE d OPTIONAL.
ENDCLASS.
CLASS zcx_xx_due_check IMPLEMENTATION.
  METHOD constructor ##ADT_SUPPRESS_GENERATION.
    super->constructor( previous = previous ).
    me->due_date = due_date.
    CLEAR me->textid.
    if_t100_message~t100key = COND #( WHEN textid IS INITIAL
                                      THEN if_t100_message=>default_textid
                                      ELSE textid ).
  ENDMETHOD.
ENDCLASS.
```

## 4. The class: private creation, factory wires production objects
<!-- file: zcl_xx_due_check.clas -->
```abap
CLASS zcl_xx_due_check DEFINITION PUBLIC FINAL CREATE PRIVATE.
  PUBLIC SECTION.
    INTERFACES zif_xx_due_check.
    CLASS-METHODS create
      RETURNING VALUE(ro_instance) TYPE REF TO zif_xx_due_check.
    METHODS constructor
      IMPORTING io_clock TYPE REF TO zif_xx_clock.
  PRIVATE SECTION.
    CONSTANTS c_soon_days TYPE i VALUE 7.
    DATA mo_clock TYPE REF TO zif_xx_clock.
    METHODS validate
      IMPORTING iv_due_date TYPE d
                iv_today    TYPE d
      RAISING   zcx_xx_due_check.
ENDCLASS.
CLASS zcl_xx_due_check IMPLEMENTATION.
  METHOD create.
    ro_instance = NEW zcl_xx_due_check( io_clock = NEW zcl_xx_clock( ) ).
  ENDMETHOD.
  METHOD constructor.
    mo_clock = io_clock.
  ENDMETHOD.
  METHOD zif_xx_due_check~get_state.
    FINAL(lv_today) = mo_clock->today( ).
    validate( iv_due_date = iv_due_date
              iv_today    = lv_today ).
    FINAL(lv_days_left) = iv_due_date - lv_today.
    rv_state = COND #( WHEN lv_days_left <= c_soon_days
                       THEN zif_xx_due_check=>c_state-soon
                       ELSE zif_xx_due_check=>c_state-on_time ).
  ENDMETHOD.
  METHOD validate.
    IF iv_due_date IS INITIAL.
      RAISE EXCEPTION NEW zcx_xx_due_check( textid = zcx_xx_due_check=>due_missing ).
    ENDIF.
    IF iv_due_date < iv_today.
      RAISE EXCEPTION NEW zcx_xx_due_check( textid   = zcx_xx_due_check=>due_in_past
                                            due_date = iv_due_date ).
    ENDIF.
  ENDMETHOD.
ENDCLASS.
```

## 5. Test include of the class
<!-- file: zcl_xx_due_check.clas.testclasses -->
```abap
CLASS ltc_get_state DEFINITION DEFERRED.
CLASS zcl_xx_due_check DEFINITION LOCAL FRIENDS ltc_get_state.

CLASS ltc_get_state DEFINITION FINAL FOR TESTING
  RISK LEVEL HARMLESS DURATION SHORT.
  PRIVATE SECTION.
    CONSTANTS c_today TYPE d VALUE '20240301'.
    CONSTANTS c_clock TYPE seoclsname VALUE 'ZIF_XX_CLOCK'.
    DATA mo_cut   TYPE REF TO zif_xx_due_check.
    DATA mo_clock TYPE REF TO zif_xx_clock.
    METHODS setup.
    METHODS due_in_7_days_is_soon   FOR TESTING RAISING cx_static_check.
    METHODS due_in_8_days_is_ontime FOR TESTING RAISING cx_static_check.
    METHODS raises_for_past_date    FOR TESTING.
    METHODS raises_for_missing_date FOR TESTING.
ENDCLASS.

CLASS ltc_get_state IMPLEMENTATION.
  METHOD setup.
    mo_clock = CAST #( cl_abap_testdouble=>create( c_clock ) ).
    " the call after configure_call only records which call the answer is for
    cl_abap_testdouble=>configure_call( mo_clock )->returning( c_today ).
    mo_clock->today( ).
    mo_cut = NEW zcl_xx_due_check( io_clock = mo_clock ).
  ENDMETHOD.

  METHOD due_in_7_days_is_soon.
    FINAL(lv_due) = CONV d( c_today + 7 ).
    FINAL(lv_state) = mo_cut->get_state( lv_due ).
    cl_abap_unit_assert=>assert_equals( act = lv_state
                                        exp = zif_xx_due_check=>c_state-soon ).
  ENDMETHOD.

  METHOD due_in_8_days_is_ontime.
    FINAL(lv_due) = CONV d( c_today + 8 ).
    FINAL(lv_state) = mo_cut->get_state( lv_due ).
    cl_abap_unit_assert=>assert_equals( act = lv_state
                                        exp = zif_xx_due_check=>c_state-on_time ).
  ENDMETHOD.

  METHOD raises_for_past_date.
    FINAL(lv_yesterday) = CONV d( c_today - 1 ).
    TRY.
        mo_cut->get_state( lv_yesterday ).
        cl_abap_unit_assert=>fail( msg = 'ZCX_XX_DUE_CHECK expected' ) ##NO_TEXT.
      CATCH zcx_xx_due_check INTO DATA(lx_error).
        cl_abap_unit_assert=>assert_equals( act = lx_error->if_t100_message~t100key-msgid
                                            exp = zcx_xx_due_check=>due_in_past-msgid ).
        cl_abap_unit_assert=>assert_equals( act = lx_error->if_t100_message~t100key-msgno
                                            exp = zcx_xx_due_check=>due_in_past-msgno ).
        cl_abap_unit_assert=>assert_equals( act = lx_error->due_date
                                            exp = lv_yesterday ).
    ENDTRY.
  ENDMETHOD.

  METHOD raises_for_missing_date.
    TRY.
        mo_cut->get_state( VALUE #( ) ).
        cl_abap_unit_assert=>fail( msg = 'ZCX_XX_DUE_CHECK expected' ) ##NO_TEXT.
      CATCH zcx_xx_due_check INTO DATA(lx_error).
        cl_abap_unit_assert=>assert_equals( act = lx_error->if_t100_message~t100key-msgno
                                            exp = zcx_xx_due_check=>due_missing-msgno ).
    ENDTRY.
  ENDMETHOD.
ENDCLASS.
```

## 6. Why each line is there (do not drop one when adapting)
| Element | Reason |
|---|---|
| interface for every public method | callers and tests hold the interface; the framework double works only on global interfaces |
| CREATE PRIVATE + FINAL + factory | creation controlled; the constructor is declared in the public section (SAP requires it there) but only the class and its friends may call it |
| DEFERRED before LOCAL FRIENDS | the friend is declared before the class that defines it later in the include |
| LOCAL FRIENDS for the test class | the class is CREATE PRIVATE: only a friend may write NEW zcl_xx_due_check( ... ) with a double. Friendship is used for that alone, never to write private attributes |
| asserts compare message id and number field by field | actual and expected then have the same type (the key structure and the constant are different types) |
| the double's interface name in a typed constant | machine text is a constant, not a literal in a statement |
| risk level harmless, duration short | a missing risk level counts as critical and the test may be skipped |
| boundary values on both sides (7 and 8 days) | the limit is the bug |
| negative test asserts WHICH message and the attribute | "some exception" passes for any error |
| no-text pragma on the fail message | machine text in a test is still seen by the extended check |
| the clock, not the system date | a test must not depend on the day it runs |
| RAP derived types (`TABLE FOR ...`) | backslash rule: `template-rap-test.md` section 2; never in a signature |

## 7. Closing checklist
- [ ] all names replaced; message class exists with the numbers the constants name
- [ ] syntax level adjusted to the release (status line)
- [ ] every dependency with a side effect injected; factory wires the real ones
- [ ] tests: normal, boundary both sides, each error with its message
