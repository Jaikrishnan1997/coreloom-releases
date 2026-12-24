---
name: coreloom-transport-risk
description: Use when someone asks whether a transport request (or a set released together) is safe to release or import into QAS / PRD, why an import ended with return code 8 or 12, or wants a go-live import order - checks missing dependencies, version drift, structure changes, CTS locks, transports of copies, collisions, import order; advises only, never releases or imports.
---
# Transport import risk

Source: dozimple-labs/sap-skills@600a8fd skills/sap-transport-risk-checklist/SKILL.md (Apache-2.0), community, not SAP-verified; adapted for Coreloom.

Release scope: every release with CTS (ECC and S/4HANA on-premise / private cloud). Public Cloud and BTP ABAP use software components and their own import apps: rows 1-2 and 8 do not apply as written. Release differences go through `coreloom-release-gate`.

Most failed imports and post-go-live dumps are caused by what a request does NOT carry. This skill finds those gaps before the import. Releasing a request and importing it stay with the people who own them (`coreloom-safety-rules`: never release without the developer's click; imports are Basis).

## Rules
1. **Fix the question first:** which target (QAS or PRD) and which set of requests. Checked against DEV a request can only be "complete"; "will import cleanly" needs the target. Request not named: list the open requests (`coreloom_transports`: number, owner, description) and ask ONE combined question (which request(s), which target), then end the turn - never pick one yourself.
2. **Check a release as a set**: what one request carries covers the others; checked one by one they report false missing dependencies.
3. **A check that did not run is never "no risk".** If the target could not be read (no connection, no authorization), say "not checked against <target>" for each affected row.
4. **Never claim an object is in QAS or PRD without having read it there** (`coreloom_compare_objects`, `sap_object_info` on that system); a request not yet imported is the one about to be imported, not a risk - only a FAILED earlier import blocks.
5. **Any HIGH = not ready.** Ratings and the 14 checks: `references/checklist.md`.
6. **The three worst gaps** get their own line in every verdict when present: positional access to a changed structure outside the request; a dictionary dependency left in DEV (import RC 8); a transport of copies carrying another person's locked, unfinished change.
7. **Missing dependency, two different actions:** already in the target's import queue (make sure it goes first) vs not in the queue (someone must release it) - different people act, so report them apart.
8. Read-only: Coreloom reads requests (`coreloom_transports`, `coreloom_transport_inspect`), versions and where-used; it never releases, adds objects to, or imports a request in this skill. Adding a missing object is a normal change plan.
9. **Advice only:** the verdict ends with the findings and the import order. Never offer to release the request in the same answer (no "shall I release it?"): releasing stays a separate action of its owner, asked for in a later request.

## Steps
1. Scope: requests, target system, intended import date.
2. Object list of the set with types and packages (`coreloom_transport_inspect`); tasks and owners.
3. Run the checks of `references/checklist.md` against the target; record each as checked HIGH / MEDIUM / OK or not checked with the reason.
4. Import order: dependencies first, mutual dependencies in one window.
5. Write the verdict (below).

## Verdict (three layers, leave out an empty one)
1. **For the project manager:** starts with "Ready to import into <target>" or "Not ready to import into <target>"; one or two sentences on the business effect ("the invoice print will fail"), no ABAP terms. Non-blocking warnings listed after "ready".
2. **For the consultant / developer:** object, check number, what to look at; HIGH before MEDIUM; positional access outside the request first.
3. **For Basis:** which request first, open tasks and their owners, import order, current import status.
Layout and evidence block: `coreloom-evidence-report`. Names of people appear only as request / task owners the system shows, never from guesses.

## Read before you act
| You are about to | Read |
|---|---|
| run the checks, rate a finding, explain an import return code | `references/checklist.md` |
| judge the code quality of the change itself | `coreloom-reviewer` (item 9 for the request) |
| prepare the DDIC part (conversions, dependent objects) | `coreloom-activation/references/ddic-change-planner.md` |
