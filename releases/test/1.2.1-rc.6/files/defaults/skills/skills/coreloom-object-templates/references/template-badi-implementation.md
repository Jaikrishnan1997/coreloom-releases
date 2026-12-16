# Template: BAdI implementation - enhancement implementation (reference of coreloom-object-templates)

Kind: `enhancement_implementation` (new BAdI implementation; classic BAdI noted). Release: 7.58 (S/4HANA 2023), ADT "BAdI Enhancement Implementation"; ECC: SE19.
minRelease: r750 | maxRelease: r816 | cloud: released cloud BAdIs only - `VALUE #( BASE ... )` 7.40 SP08.
Checked: the implementing class with abaplint 2.120.135 at v758 - 0 findings (pack rule set, see SKILL.md; the BAdI interface is a stand-in Z interface, the SAP one is read from the system). The enhancement implementation itself has no offline check. NOT yet activated on a live system - live proof pending (real-SAP matrix).

## 1. Decide first
Name: at most 30. (Coreloom's name table; a /NS/ prefix counts.)
- Clean-core verdict (`coreloom-clean-core-verdict`): a BAdI released for key-user or cloud development is level A; a classic, unreleased BAdI is B-C; an implicit enhancement or modification is D - say which before building.
- Find the BAdI from the evidence (the code path calls `GET BADI` / `CALL BADI`; `sap_enhancement_options`), never by name guessing; read its definition: interface, filter, single or multiple use, fallback class.
- Single-use BAdI already implemented and active: a second active implementation is refused - change the existing one instead.

## 2. Objects and order
1. Read the enhancement spot, the BAdI definition and its interface (methods, parameters).
2. The implementing class `ZCL_XX_BADI_IMPL` (at most 30) with `INTERFACES <badi interface>` and every method (or let the implementation wizard create it). Activate the class first.
3. The enhancement implementation `ZXX_EI_REQ_CHECK` (at most 30) on the enhancement spot, with the BAdI implementation `ZXX_BADI_REQ_CHECK_IMPL`: implementing class, filter values (if the BAdI has a filter), active flag. Activate.
4. Test through the SAP transaction / app that calls the BAdI.

## 3. Implementing class
<!-- file: zcl_xx_badi_impl.clas -->
```abap
"! Implementation of the BAdI ZXX_BADI_REQ_CHECK (enhancement implementation ZXX_EI_REQ_CHECK)
CLASS zcl_xx_badi_impl DEFINITION PUBLIC FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    INTERFACES zif_xx_badi_req_check.
ENDCLASS.

CLASS zcl_xx_badi_impl IMPLEMENTATION.
  METHOD zif_xx_badi_req_check~check.
    " no COMMIT, no MESSAGE, no screen: report through the interface's parameters
    IF is_request-werks IS INITIAL.
      ct_messages = VALUE #( BASE ct_messages ( msgty = 'E' msgid = 'ZXX_REQ' msgno = '003' ) ).
    ENDIF.
  ENDMETHOD.
ENDCLASS.
```
The interface in this skeleton (`zif_xx_badi_req_check`, method `check`) stands in for the SAP BAdI interface: copy the real method names and parameter names from the system.
Classic BAdI (SE18 definition without enhancement spot, called through `CL_EXITHANDLER`): implementation in SE19 (name at most 20), the class implements `IF_EX_<badi>`; activating the implementation is a separate step. A classic BAdI migrated to a new one: implement the new one.

## 4. Pitfalls
- Implement every method of the interface; an empty one says why in a comment. Never change the SAP interface.
- No COMMIT WORK, ROLLBACK, MESSAGE, screen or popup: the caller owns the LUW and the dialog; report through the parameters the interface offers (messages table, changing structure, exception).
- Filter values must match the definition's filter type; a missing filter value makes the implementation never run.
- The class stays small: read with released views, call your own class for logic, unit-test that class.
- Activation order: class first, then the enhancement implementation; the implementation is switched on by its active flag (and the switch framework if the spot is switched).
- Multiple-use BAdI: other implementations run too, in an undefined order - do not rely on order.

## 5. Closing checklist
- [ ] clean-core level stated; the BAdI found from the code path, its definition read
- [ ] single / multiple use respected; filter values set
- [ ] class implements every method; no COMMIT / MESSAGE / screen
- [ ] names at most 30 (classic BAdI implementation at most 20); class activated before the implementation
- [ ] tested through the calling SAP process
