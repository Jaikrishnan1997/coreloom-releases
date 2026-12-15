# Clean ABAP and object design: classes, methods, exceptions, authorization, BAdIs (reference of coreloom-abap-coding)

Status: style rules follow SAP's public Clean ABAP guide as applied by the owner on S/4HANA 2023 (proven there under ATC DEFAULT); class availability per release is doc or unverified as marked. Where the guide and the connected system's existing code disagree, the system's convention wins inside the object you touch.

## 1. Conventions decided for this pack
| Topic | Rule |
|---|---|
| Prefixes | keep the system's prefix style (local lv_ / lt_ / ls_ / lo_, importing iv_ / it_ / is_ / io_, returning rv_ / rt_ / rs_ / ro_, members mv_ / mt_ / mo_, constants c_); never two styles in one object |
| Names | by meaning (overdue deliveries, not data / info / flag / tmp); plural for tables; one verb per concept (read for database access everywhere); nouns for classes, verbs for methods; never a method named like a built-in function |
| Literals | user text is a text symbol or a message; technical strings are string literals with the no-text pragma when flagged; no magic values - a constant named by meaning, related constants grouped in one structure |
| Line length | write to 120; the hard limit stays 255 |
| Booleans | the ABAP Boolean type, compared with its true / false constants; computed with the XSD Boolean function; a status that may get a third state is an enumeration or code from the start |
| Comments | why, never what; no commented-out code, no change markers, no banner sections; ABAP Doc on public interfaces only, directly before one declaration |
| Formatting | pretty printer with the system's settings; one statement per line; in a foreign object format only the changed lines |

## 2. Classes
- Global class by default; a local class only for a helper private to one object. Logic used by more than one report or service is a global class.
- FINAL unless designed for inheritance; members private by default; composition before inheritance. CREATE PRIVATE classes are FINAL.
- Every public instance method sits in an interface; callers and tests hold interface references. The interface is general, each implementation specific; a double is another implementation.
- No static classes for logic (they cannot be replaced in a test). Static only for factories and stateless utilities.
- Stateless and stateful never mixed: a calculator has no attributes besides its collaborators; a buffer keeps state on purpose and has a reset.
- A static cache or singleton lives per internal session (a submitted report, an RFC, a background unit each get their own) and never holds user-dependent data.
- Constructor in the public section of a global class even when creation is private. Several named factory methods instead of one constructor with many optional parameters. The subclass constructor calls the super constructor first; a superclass constructor never reaches a redefinition.
- Procedural shells stay thin: a function module, a report event, a BAdI method creates the class and delegates.

## 3. Methods
- One thing, one level of abstraction, ideally under 20 statements; a set-based handler (one read, one database read, one loop) may need a few more - never by doing two jobs. Fail fast: validate before expensive reads.
- Fewer than three importing parameters (bundle into a structure); no optional parameters to switch behaviour and no Boolean switch parameter - split the method; no PREFERRED PARAMETER.
- One output: RETURNING. Never RETURNING together with EXPORTING or CHANGING; several values that belong together are one returned structure. CHANGING only to update something that is already filled.
- EXPORTING parameters passed by reference are cleared (or fully overwritten) first - but not when the same variable may be passed as input.
- Leave with RETURN. CHECK only as the first statement; inside a loop write IF ... CONTINUE.
- Returning "nothing" silently is a decision: return a meaningful value or raise.
- Loop targets: field symbol to change rows or read wide rows; reference when it must outlive the loop; work area for a copy.

