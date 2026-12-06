# Template: global interface (reference of coreloom-object-templates)

Kind: `interface`. Release: 7.58 (S/4HANA 2023); `DEFAULT IGNORE | FAIL` from 7.40 SP08, ABAP Doc everywhere.
minRelease: r740a | maxRelease: r816 | cloud: yes - `WITH EMPTY KEY` 7.40 SP02.
Checked: abaplint 2.120.135 at v758 - 0 findings (pack rule set, see SKILL.md). NOT yet activated on a live system - live proof pending (real-SAP matrix).
An interface with an implementing class and its unit test as a whole: `coreloom-abap-coding/references/template-class-test.md` (sections 1-2). This file is the interface alone, for a contract other objects implement (a strategy, a reader that tests replace, a BAdI-like hook of your own).

## 1. Objects and order
Name: at most 30. (Coreloom's name table; a /NS/ prefix counts.)
1. Dictionary types the signature uses (data elements, structures, table types) and the exception class it raises.
2. The interface `ZIF_XX_REQUEST_READER` (at most 30 characters). Activate.
3. The implementing classes, each with `INTERFACES zif_xx_request_reader.` - activated after the interface, in the same plan.

## 2. Skeleton
<!-- file: zif_xx_request_reader.intf -->
```abap
"! <p class="shorttext synchronized">Reads requests</p>
INTERFACE zif_xx_request_reader PUBLIC.
  TYPES tt_request TYPE STANDARD TABLE OF zxx_s_request WITH EMPTY KEY.

  "! @parameter iv_werks  | plant
  "! @parameter rt_result | requests of the plant, sorted by id
  "! @raising zcx_xx_request | plant not given
  METHODS read_by_plant
    IMPORTING iv_werks         TYPE werks_d
    RETURNING VALUE(rt_result) TYPE tt_request
    RAISING   zcx_xx_request.
ENDINTERFACE.
```
An implementing class names the method with the interface prefix: `METHOD zif_xx_request_reader~read_by_plant.`; a caller holds `DATA lo_reader TYPE REF TO zif_xx_request_reader.`

## 3. Pitfalls
- No implementation, no DATA that holds state for one implementer, no `FOR TESTING` in an interface.
- Table types declared in the interface (`tt_request`) are reused by implementers and callers as `zif_xx_request_reader=>tt_request`; give each an explicit key (`WITH EMPTY KEY` or named key fields), never `DEFAULT KEY`.
- Adding a method later breaks every implementer that does not implement it: add it with `DEFAULT IGNORE` (no-op) or `DEFAULT FAIL`, or plan every implementer in the same change.
- A constants-only interface is the old pattern: prefer an ENUM (ABAP 7.51; with a BASE TYPE exactly one constant must be `INITIAL` - the same holds for CDS enumerated types, 7.58) or constants in the class that owns the values.
- Derived RAP types (`TABLE FOR ...`) never appear as interface method parameters - use plain dictionary types or `REF TO if_abap_behv_message` tables instead.
- One interface per role; keep it small (one reason to change).

## 4. Closing checklist
- [ ] name at most 30, ZIF_ (or the client's prefix); description in the ABAP Doc short text
- [ ] every type used is a dictionary type or declared in the interface with an explicit key
- [ ] each method documents parameters and exceptions; exceptions are class-based
- [ ] all implementers in the same plan, activated after the interface
- [ ] no line over 255 characters
