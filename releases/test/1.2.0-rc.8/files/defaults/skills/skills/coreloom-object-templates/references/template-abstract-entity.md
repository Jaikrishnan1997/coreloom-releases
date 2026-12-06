# Template: abstract entity for action parameters - the popup (reference of coreloom-object-templates)

Kind: `cds_view` (abstract entity), optional `behavior_definition` (abstract BDEF). Release: 7.58 (S/4HANA 2023); abstract BDEF with `mandatory : execute` from 7.57. A `default function` for popup defaults is 8.16 only - never on 7.58.
minRelease: r757 | maxRelease: r816 | cloud: yes - the entity alone r753; the optional abstract BDEF with `strict ( 2 )` and `mandatory : execute` r757.
Checked: the abstract entity with abaplint 2.120.135 at v758 - 0 findings (pack rule set, see SKILL.md); the BDEF lines and the handler excerpt have no offline check. NOT yet activated on a live system - live proof pending (real-SAP matrix).
The RAP object it belongs to: `coreloom-abap-coding/references/template-rap-bo.md`, `template-rap-bdef.md`, `template-rap-pool.md`.

## 1. Objects and order
Name: at most 30. Inside it: element or data source alias 30, association / composition name 30, parameter 30. (Coreloom's name table; a /NS/ prefix counts.)
1. Data elements of the parameters (labels) and the value-help view of each coded field.
2. The abstract entity `ZA_XxRejectParam` (at most 30; DDL source name = entity name). Activate.
3. Optional: its abstract BDEF (same name) when a popup field must be mandatory.
4. The action in the business object's BDEF with `parameter ZA_XxRejectParam`, the projection BDEF `use action`, the handler, the metadata extension (`@UI.lineItem` / `@UI.identification` type `#FOR_ACTION`).
5. The value-help view exposed in the service definition.

## 2. Skeleton
<!-- file: za_xxrejectparam.ddls -->
```cds
@EndUserText.label: 'Reject a request - popup parameters'
define root abstract entity ZA_XxRejectParam
{
  @EndUserText.label: 'Reason'
  @Consumption.valueHelpDefinition: [ { entity: { name: 'ZI_XxRejectReasonVH', element: 'ReasonCode' } } ]
  ReasonCode : zxx_reject_reason;
  @EndUserText.label: 'Comment'
  RejectNote : zxx_reject_note;
}
```
<!-- file: za_xxrejectparam.bdef (optional, 7.57+) -->
```bdef
abstract;
strict ( 2 );
define behavior for ZA_XxRejectParam alias RejectParam
{
  field ( mandatory : execute ) ReasonCode;
}
```
In the business object's BDEF and the pool:
```bdef
  action reject parameter ZA_XxRejectParam result [1] $self;
```
```abap
    METHODS reject FOR MODIFY
      IMPORTING keys FOR ACTION Request~reject RESULT result.
" ...
  METHOD reject.
    MODIFY ENTITIES OF zr_xxrequest IN LOCAL MODE
      ENTITY Request UPDATE FIELDS ( RequestStatus RejectReason )
      WITH VALUE #( FOR ls_key IN keys ( %tky          = ls_key-%tky
                                         RequestStatus = lif_c=>status-rejected
                                         RejectReason  = ls_key-%param-ReasonCode ) ).
    READ ENTITIES OF zr_xxrequest IN LOCAL MODE
      ENTITY Request ALL FIELDS WITH CORRESPONDING #( keys )
      RESULT DATA(lt_request).
    result = VALUE #( FOR ls_request IN lt_request ( %tky = ls_request-%tky %param = ls_request ) ).
  ENDMETHOD.
```
Action handler responses (implicit MAPPED, FAILED, REPORTED): the signature table at the top of `template-rap-pool.md`.

## 3. Pitfalls
- An abstract BDEF needs `define ROOT abstract entity`; without the BDEF `root` is optional.
- Labels come from `@EndUserText.label` or the data element; a parameter without a label shows its technical name in the popup.
- Value help on a parameter: `@Consumption.valueHelpDefinition` in the abstract entity AND the value-help view in the service definition.
- No popup defaults on 7.58 (`default function` is 8.16); prefill with a UI controller extension or leave empty.
- `mandatory : execute` is checked by the UI; the handler still validates the value (an API caller skips the popup).
- Elements end with a semicolon; no data source, no key needed; the element names are what `%param-<name>` uses.

## 4. Closing checklist
- [ ] every parameter typed by a data element with a label; value helps exposed
- [ ] BDEF action names the abstract entity; projection `use action`; side effect for changed fields
- [ ] handler reads `%param`, validates it, returns the result per key
- [ ] nothing 8.16-only (`default function`); no line over 255 characters