## 4. Exceptions
| Category | Use for | Caller |
|---|---|---|
| static check | expected and handleable: bad input, missing master data, failed remote call | must catch or declare - ATC rates a miss very high, at runtime it becomes the no-handler exception |
| dynamic check | a precondition the caller fully controls | checked only when raised |
| no check | corrupt customizing, impossible state | caught only at a technical boundary |
- One exception class per component, texts as messages of one message class, distinguished by message number; a subclass only when a caller must catch that case differently. Optional abstract base per application.
- Implement the dynamic T100 message interface: RAISE EXCEPTION TYPE ... MESSAGE ... WITH fills the variables; or own text-id constants plus typed read-only attributes (the constant's attribute slot holds the attribute NAME in upper case). MESSAGE and a text id never together.
- RAISE EXCEPTION NEW (7.52) for plain raises; the TYPE form when a message is passed.
- Classic function-module exceptions become class-based at once: return code checked, then RAISE EXCEPTION TYPE ... USING MESSAGE. A BAPI return row of type E / A / X becomes RAISE EXCEPTION TYPE ... MESSAGE ID ... NUMBER ... WITH its four variables.
- Wrap foreign exceptions at the component boundary with previous set; never put SAP's technical exception classes into your own signatures; never raise an SAP class as your business error.
- Catch where something can be done. Catching the root class only at a technical boundary (report event, RFC or parallel task entry, HTTP handler, a BAdI the framework calls) and then log or show it. Re-raising a caught object loses its source position: raise a new one with previous.
- No RAISING on static constructors and event handlers; exceptions do not cross SUBMIT or CALL TRANSACTION.
- Exceptions are for errors: an expected "not found" is a return value.
- RETRY repeats the whole TRY block: remove the cause first. CLEANUP must handle its own exceptions.
- Programming errors and impossible states: an assertion or RAISE SHORTDUMP (7.53) - it rolls back.

## 5. Authorization checks in code
- ABAP SQL checks nothing on tables. Every report or API that reads business data checks explicitly, or reads a view that has an access control (`cds-dcl-amdp.md`).
- Check on the organisational level the data belongs to (plant, company code, sales area) with the activity performed (display 03, change 02, create 01, delete 06). Object and field names are read from the system, never guessed.
- Check BEFORE reading: build the list of allowed organisational units (one check per unit, buffered in a hashed table for the run - never in a static attribute across users), restrict the selection to it, tell the user what was skipped. This also closes the "empty selection reads everything" hole.
- Return code 0 is allowed; anything else is not. Do not branch business logic on the individual codes.
- CALL TRANSACTION always WITH AUTHORITY-CHECK; a dynamic transaction start goes through the transaction authority function.
- In an update module the authority check does nothing (always 0): check in the dialog part before registering.
- Own data: an own authorization object with the activity and the organisational field; never user names or role names in code.

## 6. BAdIs
- Call: GET BADI once outside loops, CALL BADI inside. The old exit-handler class is an ATC finding. Filters are mandatory when the BAdI has them and forbidden when not; a context-dependent BAdI needs the context.
- Multiple-use BAdIs: importing and changing parameters only; no implementation is fine. Single-use: exactly one implementation - give an own BAdI a fallback class so the call never fails.
- Implementation class: FINAL, stateless, no COMMIT or ROLLBACK, no dialog where the BAdI can run in background, only the declared exceptions.
- Own extensibility: an enhancement spot with a filtered BAdI instead of a hard-coded CASE when other packages must plug in variants.
- A released BAdI (release contract for extension) before any implicit enhancement or modification (`coreloom-clean-core-verdict`).

## 7. Released helper classes (check each on the system; availability below 7.58 unverified)
| Need | Class family | Note |
|---|---|---|
| user, language, user time zone, UTC date / time | context information | date and time are UTC |
| UUID | system UUID | raises its own exception |
| application log | BALI log, setters, database writer | add items in bulk, save once; a logging failure never breaks the business process |
| number range | number range runtime | check the return code for the warning level |
| phases outside RAP (modify / save) | transaction-phase class | new in 7.58 |
| background work after commit | background processing framework | initial version on 2023 - confirm the classes and the inbound destination exist |
| parallel work | parallel-processing class | serialisable workers, no database writes in tasks, bounded task count |
| message from exception / exception to message variables | message helper | |
| exact arithmetic, table compare | big integer, rational, diff | new in 7.58 |

## 8. Dictionary facts that cause errors (`coreloom-ddic-build` owns the build rules)
- Names, lengths (table name 16, field name 30 on 7.40 and later) and reserved words: one home, coreloom-ddic-build/references/ddic-reference.md sections 3 and 4.
- Amount and quantity fields need their reference annotation naming table.field; odd lengths for packed, amount and quantity types.
- Technical settings are a separate object, activated and transported separately - a table without them fails the ATC dictionary check. They are not in the table source: the plan gives them as `technicalSettings` of the table.
- Enhancement category never "not classified" for new or changed objects.
- Renaming a field that holds data is delete + add: the data is lost. Adding or removing an include with a suffix is an incompatible change.
- Foreign keys and domain fixed values are checked on screens only, never by ABAP SQL: code validates.
- Transactional and RAP tables: buffering not allowed. Logged tables block INSERT from a subquery.
- New date and time fields use the real date / time types where the release has them; time stamps the UTC long type.

## 9. Closing checklist
- [ ] one naming style; names say what things mean; no magic literals
- [ ] public methods in an interface; class FINAL; dependencies with side effects injected through the constructor
- [ ] one output per method; no switch parameters; under 20 statements or a reason
- [ ] every checked exception caught or declared; one exception class per component with message texts; previous kept
- [ ] no empty CATCH; root-class catch only at a boundary, with a log
- [ ] authority checked before the read on the right organisational level; nothing cached across users
- [ ] BAdI calls and implementations follow section 6
