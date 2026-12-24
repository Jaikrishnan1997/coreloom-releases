# Template: message class and message carrier of the request object (reference of coreloom-abap-coding)

Status: 7.58 (valid from 7.55); the class shape is SAP's generated dynamic T100 exception class plus the RAP message interface. abaplint 2.120.90 at v758: 0 findings. NOT yet activated as written: live proof pending.
Belongs to `template-rap-pool.md`: every constant the pool or its test uses is defined here (the contract test of the pack checks it).

Order (seen live 5 Dec on 7.58): the carrier class of section 2 names message class ZXX_REQ in its constants; when the message class did not exist yet, ATC reported "message class does not exist".
The message class therefore exists BEFORE the carrier class is created: it is created (SE91, or the ADT message class object) and saved with all its numbers in an EARLIER plan or an earlier layer of the same plan than the carrier class - never in the same activation group, never after it.

## 1. Message class ZXX_REQ (created first - SE91 or ADT message class object, in an earlier plan or layer than the carrier class; a text holds 73 characters)
| No | Text | Constant | Attributes |
|---|---|---|---|
| 001 | Enter a request id | id_required | - |
| 002 | You are not authorized for this operation | not_authorized | - |
| 003 | Quantity &1 &2 must be greater than zero | quantity_not_positive | MV_QUANTITY, MV_UNIT |
| 004 | Request id &1 is already used | id_not_unique | MV_REQUEST_ID |
| 005 | Enter a plant | plant_required | - |
| 006 | Plant &1 does not exist or is not allowed | plant_unknown | MV_PLANT |
| 007 | The amount of this item is too large | amount_overflow | - |

## 2. Message carrier class (never raised; one constant per message)
<!-- file: zcm_xx_request.clas -->
```abap
CLASS zcm_xx_request DEFINITION PUBLIC INHERITING FROM cx_static_check FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    INTERFACES if_t100_dyn_msg.
    INTERFACES if_t100_message.
    INTERFACES if_abap_behv_message.
    CONSTANTS:
      BEGIN OF id_required,
        msgid TYPE symsgid VALUE 'ZXX_REQ',
        msgno TYPE symsgno VALUE '001',
        attr1 TYPE scx_attrname VALUE '',
        attr2 TYPE scx_attrname VALUE '',
        attr3 TYPE scx_attrname VALUE '',
        attr4 TYPE scx_attrname VALUE '',
      END OF id_required,
      BEGIN OF not_authorized,
        msgid TYPE symsgid VALUE 'ZXX_REQ',
        msgno TYPE symsgno VALUE '002',
        attr1 TYPE scx_attrname VALUE '',
        attr2 TYPE scx_attrname VALUE '',
        attr3 TYPE scx_attrname VALUE '',
        attr4 TYPE scx_attrname VALUE '',
      END OF not_authorized,
      BEGIN OF quantity_not_positive,
        msgid TYPE symsgid VALUE 'ZXX_REQ',
        msgno TYPE symsgno VALUE '003',
        attr1 TYPE scx_attrname VALUE 'MV_QUANTITY',
        attr2 TYPE scx_attrname VALUE 'MV_UNIT',
        attr3 TYPE scx_attrname VALUE '',
        attr4 TYPE scx_attrname VALUE '',
      END OF quantity_not_positive,
      BEGIN OF id_not_unique,
        msgid TYPE symsgid VALUE 'ZXX_REQ',
        msgno TYPE symsgno VALUE '004',
        attr1 TYPE scx_attrname VALUE 'MV_REQUEST_ID',
        attr2 TYPE scx_attrname VALUE '',
        attr3 TYPE scx_attrname VALUE '',
        attr4 TYPE scx_attrname VALUE '',
      END OF id_not_unique,
      BEGIN OF plant_required,
        msgid TYPE symsgid VALUE 'ZXX_REQ',
        msgno TYPE symsgno VALUE '005',
        attr1 TYPE scx_attrname VALUE '',
        attr2 TYPE scx_attrname VALUE '',
        attr3 TYPE scx_attrname VALUE '',
        attr4 TYPE scx_attrname VALUE '',
      END OF plant_required,
      BEGIN OF plant_unknown,
        msgid TYPE symsgid VALUE 'ZXX_REQ',
        msgno TYPE symsgno VALUE '006',
        attr1 TYPE scx_attrname VALUE 'MV_PLANT',
        attr2 TYPE scx_attrname VALUE '',
        attr3 TYPE scx_attrname VALUE '',
        attr4 TYPE scx_attrname VALUE '',
      END OF plant_unknown,
      BEGIN OF amount_overflow,
        msgid TYPE symsgid VALUE 'ZXX_REQ',
        msgno TYPE symsgno VALUE '007',
        attr1 TYPE scx_attrname VALUE '',
        attr2 TYPE scx_attrname VALUE '',
        attr3 TYPE scx_attrname VALUE '',
        attr4 TYPE scx_attrname VALUE '',
      END OF amount_overflow.
    DATA mv_request_id TYPE zxx_req_id READ-ONLY.
    DATA mv_plant      TYPE werks_d READ-ONLY.
    DATA mv_quantity   TYPE menge_d READ-ONLY.
    DATA mv_unit       TYPE meins READ-ONLY.
    "! @parameter textid | One of the constants of this class
    "! @parameter severity | Error unless stated; an error is always reported together with FAILED
    METHODS constructor
      IMPORTING textid     LIKE if_t100_message=>t100key OPTIONAL
                previous   LIKE previous OPTIONAL
                severity   TYPE if_abap_behv_message=>t_severity DEFAULT if_abap_behv_message=>severity-error
                request_id TYPE zxx_req_id OPTIONAL
                plant      TYPE werks_d OPTIONAL
                quantity   TYPE menge_d OPTIONAL
                unit       TYPE meins OPTIONAL.
ENDCLASS.

CLASS zcm_xx_request IMPLEMENTATION.
  METHOD constructor ##ADT_SUPPRESS_GENERATION.
    super->constructor( previous = previous ).
    mv_request_id = request_id.
    mv_plant      = plant.
    mv_quantity   = quantity.
    mv_unit       = unit.
    if_abap_behv_message~m_severity = severity.
    CLEAR me->textid.
    if_t100_message~t100key = COND #( WHEN textid IS INITIAL
                                      THEN if_t100_message=>default_textid ELSE textid ).
  ENDMETHOD.
ENDCLASS.
```

## 3. Rules
- A new message = a row in section 1, a constant here, and a test that asserts its number. The attribute names in a constant are the attribute names of this class in upper case.
- The constants are declarations: the text check does not report them (this is the form SAP generates). Message texts are never built in code.
- A message variable holds 50 characters: pass ids and codes, never sentences.

## 4. Closing checklist
- [ ] message class created (SE91 / ADT message class) in an EARLIER plan or layer than the carrier class, and it exists with exactly these numbers before the carrier class is created or checked
- [ ] every constant used anywhere is defined here
- [ ] no constant without a message; no message text in a literal or template
