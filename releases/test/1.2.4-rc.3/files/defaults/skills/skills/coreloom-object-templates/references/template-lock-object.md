# Template: lock object (reference of coreloom-object-templates)

Kind: `lock_object`. Release: all on-premise; a form object (no DDL source) - the plan's definition step where `chg_capabilities` lists the kind, else an SE11 build sheet. The released factory call needs 7.58 / ABAP for Cloud Development.
minRelease: r740a | maxRelease: r816 | cloud: yes (lock object + factory) - the factory block (`cl_abap_lock_object_factory`) as written: r757.
Checked: the ABAP usage class with abaplint 2.120.135 at v758 - 0 findings (pack rule set, see SKILL.md); the definition has no offline check. NOT yet activated on a live system - live proof pending (real-SAP matrix).
A managed RAP business object locks by itself (`lock master` on the persistent table key): no lock object there. Build one for classic programs, unmanaged RAP lock handlers and background updates.

## 1. Objects and order
Name: at most 16. Derived from it: ENQUEUE_<name> at most 30. Base name therefore at most 16. (Coreloom's name table; a /NS/ prefix counts.)
1. The primary table (and secondary tables, joined by foreign keys) - active first.
2. The lock object `EZXX_REQ` (at most 16 characters, starts with E: EZ / EY, or /NS/E). Activating it generates `ENQUEUE_EZXX_REQ` and `DEQUEUE_EZXX_REQ`.
3. The code that locks, after the lock object.

## 2. Definition
| Field | Value | Rule |
|---|---|---|
| Name / description | `EZXX_REQ` / 'Lock a request' | E + Z / Y, at most 16 |
| Primary table | `ZXX_REQ` | |
| Lock mode | E (write lock, cumulative for the owner) | S = shared read lock; X = exclusive, not cumulative |
| Lock parameters | the key fields of the table (client included automatically: CLIENT is not a parameter you pass) | parameter name = field name |
| Allow RFC | only when a remote caller locks | |

## 3. Using it
<!-- file: zcl_xx_req_lock.clas -->
```abap
CLASS zcl_xx_req_lock DEFINITION PUBLIC FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    "! Classic call of the generated module; returns the user that holds the lock
    METHODS lock_classic
      IMPORTING iv_req_id       TYPE zxx_req_id
      RETURNING VALUE(rv_owner) TYPE syst_msgv.
    "! Released factory (tier 1); raises when the row is locked
    METHODS lock_released
      IMPORTING iv_req_id TYPE zxx_req_id
      RAISING   cx_abap_foreign_lock
                cx_abap_lock_failure.
    METHODS unlock
      IMPORTING iv_req_id TYPE zxx_req_id.
ENDCLASS.

CLASS zcl_xx_req_lock IMPLEMENTATION.
  METHOD lock_classic.
    CALL FUNCTION 'ENQUEUE_EZXX_REQ'
      EXPORTING
        mode_zxx_req   = 'E'
        req_id         = iv_req_id
        _scope         = '2'
        _wait          = abap_false
      EXCEPTIONS
        foreign_lock   = 1
        system_failure = 2
        OTHERS         = 3.
    IF sy-subrc <> 0.
      rv_owner = sy-msgv1.
    ENDIF.
  ENDMETHOD.

  METHOD lock_released.
    cl_abap_lock_object_factory=>get_instance( iv_name = 'EZXX_REQ' )->enqueue(
      it_parameter = VALUE #( ( name = 'REQ_ID' value = REF #( iv_req_id ) ) ) ).
  ENDMETHOD.

  METHOD unlock.
    CALL FUNCTION 'DEQUEUE_EZXX_REQ'
      EXPORTING
        mode_zxx_req = 'E'
        req_id       = iv_req_id.
  ENDMETHOD.
ENDCLASS.
```
- `mode_<table>` sets the mode per table; `x_<field>` = abap_true locks the initial value literally instead of generically.
- `_scope`: 1 = released at the end of the dialog program, 2 = passed to the update task and released after it (default), 3 = both.
- `_wait = abap_true` retries for a while instead of failing at once on a foreign lock.

## 4. Pitfalls
- Lock BEFORE reading the data you will change, and keep the lock until the change is committed; read again after locking.
- Every ENQUEUE has a matching DEQUEUE (or ends with the update task under scope 2); a dump or early RETURN must not leave the lock (SM12 shows it).
- An initial key value in a parameter locks generically (all rows): pass every key field, or set `x_<field>`.
- After EXCEPTIONS, sy-subrc is evaluated: `foreign_lock` = someone else holds it (user in sy-msgv1) - tell the user, never overwrite.
- Unmanaged RAP: the lock handler uses `cl_abap_lock_object_factory` and maps `cx_abap_foreign_lock` to `failed` / `reported`; managed RAP needs none of this.

## 5. Closing checklist
- [ ] name at most 16, starts with EZ / EY; primary table and key-field parameters set
- [ ] lock mode chosen with a reason; scope stated in the call
- [ ] sy-subrc evaluated; the foreign lock owner shown; DEQUEUE on every path
- [ ] not built for a managed RAP object
