# Template: number range object (reference of coreloom-object-templates)

Kind: `number_range_object`. Release: all on-premise (SNRO); the released runtime class `CL_NUMBERRANGE_RUNTIME` on 7.58 and ABAP for Cloud Development; below 7.50 `NUMBER_GET_NEXT`. A form object - the plan's definition step where `chg_capabilities` lists the kind, else an SNRO build sheet.
minRelease: r750 | maxRelease: r816 | cloud: yes (runtime class; objects through the released API) - below 7.50: NUMBER_GET_NEXT.
Checked: the ABAP usage class with abaplint 2.120.135 at v758 - 0 findings (pack rule set, see SKILL.md); the definition has no offline check. NOT yet activated on a live system - live proof pending (real-SAP matrix).

## 1. Objects and order
Name: at most 10. (Coreloom's name table; a /NS/ prefix counts.)
1. Domain + data element of the number field (NUMC, length = the number length) - active first.
2. The number range object `ZXX_REQ` (at most 10 characters) in SNRO. Save (transportable object).
3. Intervals (SNUM / SNRO "Intervals"): in EVERY system and client, by the person responsible - they are not part of the plan.
4. The code that draws numbers.

## 2. Definition
| Field | Value | Rule |
|---|---|---|
| Object / texts | `ZXX_REQ` / short and long text | Z / Y, at most 10 |
| Number length domain | `ZXX_REQ_NO` (NUMC 10) | the domain of the target field |
| Subobject data element | empty, or company code / plant | only when numbers run per organisational unit |
| To-year flag | off | on only when numbers restart every fiscal year |
| Buffering | no buffering for gap-free legal numbers; main memory buffer (with a size) otherwise | buffering loses numbers on restart - say so |
| Warning % | 10 | |
| Interval 01 | from 0000000001 to 9999999999, internal | external intervals only for numbers typed by users |

## 3. Drawing a number
<!-- file: zcl_xx_req_number.clas -->
```abap
CLASS zcl_xx_req_number DEFINITION PUBLIC FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    CONSTANTS c_object   TYPE cl_numberrange_runtime=>nr_object   VALUE 'ZXX_REQ'.
    CONSTANTS c_interval TYPE cl_numberrange_runtime=>nr_interval VALUE '01'.
    METHODS next
      RETURNING VALUE(rv_req_id) TYPE zxx_req_id
      RAISING   cx_number_ranges.
ENDCLASS.

CLASS zcl_xx_req_number IMPLEMENTATION.
  METHOD next.
    cl_numberrange_runtime=>number_get( EXPORTING nr_range_nr = c_interval
                                                  object      = c_object
                                        IMPORTING number      = DATA(lv_number) ).
    " number is 20 digits: keep the right-hand part the domain holds (here 10)
    rv_req_id = CONV #( lv_number+10(10) ).
  ENDMETHOD.
ENDCLASS.
```
Classic (below 7.50): `CALL FUNCTION 'NUMBER_GET_NEXT' EXPORTING nr_range_nr = '01' object = 'ZXX_REQ' IMPORTING number = lv_number EXCEPTIONS ...` with every exception evaluated.

## 4. Pitfalls
- `number` comes back with 20 digits: convert to the target length (here the right-hand 10), never assign it blindly.
- RAP with draft: draw the number at save (late numbering, `adjust_numbers`) so discarded drafts burn no numbers; never in a determination on modify.
- Never `SELECT MAX( id ) + 1`: two sessions get the same number.
- A transported interval overwrites the target system's current number: intervals are maintained per system, and their transport is a person's decision.
- `cx_number_ranges` is raised for a missing object or interval and an overflow: report it, do not swallow it.
- Deleting: the number range object goes before its number-length domain - SAP's interval functions read the object through that domain and answer "does not exist" once it is gone.

## 5. Closing checklist
- [ ] object at most 10; domain length = number length; buffering chosen with a reason
- [ ] intervals listed as a manual step per system and client
- [ ] number drawn once per saved document (at save for drafts); 20-digit result converted
- [ ] exceptions handled; no MAX + 1 anywhere
