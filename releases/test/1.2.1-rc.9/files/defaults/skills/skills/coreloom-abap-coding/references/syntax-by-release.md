# ABAP syntax and semantics by release (reference of coreloom-abap-coding)

Status of each row: **proven** = Coreloom or its owner saw it activate (or be refused) on S/4HANA 2023, SAP_BASIS 7.58; **doc** = stated in SAP's ABAP keyword documentation or release news, not run by Coreloom on that release; **unverified** = from memory.
The proof is always the connected system: SAP's syntax check at that release. A row tells you what to expect, not what is true there.
Product to SAP_BASIS and the ECC / S/4HANA differences: `coreloom-release-gate/references/release-matrix.md` (not repeated here).

## 1. What you may write at each level
| Level | You may use | You may not use yet (write this instead) | Status |
|---|---|---|---|
| 7.31 (ECC EHP6) | string templates, string functions, chained method calls, secondary table keys, pragmas, class-based exceptions, ABAP Unit | inline declarations, constructor expressions, table expressions, host variables with @, comma lists in SQL (DATA + CREATE OBJECT, READ TABLE, classic SQL with INTO before FROM allowed) | doc |
| 7.40 SP02 | DATA( ), FIELD-SYMBOL( ), NEW, VALUE, REF, CONV, CAST, COND, SWITCH, EXACT, table expressions, the predicate function for line existence | SQL with @ and commas (SP05), REDUCE / FILTER (SP08) | doc |
| 7.40 SP05 | SQL host variables with @, comma field lists, SQL expressions and CASE, CORRESPONDING operator, LET, FOR over a table, DDL-based CDS views, AMDP | inline @DATA( ) as SQL target, REDUCE, FILTER, GROUP BY in LOOP (SP08) | doc |
| 7.40 SP08 | REDUCE, FILTER, BASE, FOR with UNTIL / WHILE, LOOP AT ... GROUP BY, the XSD boolean function, inline SQL targets, CDS views with parameters; test double framework for interfaces from SP09 | UNION, host expressions, table functions (7.50) | doc |
| 7.50 (ECC EHP8, S/4HANA 1511) | SQL UNION, host expressions @( ), IS INSTANCE OF, CASE TYPE OF, INT8, CDS table functions, access controls, test seams | enumerations, WITH (7.51), FROM @itab (7.52), RAISE EXCEPTION NEW (7.52) | doc |
| 7.51 | enumerated types, common table expressions (WITH), CROSS JOIN, metadata extensions | FROM @itab | doc |
| 7.52 | internal table as SQL data source (FROM @itab), SQL test double environment, privileged access per entity, RAISE EXCEPTION NEW | window functions, calculation assignments (7.54) | doc |
| 7.54 (S/4HANA 1909) | first RAP (behaviour definitions, EML), calculation assignments (+=), SQL window functions, the UTC long time stamp type | view entities, strict behaviour definitions, draft (7.55 or later) | doc; RAP feature set of 1909 unverified |
| 7.55 / 7.56 (2020 / 2021) | CDS view entities, strict mode and draft in RAP, PCRE regex (POSIX form obsolete) | FINAL( ), STEP, ELSE UNASSIGN (7.57) | unverified per feature: check the keyword on the system |
| 7.57 (2022) | FINAL( ) immutable inline declaration, LOOP / FOR ... STEP, ASSIGN ... ELSE UNASSIGN, dynamic component access struc-(name); classic DDIC-based CDS view declared obsolete | CORRESPONDING ... DEFAULT, RETURN with expression (7.58) | doc |
| 7.58 (2023) | new: CORRESPONDING with DEFAULT, RETURN expr in functional methods, SQL cardinality on joins, statement-level PRIVILEGED ACCESS, RAP side effects. RAP features and their first release: `rap-services-errors.md` section 2 (not repeated here) | everything in section 2 | proven |

