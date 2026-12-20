# Declaring, raising, binding and consuming RAP business events (reference of coreloom-rap-business-events)

Source: likweitan/abap-skills@36e4f66 skills/rap-business-events (MIT), community, not SAP-verified; corrected and rewritten. Status: doc unless marked; every statement marked [check on the system] must be confirmed on the connected release before it is used in a plan. Names below are stand-ins (`ZXX_`), not client objects.

## 1. Behaviour definition and payload
```
managed implementation in class zbp_r_xx_order unique;
strict ( 2 );

define behavior for ZR_XX_Order alias Order
persistent table zxx_order
with additional save
lock master
authorization master ( instance )
etag master LocalLastChangedAt
{
  create;
  update;
  delete;

  event Created parameter ZD_XX_OrderCreated;
  event Released;
}
```
- `with additional save`: the framework saves, then calls your `save_modified` - the place to raise. Unmanaged BOs raise in their own `save`.
- Event names are part of the contract: name the business fact (Created, Released, Rejected), not the technical step.
- Payload: a CDS abstract entity. Type every element with a data element (`coreloom-ddic-build`), keep it flat; deep payloads only where the release documents them [check on the system].
```
@EndUserText.label: 'Order created - event payload'
define abstract entity ZD_XX_OrderCreated
{
  OrderType  : zxx_order_type;
  SalesOrg   : vkorg;
}
```
- Derived events (7.58): `managed event <Derived> on <Event> parameter <OtherAbstractEntity>;` publish the same fact with a different payload without code [check on the system for the exact syntax of the release].
- Projection BDEF: events are not re-declared for local consumers; exposure to remote consumers is through the event binding (section 4).

## 2. Raising in the saver
```
CLASS lsc_zr_xx_order DEFINITION INHERITING FROM cl_abap_behavior_saver.
  PROTECTED SECTION.
    METHODS save_modified REDEFINITION.
ENDCLASS.

CLASS lsc_zr_xx_order IMPLEMENTATION.
  METHOD save_modified.
    IF create-order IS NOT INITIAL.
      RAISE ENTITY EVENT zr_xx_order~Created
        FROM VALUE #( FOR row IN create-order
                      ( %key   = row-%key
                        %param = VALUE #( OrderType = row-OrderType
                                          SalesOrg  = row-SalesOrg ) ) ).
    ENDIF.
    " a state change: raise only when the field really changed to the target value
    DATA released TYPE TABLE FOR EVENT zr_xx_order~Released.
    LOOP AT update-order INTO DATA(upd)
         WHERE %control-Status = if_abap_behv=>mk-on AND Status = 'R'.
      INSERT VALUE #( %key = upd-%key ) INTO TABLE released.
    ENDLOOP.
    IF released IS NOT INITIAL.
      RAISE ENTITY EVENT zr_xx_order~Released FROM released.
    ENDIF.
  ENDMETHOD.
ENDCLASS.
```
- `TABLE FOR EVENT` is the derived type of the event rows [check on the system for the type name of the release]; a FOR expression typed by the statement works everywhere.
- Raise once per fact per save; a determination that runs several times per transaction must not decide "first time" - the saver sees the final state.
- In save_modified only the fields with `%control` set carry values for updates; read further data in the saver only with the restrictions of the late-save phase (no modification of the buffer, no commit).
- Failed saves: the framework rolls back; raised events are dropped with the transaction. Never COMMIT, never write a log row claiming delivery.

