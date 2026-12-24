# ABAP for Cloud Development (reference of coreloom-abap-coding)

Status: doc (SAP's ABAP Cloud documentation and released-object lists) unless marked; which objects are released on the connected system is read there (signature card release state, `clean_core_check`, the repository of `clean_core_repository`), never assumed.
Applies to: S/4HANA Cloud Public Edition, BTP ABAP environment, and on-premise / private cloud packages whose language version is ABAP for Cloud Development. Everything else is Standard ABAP - cloud rules are then advice, not a gate.

## 1. What changes
- Only released objects (contract C1 for use in cloud development; C0 for extension). An unreleased object is a syntax error, not a warning.
- Only the restricted language: no dynpro, no selection screens or lists, no SAP GUI controls, no CALL TRANSACTION / SUBMIT, no file access on the server, no native SQL, no direct access to SAP tables (released CDS views instead), no implicit enhancements or modifications.
- UI is Fiori (RAP service + Fiori elements / UI5); output is a released form or print API; jobs are application jobs; integration through communication arrangements.

## 2. Classic to cloud replacements
Availability: "2023" = released in SAP's released-object list for S/4HANA 2023 FPS01 as checked by the owner in October 2026 (doc); "later" = only a later feature pack or cloud release. Every row is confirmed on the connected system (release state of the object) before use.
| Classic | Cloud-ready | From |
|---|---|---|
| SELECT on an SAP table | released CDS view | 2023 |
| BAPI / function module for a posting | released business object interface with EML, or the released remote API | 2023, per object |
| system fields for date, time, user | context-information class (UTC date / time; user time zone through the XCO time classes) | 2023 |
| report with list or ALV | RAP service + Fiori elements; for developer output a class with the ADT class-run interface (never a productive entry point) | 2023 |
| background job function modules, SUBMIT | application job: catalog entry + template; a class with the design-time and run-time job interfaces; scheduled through the job API (a simplified single run interface is later) | 2023 |
| number range function module | number range runtime class | 2023 |
| application log function modules | BALI log classes with a log object; saved once | 2023 |
| classic HTTP client with a destination | released HTTP client manager; the destination provider class was NOT in the 2023 list - check its release state, else a wrapper of your own around the classic client | manager 2023 / provider unverified |
| mail function modules and classes | released mail message class; asynchronous send only in the save phase | 2023 |
| asynchronous RFC, new task, update modules | background processing framework (controlled operation starts in the modify phase) | 2023 (initial version) |
| parallel asynchronous RFC | parallel-processing class | 2023 |
| enqueue / dequeue modules | lock object factory class; in RAP the lock master | 2023 |
| front-end upload, server files | none: upload through a RAP stream field or an action parameter and parse the binary | - |
| spreadsheet through OLE or third-party code | XCO spreadsheet API | 2023 |
| CSV | CSV factory class | later |
| UI2 JSON class | XCO JSON or the identity transformation; the UI2 class is released for cloud code only from a later feature pack | later |
| iXML | released iXML core and sXML reader / writer | 2023 |
| factory calendar function modules | factory calendar runtime class and calendar views | 2023 |
| repository and dictionary reads (RTTI on SAP objects, repository tables, source reads) | XCO repository, dictionary and CDS APIs (released and own objects only) | 2023 |
| code page conversion classes | code page conversion class | 2023 |
| PDF from a form | document-service utility class; PDF merger | 2023 |
| change documents, unit conversion, UUID, message texts | their released classes | 2023 |
| releasing an own API for cloud use | API state class | 2023 |
| authority checks | literal object name, released or own authorization object, current user only; access control on views; IAM app and business catalog instead of role maintenance on cloud targets | 2023 |
| message output on screen | MESSAGE only with INTO; messages in REPORTED / exceptions | 2023 |
A wrapper around an unreleased API (tier 2) is Standard ABAP in its own package, released for cloud use by contract, with the gap recorded - the architect's decision (`coreloom-clean-core-verdict`). Called from cloud code it respects the phases: in the save phase, or a classic API SAP rates transactional-consistent.
Samples from the internet: a snippet that compiles on the cloud can fail on 2023 - the feature pack decides.

## 3. Unit of work in cloud code
The controlled unit of work: modify phase (no database changes, no commits) and save phase (no user interaction, no modification of the buffer). A violation is a runtime error in strict objects. COMMIT ENTITIES only from the outermost consumer; never COMMIT WORK in a business object.

Statements by phase in a behaviour implementation: every phase - EML and reads, never dynpro statements, WRITE, SUBMIT, CALL TRANSACTION, classic transactional RFC, COMMIT or ROLLBACK; interaction - buffer changes only, no database write, update task, background unit or event; late save - database writes, update task, background unit, events, but no synchronous or asynchronous RFC and no commit.
Outside RAP the update is always local: COMMIT WORK behaves like the waiting form. Plain classes set the phase with the transaction-phase class (7.58).

## 4. Per target
| Target | Notes |
|---|---|
| Public Cloud / BTP | everything above is enforced; Coreloom refuses objects whose card says not released; no classic helper route |
| S/4HANA 2023 on-premise, cloud-language package | enforced inside that package; the released list is the on-premise list of the system's feature pack - smaller than the cloud list |
| S/4HANA on-premise, Standard ABAP | not enforced; still prefer released objects - the clean-core level of the plan depends on it |

Project setup on-premise: cloud-language code in its own package (ideally its own software component); tier-2 wrappers in a separate Standard ABAP package; check variant for cloud development on the cloud package plus the system's default variant on the wrappers.

## 5. Closing checklist
- [ ] language version of the target package read, not assumed
- [ ] every SAP object used has release state "released" on this system (or the gap is on the plan)
- [ ] no classic UI, file, GUI or job technique; replacements from section 2 verified by card
- [ ] no COMMIT WORK; phases respected