## 2. Newer than 7.58: never on S/4HANA 2023 (proven or doc, owner-checked against the 7.58 documentation)
- SQL: MERGE; GREATEST / LEAST; analytical scalar functions (logarithm, power); fully dynamic SELECT clauses other than INTO; positional ORDER BY (a number is read as an alias name).
- Internal tables: READ TABLE ... WHERE (use LOOP ... WHERE with EXIT, or a sorted key); DELETE DUPLICATES without sorting; dictionary table types with an empty key; TYPE ANY STRUCTURE.
- RAP: default function on action parameters (proven: activation error); formal auxiliary class in a behaviour definition; collaborative draft; change documents in the behaviour definition; global side effects; READ with changes.
- Other: CALL TRANSFORMATION with a JSON source or result addition; ABAP Doc on inline declarations; AMDP test methods; the CSV factory class; weak object references.
- Available on 7.58 although often listed as newer: late numbering in managed draft objects, instance-bound factory actions.
Rule: a sample or article using something you cannot place in this file is treated as newer until the system's syntax check says otherwise.

## 3. Writing the older form (downgrade pairs)
| Modern (7.40+) | Older form |
|---|---|
| DATA(x) = ... / inline SQL target | DATA x TYPE ... declared first, typed from the dictionary |
| NEW zcl( ) | CREATE OBJECT lo TYPE zcl |
| VALUE #( ( ... ) ) | CLEAR + APPEND per row |
| itab[ key = v ] | READ TABLE itab WITH KEY ... + sy-subrc check |
| line existence function | READ TABLE ... TRANSPORTING NO FIELDS + sy-subrc |
| CORRESPONDING #( ) | MOVE-CORRESPONDING |
| COND / SWITCH | IF / CASE |
| REDUCE / FOR | LOOP with a helper variable |
| string template with ALPHA | the conversion exit function modules |
| SELECT a, b FROM t WHERE x = @v INTO TABLE @lt | SELECT a b FROM t INTO TABLE lt WHERE x = v |
| FROM @itab join | FOR ALL ENTRIES with the full guard set |
| RAISE EXCEPTION NEW zcx( ) | RAISE EXCEPTION TYPE zcx EXPORTING ... |
| CDS view entity | classic DDL view with an SQL view name (7.40 SP05 to 7.56 only) |
Do not mix: one source is written in one style. A changed old program keeps its style inside the unit you touch unless the change is the modernisation.

## 4. Semantics that compile and then misbehave (every release unless marked)
1. CORRESPONDING #( ) without BASE clears the target fields that have no match.
2. An inline declaration from a packed calculation takes the type of the expression: decimals can be lost. Declare the target for money and quantities.
3. A failed dynamic ASSIGN leaves the field symbol on its old data (before 7.57 there is no ELSE UNASSIGN): unassign first, check sy-subrc after.
4. FOR ALL ENTRIES with an empty driver, and IN with an empty range, read everything. NOT IN with an empty range reads nothing.
5. READ TABLE ... INTO a field symbol's line overwrites the line the symbol points to.
6. String functions on fixed-length character fields keep trailing blanks; templates do not. CONDENSE removes blanks only - never CR, LF or tab.
7. A message variable holds 50 characters, a message short text 73. A number converted straight into a message variable is right-aligned in 50 characters: convert through a template first.
8. PCRE in ABAP is compiled in extended mode: a literal hash is escaped, a literal blank outside a character class is written as its hex escape.
9. A test class without a risk level counts as critical and may be skipped by the system's settings: the code then looks tested and is not.
10. DELETE ADJACENT DUPLICATES and BINARY SEARCH work only on sorted data; HANA returns rows in no fixed order.
11. Fields with a conversion exit (unit, material, ALPHA) hold the internal value; ALV and the UI convert on output. Storing the external value converts twice.
12. Inactive versions survive a failed activation: the next change must activate them too, and tools compare against the active version.

## 5. Sources
SAP ABAP keyword documentation and release news per release on help.sap.com (ABAP - Release News; pages are not machine-readable for Coreloom, so rows are marked doc, not proven).
Checked against public copies of the release news on 2026-11-12: the 8-byte integer type is new in 7.50 ("Changes in Release 7.50 - data types"); CALL TRANSACTION ... WITH AUTHORITY-CHECK raises a catchable authorization exception (7.40 and 7.54 pages); CLASS ... DEFINITION DEFERRED takes only the addition PUBLIC (7.54 page).
ABAP SQL test double framework: https://help.sap.com/docs/abap-cloud/abap-development-tools-user-guide/abap-sql-test-double-framework
