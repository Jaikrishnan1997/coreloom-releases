# Transport risk checklist (reference of coreloom-transport-risk)

Source: dozimple-labs/sap-skills@600a8fd skills/sap-transport-risk-checklist/SKILL.md (Apache-2.0), community, not SAP-verified. Status: doc (CTS behaviour) unless marked. "Where" names the classic transaction for the person and the Coreloom read that answers it where one exists.

## 1. The checks
| # | Check | Where | Rating if it fails |
|---|---|---|---|
| 1 | all tasks released; owners known | SE09 / SE10; `coreloom_transport_inspect` | HIGH: the request cannot be released |
| 2 | every object in a package with a transport layer (no $TMP / local package) | package attributes; `sap_object_info` | HIGH: the object never travels |
| 3 | every dependency travels in the set or exists active in the target (tables, data elements, domains, classes, function modules, CDS, messages) | where-used and own uses vs the target | HIGH |
| 4 | objects of the set exist active in the target, or travel complete (all parts of a class, function group, RAP stack) | version management in the target | HIGH if missing and not carried |
| 5 | no version drift: the target has the version the change was built on | version comparison DEV vs target; `coreloom_compare_objects` | HIGH when a field or parameter differs and that difference does not travel |
| 6 | positional access (`structure+offset(length)`, fixed-width CONCATENATE / file layouts) to a table or structure the set changes | source search for the structure name followed by `+` or offsets | HIGH when the reading code does not travel |
| 7 | new fields typed with data elements / domains that travel or exist in the target | dictionary definition of each new field | HIGH: activation fails on import, RC 8 |
| 8 | the CTS lock of each object belongs to this request (watch transports of copies) | object's transport information; lock entries | HIGH for a transport of copies |
| 9 | no other open request holds the same objects | search for objects in requests (SE03) | MEDIUM: agree who goes first |
| 10 | two requests of the same release do not change the same object | object lists of the set | MEDIUM: the last imported wins |
| 11 | import order respects dependencies; mutual dependencies in one window | import queue (STMS) | HIGH if the queue order breaks a dependency |
| 12 | tables the set changes are not replicated by trigger-based replication (SLT) in the target | ask Basis | HIGH: replication paused or trigger handled before import |
| 13 | customizing keys carried are the intended ones (no stray keys, client-specific vs cross-client correct) | object list, table keys | MEDIUM |
| 14 | previous imports of the same objects into the target ended without errors | import history and return codes | HIGH while an RC >= 8 is open |

## 2. Import return codes
| RC | Meaning | Rating |
|---|---|---|
| 0 | imported cleanly | - |
| 4 | warnings: read the log (often inactive dependent objects, missing texts) | MEDIUM |
| 8 | errors: something did not activate or generate (typical: missing dictionary dependency, syntax error from version drift) | HIGH |
| 12 and higher | import aborted (tool, tablespace, lock) | HIGH, Basis |

## 3. The three worst gaps in detail
**Positional access outside the request.** Code such as `line+57(10)` or a fixed-width record built by CONCATENATE reads or writes a structure by byte position. A field added in the middle or a longer field shifts every later position; the code keeps running without an error and reads the wrong bytes. Contained case: the reading code travels in the same set - still check the offsets.
Worst case: the structure changes and the reading code stays outside - it reaches production untested; add it to the set or prove the offsets are unaffected. S/4 field-length extensions (material number, amounts) are the usual trigger (`coreloom-s4-readiness-remediation`).

**Dictionary dependency left in DEV.** A new table field typed with an own data element or domain that is in no request of the set and not in the target: the table does not activate on import (RC 8) and everything that uses it is affected.

**Transport of copies and somebody else's lock.** A transport of copies does not lock objects; it takes whatever is in DEV at release time - including another person's unreleased change to the same object. Say it plainly: "this request carries object X, which is locked in request Y by another developer; releasing now carries their unfinished change too."

## 4. Before the verdict
- [ ] every row checked against the target, or listed as not checked with the reason
- [ ] the set checked together; import order and collisions stated
- [ ] verdict starts with Ready / Not ready, names the target, states the business effect
- [ ] release and import left to their owners
