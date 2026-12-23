# Finding and implementing classic enhancements (reference of coreloom-abap-onprem)

Status: restated from SAP's ABAP Development wiki review (29 Nov 2026), own wording; rows marked "check" are unproven live. Read when a requirement hooks into a standard transaction (SAP GUI) and no released extension point covers it. Levels and the order of techniques: `coreloom-clean-core-verdict`; BAdI call and class rules: `coreloom-abap-coding/references/clean-design.md` section 6.

## 1. Recognise the hook in the source
| Kind | What the standard code contains | Where it is registered | Implement in |
|---|---|---|---|
| kernel BAdI | `GET BADI` / `CALL BADI` on an enhancement spot | enhancement spot (SE18 / ADT) | SE19 / ADT enhancement implementation |
| classic BAdI | `CL_EXITHANDLER=>GET_INSTANCE` with interface `IF_EX_<badi>` | SE18 definition (TADIR object SXSD; SXS_ATTR, SXC_EXIT) | SE19, class implements `IF_EX_<badi>` |
| customer exit | `CALL CUSTOMER-FUNCTION 'nnn'` | SMOD enhancement (MODSAP, texts MODSAPT), project in MODACT | CMOD project; code in the ZX include |
| user exit (mostly SD) | `PERFORM userexit_...` in a ...FZZ / ...ZZ include | IMG "System Modifications" per component | the SAP include itself: a modification with access key |
| BTE (FI and some LO) | `OPEN_FI_PERFORM_<event>_E` or `_P`, `OUTBOUND_CALL_<event>` | FIBF (tables TBE01T, TPS01T, TBE34) | Z copy of the sample function module, registered in FIBF |
| VOFM routine (SD) | numbered FORM in a generated routine pool (e.g. `KOBED_<nnn>`) | VOFM, assigned in the pricing / output procedure | VOFM, number 600-999 |
| explicit option | `ENHANCEMENT-POINT` / `ENHANCEMENT-SECTION` | enhancement spot | enhancement implementation (spiral icon) |
| implicit option | nothing visible: start / end of FORM, FM, method, include | always present | Edit > Enhancement Operations > Show Implicit Enhancement Options |

## 2. Finding the hook for a transaction
- Main program first: System > Status, or TSTC-PGMNA (parameter transactions point to another tcode). The package of that program (TADIR) is the search key for SE84 > Enhancements (customer exits, BAdI definitions, enhancement spots) and for the IMG entries of the component.
- Classic BAdIs at runtime: breakpoint in method GET_INSTANCE of CL_EXITHANDLER where it calls GET_CLASS_NAME_BY_INTERFACE; run the transaction, read EXIT_NAME each stop. Alternative: ST05 with buffer trace on, filter V_EXT_IMP and V_EXT_ACT.
- Kernel BAdIs at runtime: debugger breakpoint at statement `GET BADI` / `CALL BADI` (check the menu path on the debugger release); the BAdI name is in the statement.
- Customer exits: search the main program and its includes for `CALL CUSTOMER-FUNCTION`; the exit module is `EXIT_<program>_<nnn>`; SMOD finds the enhancement that owns it.
- Static scan scripts that read TSTC, TADIR, MODSAP and SXC_EXIT find only customer exits and classic BAdIs; they miss kernel BAdIs, enhancement spots and BTEs. In Coreloom use `sap_enhancement_options` and where-used on the spot instead of writing such a scanner.
- A hook called in a subscreen or a called function group lives in that program, not the main one: check the program shown in System > Status on the screen where the field is.
- No hook fires in the right place: that is a gap. Say so (verdict CC5) before proposing an implicit enhancement.

## 3. BAdI implementation traps (classic and kernel)
- "My code does not run": SE18 > Implementation > Display lists every implementation; an inactive one does not run, and a single-use BAdI runs only one active implementation per filter value.
- Filter-dependent BAdI: one implementation per filter value (classic filter = a data element, or a structure for several values; every method gets the filter as an importing parameter). Implement for the value you need, not a CASE over all values in one class.
- Most PROCESS / CHECK style methods are called many times per transaction (every Enter, every item). Make the logic idempotent: derive from the current data each time; do not count calls or rely on "first call".
- Do not decide by `sy-tcode`, `sy-ucomm` or SET / GET PARAMETER IDs: the same BAdI runs from Fiori apps, BAPIs and batch input, where these are empty or different. Use the transaction type or mode the interface gives (check its methods).
- Reading the caller's variables with `ASSIGN ('(PROGRAM)FIELD')` or SAP local classes: same verdict as in `coreloom-abap-coding/references/classic-patterns.md` section 1; look for a changing parameter or a getter first.
- A changed BAdI interface (own definitions) invalidates every implementation: add new optional parameters or a new method, never change existing ones.

