---
name: coreloom-rap-business-events
description: Use when a RAP business object must declare, raise or consume business events (event / managed event in the behaviour definition, RAISE ENTITY EVENT in the saver, local event handler classes, event bindings for Event Mesh / Advanced Event Mesh, consuming SAP standard events) on S/4HANA 2022+ or ABAP Cloud.
---
# RAP business events

Source: likweitan/abap-skills@36e4f66 skills/rap-business-events/SKILL.md + references: event-patterns.md (MIT), community, not SAP-verified; rewritten and corrected for Coreloom (the upstream raise-in-handler, retry-loop and event-handler-interface samples were wrong and are not kept).

Release scope: RAP business events from ABAP 7.57 (S/4HANA 2022) and BTP ABAP / Public Cloud. Local consumption and derived (managed) events: 7.58 (2023) per `coreloom-abap-coding/references/rap-behaviour-rules.md` [check on the system for 2022 FPS levels]. Release differences go through `coreloom-release-gate`.
ECC and S/4HANA below 2022: no RAP events - classic BOR events / workflow event linkage (level B) or an outbound interface (`coreloom-integration`).
Clean core: RAP events = level A; Event Enablement add-on = B; business events via AIF = C (`coreloom-clean-core-verdict/references/levels-from-sap-notes.md`).

## Rules
1. **Standard first.** Before declaring an own event, look for an SAP-released event of the business object (released event list of the system, api.sap.com business events) and an SAP RAP BO that already raises it. Own events only for own BOs or released extension points.
2. **Declare** in the behaviour definition of the entity (root entity unless the release allows child entities [check on the system]): `event <Name>;` or `event <Name> parameter <AbstractEntity>;`. Payload type = a CDS abstract entity typed with data elements; keep it flat and small (keys + what consumers need). Derived events (`managed event ... on ...
   parameter ...`) only on releases that have them.
3. **Raise only in the late save**: `RAISE ENTITY EVENT <bdef>~<Name> FROM <table>` with `%key` (and `%param` for a payload) in the saver's `save` / `save_modified` - managed BOs need `with additional save`. Never in a handler, determination, validation or action: the interaction phase forbids it in every mode.
   The save sequence already validated the data, so do not re-validate there.
4. **Events leave only after COMMIT.** A rollback discards them. No TRY / retry / WAIT around RAISE ENTITY EVENT and no own logging of "event sent" - the framework and its monitor own delivery.
5. **Consumers are idempotent and order-independent.** Delivery to remote brokers is asynchronous; design for duplicates and late arrival [check on the system for the delivery guarantee of the channel].
6. **Local consumption** (same system): a global class `FOR EVENTS OF <bdef>` whose local class inherits from the event-handler base class and has `FOR ENTITY EVENT` methods. Handlers run asynchronously after the commit, in their own unit of work: they must not rely on the raiser's buffer, and follow the phase rules of `references/event-binding-consumption.md` section 3.
7. **Remote consumption**: an event binding (namespace, business object type, operation, version) gives the topic; the channel to the broker is Basis configuration, not code. Coreloom creates the binding by plan; channel, outbound binding and communication arrangement are a person's configuration.
8. **Data protection.** Payloads leave the system: no personal or price data beyond the agreed contract; never paste real payloads into the AI (masking rule) - describe structure, not values.
9. **Versioning.** A payload change that removes or retypes a field is a new version of the event, not an edit of the existing one.

## Read before you act
| You are about to | Read |
|---|---|
| write the BDEF event, the abstract entity, the saver raise | `references/event-binding-consumption.md` s1-2 |
| write a local event handler class | `references/event-binding-consumption.md` s3 |
| create an event binding, set up a channel, consume SAP events | `references/event-binding-consumption.md` s4-5 |
| test event logic | `references/event-binding-consumption.md` s6 |
| any other behaviour-definition or saver code | `coreloom-abap-coding` RAP reading list |

## Closing checklist
- [ ] SAP standard event checked first; release of the system supports the syntax used
- [ ] event declared with an abstract-entity payload typed by data elements
- [ ] RAISE ENTITY EVENT only in save / save_modified (additional save for managed)
- [ ] no retry, wait, commit or own delivery logging around the raise
- [ ] handlers idempotent, own unit of work, logic in a testable class
- [ ] binding / channel split stated: binding by plan, channel and arrangement by a person
