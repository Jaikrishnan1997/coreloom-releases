# Interface lessons from real partner errors, and the ABAP side of each call kind (reference of coreloom-integration)

Status: the lessons were proven on S/4HANA 2023 in the owner's outbound REST interfaces through Cloud Integration to a point-of-sale system (October 2026); they are about partner behaviour, so they hold on every release. The call patterns per context are SAP practice (doc); class names are confirmed on the system before use. Coding rules: `coreloom-abap-coding` (api-luw and json-xml references).

## 1. Lessons (each one cost a failed delivery)
| # | What happened | Rule |
|---|---|---|
| 1 | A delete / deactivate call was ignored for some records: the partner's key was barcode + rate + a third value the payload sent empty | Before a delete or deactivate, READ the record from the partner and send its full key back exactly as received (same strings, same format - no re-calculation from SAP data). Show those values on the review screen |
| 2 | The fix read the missing value from a GET through the middleware - the raw body never contained it (the mapping dropped it) | Before coding against a response field, capture ONE real raw body (middleware monitor or a breakpoint where the body arrives) and confirm the member is there. If the middleware drops it, the fix belongs in the flow's mapping |
| 3 | A batch of three items came back HTTP 500 with an HTML page and no per-item answers because ONE item was unsaveable | "5xx and no per-item answers" is a rejection of the CALL, not a transport error: split the batch in halves and resend until the bad item is alone. Never resend on a real transport error. For HTML error bodies log the title, not the markup |
| 4 | The replacement stopped the second call after a failed first call; the old program had sent it anyway and overwritten the status, so users saw a "new" error | When replacing an interface, trace the OLD code path for each failure class (no reason given / business error / transport) and keep its user-visible outcome unless the owner decides otherwise - and say which outcomes changed |
| 5 | A tolerant JSON class dropped a member the dictionary response type did not have | Read partner answers into an own structure typed with every member the code relies on (strings where the format must survive) |
| 6 | Every call returned the same response size | That is a fixed error page, not data: check status and content type before parsing |
| 7 | A per-plant, per-day call design was built on a filter the endpoint ignored | Check with two real calls what the endpoint really filters by; filter in ABAP where it does not |
| 8 | A working BAPI posting was replaced by a released business object that was far slower and rejected fields | Prove the replacement offline with the real case first (`coreloom-abap-coding` api-luw reference) |

## 2. The ABAP side by context
| Context | Outbound call | Commit |
|---|---|---|
| classic report, job, class | a maintained destination (never host and credentials in code) + the HTTP client created from it, closed after the call; RFC with both failure exceptions and their message | the outermost caller, once per business action, after every result is checked |
| RAP handler or save phase | no remote call that must be undone; follow-up through the background processing framework (operation object with serialisable attributes) or a business event; never a new task | the framework |
| BAdI, exit, update module | none that commits; errors through the exit's own channel | never |
| cloud-language code | outbound service + communication arrangement + the released HTTP client classes; OData through a generated service consumption model | COMMIT ENTITIES for EML, phases respected |
| inbound REST without OData | an ICF handler class: authorization checked in the class, modifying requests rejected without the custom header or token, one unit of work per request | the handler's wrapper, once |
| inbound for partners where RAP exists | RAP service with a Web API binding and a technical user's inbound authorization | the framework |

## 3. Every integration call carries
An idempotency key (business key or request id); a bounded retry for technical errors only; ONE log entry per message with key, direction, status and the start of the partner's answer; a place where a failed message is visible and can be reprocessed; no secret, credential or personal data in code, parameters or logs.

## 4. Mass push shape that has worked
Preview from database reads only (no HTTP in the preview) -> the user selects -> push in packets with bounded parallel tasks (no database writes inside tasks; results mapped back by row id; every row preset to "no result" so a lost task shows) -> answers mapped onto the rows -> the log written once per push.
The old report stays untouched and the new one runs beside it until the owner has compared results.

## 5. Proof before design, in this order
1. What runs today for this partner or object: endpoint, method, authentication copied from the live program, not from memory. 2. One real request and answer captured (monitor or trace) for the normal case and for one error. 3. The partner's key and filter behaviour confirmed by two calls. 4. Only then the contract table of the skill.

## 6. Closing checklist
- [ ] every response member the code uses was seen in a captured raw body
- [ ] delete / deactivate sends the partner's full key as read
- [ ] call-level rejection handled by splitting; transport errors not resent blindly
- [ ] each failure class of the replaced interface traced; changed outcomes named
- [ ] idempotency key, bounded retry, one log entry, reprocess path