## 4. Purchasing BAdIs (ME21N / ME51N): method roles
| Need | Method of ME_PROCESS_PO_CUST (PO) | Note |
|---|---|---|
| default or derive item / header fields | PROCESS_HEADER, PROCESS_ITEM, PROCESS_SCHEDULE, PROCESS_ACCOUNT | read with get_data, change with set_data on the passed object |
| block save with a message | CHECK | set the failed flag (CH_FAILED) and add the message through the BAdI message handling (check the interface); never a raised MESSAGE E |
| store own data with the PO | POST | write the Z table with an update-task function module so it commits with the PO; no COMMIT WORK |
| reset own buffers | CLOSE | also runs on display and cancel: never save here |
| field status | FIELDSELECTION_HEADER / _ITEM | display and input logic only |
- Requisitions (ME51N / ME52N) use ME_PROCESS_REQ_CUST with the same roles; header long text can be set through the header object's long-text interface (text object EBANH, check the text ID in customizing).
- Fiori purchasing apps and the released purchase order API do not call all of these the same way: check which hook the target app uses before relying on one.

## 5. Customer exits (SMOD / CMOD)
- Code runs only when the enhancement is assigned to a CMOD project and the project is active. One enhancement can belong to one project only: before creating a project, find the existing one (MODACT).
- Components: function exit (code in the ZX include of the exit FM, signature fixed by SAP), screen exit (customer subscreen in a fixed subscreen area, with PBO / PAI exit FMs to pass data in and out), menu exit (+ function codes), and table includes (CI_ / ZZ fields).
- Customer include on a large table (for example CI_AUFK on AUFK): add all fields in one change, because each activation converts the table and takes time.
- Data flow in a screen exit: PBO exit copies the document values to the subscreen fields, PAI exit copies them back; without the PAI part the entry is lost.

## 6. User exits, VOFM routines (SD)
- User exits are FORMs in SAP includes (MV45AFZZ and the like): changing them is a modification (access key, SPAU on every upgrade). Use them only when no BAdI or customer exit exists for that step.
- VOFM routines (requirements, formulas, copy control): customer numbers 600-999, SAP owns the rest. A requirement routine ends with sy-subrc = 0 for "condition applies" and 4 for "skip"; start from 4 and set 0 only when the check passes.
- Communication structures: pricing works on KOMK (header) and KOMP (item); output requirements on KOMKBV* / KOMPBV* per application. Read only these, not database tables of the document being created.
- New or changed routines must be activated and generated before they run (check report RV80HGEN after transport).
- Output control on S/4HANA 2023: for documents moved to output management (BRF+), VOFM output requirements are not used; check which output framework the document type uses first.

## 7. Enhancement framework (explicit and implicit)
- Explicit point = adds code; explicit section = replaces the enclosed SAP code, one active implementation per section. In SAP programs only existing points / sections can be used; in own Z programs define your own spot instead of a CASE.
- Implicit options: start and end of FORMs, function modules and methods, end of includes and reports, end of class visibility sections; class methods also get pre-, post- and overwrite-exits (one active overwrite per method).
- Function module interface: only optional parameters can be added (Enhance Interface); never copy a standard FM to Z to change it.
- Pre-exit: check / prepare inputs; post-exit: change exporting / changing results; overwrite: replaces the method and takes over every later SAP correction yourself, so avoid it.
- All of section 7 is level D (`coreloom-clean-core-verdict`). Keep the code a single call of a Z class method, guarded by a condition that can be switched off (customizing entry), never by sy-uname.
- Post-exit creation can fail on classes with old local type definitions; convert them with the class utilities first (check).

