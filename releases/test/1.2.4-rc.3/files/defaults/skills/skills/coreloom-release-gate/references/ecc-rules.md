# ECC 6.0 rules and lessons (reference of coreloom-release-gate)

Status: the lessons were proven by the owner on ECC 6.0 EHP8 (SAP_BASIS 7.50) in a vendor mass-change program; the general rules are doc. Coreloom itself has not written to an ECC system: every route is unproven there until its first test run passes (`coreloom-release-gate` section 7). Syntax by level: `coreloom-abap-coding/references/syntax-by-release.md`.

## 1. Do not carry S/4HANA rules to ECC
| Topic | ECC |
|---|---|
| partners | vendor and customer masters own the data (general, company-code and purchasing / sales views; address in the address table through the address number). No business partner as the leading object |
| development model | no RAP, no view entities, no cloud-language code, no release contracts; classic reports, dynpro, function modules, classic BAdIs and customer exits, Gateway-builder services where the Gateway component exists |
| CDS | classic DDL views with an SQL view name from 7.40 SP05; parameters and table functions need HANA; many systems run on another database - check it |
| SQL | no internal table as data source, no common table expressions on 7.50 and below (7.51), no typed literals; FOR ALL ENTRIES with its full guard set is the normal tool |
| test doubles | interface doubles from 7.40 SP09; SQL test environment only from 7.52: wrap database access in an injected class |
| clean core | no levels; the verdict is "modification-free and upgrade-safe": BAdI, enhancement point, customer exit, append - never a modification |
| UI | SAP GUI reports and dynpro are the norm; Fiori only with the front-end components installed and OData V2 |

## 2. Mass master-data APIs (proven with the vendor master API class)
- ONE object per call, then commit or roll back that object. Packing many objects into one call gives one error list without a per-object key: one bad object rolls back the package and the same message is logged against every object in it.
- Initialise the API before every object.
- Even a change of one flag runs the full central checks: an object with incomplete master data (for example no city in the current address version) fails with a required-field message. Pre-check those fields and report the objects for manual cleanup instead of sending them to the API.
- Check error types E, A and X in BOTH message tables the API returns (defective and correct).
- Commit with wait; read the saved value back from the table before logging success.
- If a second "update modules" call exists in the same class, check the change documents for duplicates before using both.

## 3. Mass-change programs that run in production
- A test-run checkbox, default ON, that lists the candidates and changes nothing.
- An authority check before the update with the object's real authorization object and activity (read from the system).
- Numeric selection parameters validated at the selection screen.
- Counts (done, errors, skipped) in the list header; one log per run.
- Packets with a commit per object or packet and a restart point; never one commit for everything, never a commit inside a loop over the same document.

## 4. What to read on the system before designing
Release and support package, database, Unicode; which add-ons exist (Gateway, UI); the route per object type (`chg_capabilities`); for each table and field the dictionary definition - lengths differ from S/4HANA (material number 18 characters); existing customer exits and BAdI implementations of the transaction (`sap_enhancement_options`, `tcode_logic`).

## 4a. 7.50 traps and tooling limits (community, not SAP-verified)
Source: dozimple-labs/sap-skills@600a8fd skills/abap-750-compatible (Apache-2.0), reported from real 7.50 systems by the upstream; Coreloom has not reproduced them - each is [check on the system] until a syntax check on the client's 7.50 confirms it. Syntax availability by release stays in `coreloom-abap-coding/references/syntax-by-release.md`.
- `boolc( )` returns a string (the syntax check warns); for an ABAP_BOOL result use `xsdbool( )`.
- Inline `@DATA( )` as target of a SELECT with a dynamic `FROM (name)`: declare the target first.
- FOR ALL ENTRIES together with GROUP BY or aggregates other than COUNT(*): rejected - group in ABAP after the read.
- `AVG( field AS <type> )` does not compile: SUM and COUNT, divide in ABAP.
- The time-stamp utility class subtracts in whole seconds: split integer and fraction parts for milliseconds.
- `RAISING cx_root` in a method signature is reported as an error by the upstream: declare the concrete exception classes (clean anyway).
- An ABAP Doc comment `"!` before a chained `TYPES:` statement gives a warning: separate statements.
- Generic data elements exist only for some lengths (for example CHAR30, CHAR128 but not every length): read the dictionary before typing with one, else `TYPE c LENGTH n`.
- ABAP Unit runs the active version: activate first, then test - a green run can hide an inactive version that does not activate.
- ADT coverage on 7.50: packages: ADT has a package wizard on 7.50 backends, SE21 still works [check on the system], database tables and domains in SE11 (ADT editors for them came later), the remote-enabled flag of a function module is an attribute in SE37 (not in the source), OData services through SEGW with the generated DPC_EXT / MPC_EXT classes edited as normal classes.
  Coreloom routes per object type come from `chg_capabilities`; where a route is missing, the step is a person's in the classic transaction.
- A class edited as one source in ADT: save definition and implementation together, or activation reports "implementation missing for method".
- Moving logic from SQL to ABAP (string, date, window functions not on 7.50) must give the same result: compare on test data when selection, grouping or joins change.

## 5. Closing checklist
- [ ] no S/4HANA-only object, statement or API in the design
- [ ] syntax level set from SAP_BASIS and the support package; older forms used
- [ ] mass API: one object per call, both message tables checked, read-back after commit
- [ ] production program: test run default on, authority check, counts, restart
- [ ] plan says "not yet proven on this release" and proves the route on a new object in the test package first

## Data model and process differences: how to check (from the skill, section 4)
Before naming any table, transaction or API in a design, check the row in the matrix and then the object itself (`sap_object_info`, `sap_read_definition`). The usual traps are section C of the matrix (business partner, material number length, MATDOC, ACDOCA, PRCD_ELEMENTS, status tables, credit and output management).
On ECC the answer is the classic object; on S/4HANA prefer the released successor (`clean_core_check`, `coreloom-clean-core-verdict`). A design that must run on both names both and says which system gets which.