## 3. Local event handler (same system, 7.58; [check on the system] for 2022)
Global class (pool for events):
```
CLASS zcl_xx_order_events DEFINITION PUBLIC ABSTRACT FINAL
  FOR EVENTS OF zr_xx_order.
ENDCLASS.

CLASS zcl_xx_order_events IMPLEMENTATION.
ENDCLASS.
```
Local types of that class:
```
CLASS lcl_order_events DEFINITION INHERITING FROM cl_abap_behavior_event_handler.
  PRIVATE SECTION.
    METHODS on_created FOR ENTITY EVENT created_rows FOR Order~Created.
ENDCLASS.

CLASS lcl_order_events IMPLEMENTATION.
  METHOD on_created.
    " delegate: the logic lives in a normal class that has its own unit tests
    NEW zcl_xx_order_followup( )->process_created( created_rows ).
  ENDMETHOD.
ENDCLASS.
```
- Runs asynchronously after the raiser's commit, in its own unit of work and session: no access to the raiser's buffer or memory; read the current state again.
- Transactional phases apply inside the handler: modifying EML on other BOs, then the switch to the save phase (transaction-phase class) before database writes, and COMMIT ENTITIES as the outermost consumer of that unit of work [check on the system: the exact phase rules of local consumers on the release].
- An exception in the handler does not undo the raiser's document. Errors go to an application log with the key, and the process must offer a way to repeat the follow-up (report or action), because the event is not re-sent.
- One handler class per BO and concern; no MESSAGE, no dialog, no `sy-uname`-dependent logic (the handler may run under a technical user [check on the system]).

## 4. Event binding (remote consumers)
- ADT object "Event Binding": namespace (client-owned, e.g. `z<company>`), business object type name, business object operation, version; then the RAP entity and event it maps to. The resulting topic / CloudEvents type is built from these parts, for example `<namespace>.<boType>.<operation>.v1` [check on the system for the exact format].
- One binding per event and version; a payload change that breaks consumers = new version (new binding), old one kept until consumers moved.
- The binding is a transportable repository object: build it by plan like any other object.
- Channel to the broker (SAP Event Mesh or Advanced Event Mesh), outbound topic filters and certificates are configuration done by a person:
  - Public Cloud / BTP ABAP: communication arrangement for the enterprise-eventing scenario (SAP_COM_0092 in S/4HANA Cloud [check on the system]) and the channel-binding app.
  - On-premise / private cloud: Enterprise Event Enablement configuration (transaction /IWXBE/CONFIG: channel with the broker's service key, outbound bindings per topic) [check on the system for the release and SP].
- Monitoring: the event monitor of Enterprise Event Enablement shows sent / failed events per channel - name it in the hand-over, do not build an own monitor.

## 5. Consuming events
| Need | Technique | Level |
|---|---|---|
| react in the same system to an own RAP BO's event | local handler (section 3) | A |
| react to an SAP RAP BO event in the same system | local handler on the released SAP BO, only if the event is released for this use [check on the system] | A |
| react to an SAP classic (BOR) event | event linkage to a class or function module, as today | B |
| receive events from another system | inbound channel + event consumption model (generated from an AsyncAPI document) [check on the system for availability], or an integration flow that calls a released API | A / per API |
| side-by-side consumer (BTP app, CAP) | subscribe on the broker; `coreloom-cap-btp` | - |
- Consumers never call back into the raiser per event in a loop; enrich the payload instead, within the data-protection rule.

## 6. Testing
- Unit tests: the follow-up class (`zcl_xx_order_followup` above) with injected dependencies (`coreloom-abap-coding/references/unit-tests.md`). The local handler stays one line, so it needs no test of its own.
- Raiser: test the saver logic through the RAP test doubles of the release, asserting the business result; whether an event test environment exists on the release is [check on the system] - do not invent a class name.
- End to end: in the test client, create the document from an approved test card (`coreloom-test-run`), then read the event monitor and the follow-up result. Never with production data.

## 7. Closing checklist
- [ ] release supports every keyword used (event, managed event, local consumption)
- [ ] payload abstract entity typed with data elements, only agreed fields
- [ ] raise statements only in save / save_modified; state-change events check `%control` and the target value
- [ ] handler class asynchronous-safe: re-reads state, own unit of work, errors logged with a repeat path
- [ ] binding versioned; channel and arrangement listed as a person's configuration step
- [ ] tests: follow-up class unit-tested; end-to-end case on a test card