## 8. Business Transaction Events (FIBF)
- Publish and subscribe (P/S) interfaces inform only (no changing parameters); process interfaces may change data and one active module per event and country / application decides.
- Steps: copy SAMPLE_INTERFACE_<event> (P/S) or SAMPLE_PROCESS_<event> (process) to a Z FM with the same signature, create a customer product in FIBF and mark it active, register the FM for the event under that product. Debug at OPEN_FI_PERFORM_<event>_E / _P.
- Examples: 00001030 (choose dunning form), 00001040 (dunning by mail: correspondence medium and address), 00001060 (dunning flags). Outbound master-data IDocs can be suppressed in a P/S event per message type by raising the module's ERROR exception; read segments by their structures, not by offsets.
- Customer / vendor keys in dunning BTEs are FI keys: on S/4HANA the business partner key can differ (CVI mapping); map, do not assume equality.

## 9. Do not use for new work
- Field exits (FIELD_EXIT_<data element>, RSMODPRF) (ECC, obsolete): use a BAdI or a validation.
- Session-manager hooks in PFCG (SSM_CUST), IS-Oil junction functions, copying GOS service classes: unsupported or niche; propose only with a written risk.
- Prefer customizing where it does the job: GGB0 / GGB1 (FI validation, substitution), SHD0 transaction variants (default, hide, display-only fields in SAP GUI; Fiori ignores them).

## 9a. Defining an own BAdI (own programs that others must extend)
Source: likweitan/abap-skills@36e4f66 skills/badi-enhancement (MIT), community, not SAP-verified; corrected (the upstream claimed new BAdIs are always multiple-use and put the not-implemented exception into the interface - both wrong).
- Objects: an enhancement spot (container), the BAdI definition inside it, the BAdI interface, optionally a fallback class. Kernel BAdI from NetWeaver 7.0 (SAP_BASIS 700; ADT or SE18); classic BAdI definitions are not created for new work.
- The BAdI interface includes the marker interface IF_BADI_INTERFACE (the tools add it); methods with importing / changing parameters, own exception classes only where the caller can react.
- Single-use or multiple-use is a property of the definition: multiple-use = every active implementation runs, so only importing and changing parameters (no returning / exporting results); single-use = exactly one implementation runs.
  A single-use BAdI without active implementation and without fallback class raises CX_BADI_NOT_IMPLEMENTED at GET BADI - give an own single-use BAdI a fallback class, or catch that exception at the call.
- Filters: defined on the BAdI (filter name and type); GET BADI ... FILTERS <name> = <value> selects the implementations; filter values are set per implementation. Use a filter instead of a CASE inside one implementation.
- Context (instance-bound BAdIs): only when the implementation must keep state per object; default is stateless (context-free).
- Call: GET BADI once outside loops, CALL BADI inside (`coreloom-abap-coding/references/clean-design.md` s6). Dynamic GET BADI / CALL BADI with names in variables only from an allow-list.
- Release for cloud or key-user use (release contract C0 on the definition) only when other software components must implement it; level of an own BAdI in own code is not a clean-core question.

## 9b. Replacing level-D enhancements (order of search)
Source: same upstream, checked against `coreloom-clean-core-verdict`.
| Existing | Replace by, in this order |
|---|---|
| modification of SAP code | released BAdI / extension point -> classic BAdI -> customer exit -> key-user extensibility (custom fields and logic) -> if none: an explicit enhancement whose only line calls an own BAdI (still D, documented) |
| implicit enhancement (start / end of FORM, function module, method; pre / post / overwrite exit) | released BAdI -> classic BAdI -> customer exit in the same step |
| explicit enhancement with inline business logic | move the logic into an own class behind an own BAdI; the enhancement keeps one GET BADI / CALL BADI |
| SAP note manual correction (modification) | keep until the support package delivers it, then reset it in SPAU |
Steps: find the hook that fires at the same moment (section 2, debugger), prove it receives the same data, move the logic unchanged (`coreloom-clean-refactor`), deactivate the old enhancement in the same plan, re-run the clean-core checks.

## 10. Closing checklist
- [ ] The hook was found on the system (debugger, SE84 or `sap_enhancement_options`), with its program and package, not taken from a list.
- [ ] The technique and its level are in the plan; a gap is stated before any implicit enhancement or user exit.
- [ ] The code is idempotent, uses no sy-tcode / sy-ucomm / parameter IDs and no COMMIT; own data is written in update task.
- [ ] For CMOD, BTE and VOFM: project / product active and routine generated in the target system after transport.
- [ ] Every object marked "check" was confirmed on the release.
