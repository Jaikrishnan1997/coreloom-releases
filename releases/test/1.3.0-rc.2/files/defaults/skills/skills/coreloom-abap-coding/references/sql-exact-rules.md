# ABAP SQL: exact rules, return codes and traps (reference of coreloom-abap-coding)

Status: taken from the owner's reading of the ABAP keyword documentation for 7.58 (doc); rows marked proven were seen on S/4HANA 2023. "from 7.xx" is the release whose strict mode a construct switches on (doc). Lower releases: the construct does not exist there - check `syntax-by-release.md` and SAP's syntax check.
Design-level rules (push-down, table kinds, FOR ALL ENTRIES guard set) are in `sql-itab-performance.md` and not repeated.

## 1. Clause order and strict mode
- Order: SELECT list FROM source (or FROM source FIELDS list), WHERE, GROUP BY, HAVING, ORDER BY, set operators, INTO, then the options (privileged access, UP TO, OFFSET, BYPASSING BUFFER, CONNECTION). INTO is the last clause of the query; with UNION it closes the whole statement.
- One modern element puts the whole statement under that release's strict check. The newest element decides.
| Strict level | Switched on by |
|---|---|
| 7.40 SP05 | host variables with @, comma lists, SQL expressions, a CDS entity as source |
| 7.40 SP08 | INTO at the end, LIKE / IN / NOT / OR in ON, expressions with aggregates, searched CASE |
| 7.50 | host expression on the right side, CDS entity and dictionary table in one statement |
| 7.51 | WITH, CROSS JOIN, type check of UP TO / PACKAGE SIZE |
| 7.52 | FROM @itab, FROM entity WITH PRIVILEGED ACCESS, path expression in FROM |
| 7.53 | IS INITIAL, hierarchy access, INSERT FROM a subquery |
| 7.54 | INTO ... NEW, USING CLIENTS, STRING_AGG, tuple IN with a value list, window functions |
| 7.55 | NULLS FIRST / LAST, tuple IN with a subquery, typed literals, set indicators on UPDATE |
| 7.56 | INTERSECT, EXCEPT |
| 7.58 | join cardinality (MANY TO ONE), cardinality in a path, statement-level PRIVILEGED ACCESS, SQL expression on the right side of a condition |
- Code that must also run on 2021 or ECC never contains a 7.58 row; on ECC 7.50 nothing below the 7.50 row.

## 2. SELECT list and targets
- An alias is needed for every expression, aggregate and path column that goes into an inline target, CORRESPONDING or ORDER BY. An alias is never an operand of another expression in the same list and never usable in GROUP BY.
- A literal, host variable or host expression in the list is an SQL expression: not allowed together with FOR ALL ENTRIES.
- INTO TABLE with an inline declaration always gives a standard table with an empty key. For lookups declare a typed sorted or hashed table and select into it.
- A table with a unique key that receives a duplicate row dumps (not catchable). An empty result clears the INTO TABLE target; APPENDING leaves it.
- Decimals: a packed column moved into an integer or a shorter packed target is CUT, not rounded - round in SQL or give the target the decimals.
- NULL (outer join, aggregate over nothing) arrives as the initial value. Where that difference matters use COALESCE or a null indicator structure (7.54).
- DISTINCT, GROUP BY, any join with a database table, subqueries and set operators bypass the table buffer.

- Allowed in: `SELECT *` nowhere in new code (field list); `WITH PRIVILEGED ACCESS` and `USING CLIENT` only where section 8 / 10 allow; `FOR UPDATE` only where the row is changed in the same unit of work.

## 3. SINGLE, UP TO, OFFSET, FOR UPDATE
- SINGLE: no ORDER BY, no UP TO, no FOR ALL ENTRIES, never in a subquery. Use it with the complete key; for "first of several" write ORDER BY + UP TO 1 ROWS.
- UP TO 0 as a literal is a syntax error; a variable holding 0 means no limit - guard it. OFFSET needs ORDER BY.
- FOR ALL ENTRIES with UP TO reads every hit into memory first.
- SELECT SINGLE ... FOR UPDATE needs the full key with equality; without it the result is empty with return code 8. FOR UPDATE NOWAIT (at the very end, 7.58 doc; other releases unverified) returns 6 when the row is locked. Business locks stay with enqueue objects.

## 4. WHERE and operands
- A host value must convert to the column type without loss, otherwise a catchable data error is raised at runtime (a 100-character field holding 15 characters against a 3-character column fails).
- An empty range in IN sends no condition (every row); more than a few thousand range lines fail on the database - use the internal table as a join source. An invalid SIGN / OPTION dumps.
- IS NULL is not IS INITIAL. Any comparison with NULL is unknown, and NOT of unknown is still unknown.
- Size comparisons on character columns depend on how the database stores blanks: compare by equality or on typed dates.
- Fields behind the first non-equality comparison cannot use the index.
- A scalar subquery that returns more than one row dumps. A subquery in the WHERE of UPDATE / DELETE cannot read the table being changed.
- ON conditions: no ranges, no subqueries, no client column. More than 49 joins is a syntax error.
- A declared join cardinality is a promise to the optimiser: a wrong MANY TO ONE changes results silently. Declare it only when ON covers the full key of the right side.
- GROUP BY: every non-aggregated column, spelled exactly as in the list; no aliases. With FOR ALL ENTRIES it has no effect.
- ORDER BY PRIMARY KEY: not with joins, subqueries, set operators or WITH. No positional ORDER BY on 7.58 (a number is read as an alias).
- Set operators: explicit columns, same count, same type and length per position; DISTINCT is the default, so write UNION ALL when duplicates are impossible.
- Window functions only in the SELECT list; to filter on one, wrap the query in WITH and filter outside. "Latest row per key" is a row number over a partition, not a correlated subquery.

## 5. SQL arithmetic and casts
- The slash operator works only for floating types. Integers and packed numbers: the division function with a decimals argument, or the integer division function. Integer overflow raises the SQL exception: cast to the 8-byte integer first.
- SQL modulo can be negative; ABAP MOD never is.
- AVG returns a floating type unless a result type is given: always give one.
- CAST: numeric to NUMC / date / time is not possible directly (go through character); character to the new date type goes through the classic date type; packed targets cut decimals; an invalid date in a cast to the new date type raises the SQL exception.
- CASE: all branches need one common type; without ELSE the result is NULL - write ELSE.

## 6. Writes: return code and row count
| Statement | Return code 0 | Return code 4 | Note |
|---|---|---|---|
| INSERT from a work area | inserted | duplicate key or unique index | |
| INSERT FROM TABLE | all inserted, OR the table was empty | only with ACCEPTING DUPLICATE KEYS: some skipped | without the addition a duplicate raises the SQL exception; earlier rows stay until ROLLBACK |
| INSERT FROM a subquery | inserted | nothing selected | a duplicate discards all rows; a NULL into a key column raises; a target with table logging dumps |
| UPDATE SET ... WHERE | at least one row | none | no WHERE = every row of the client |
| UPDATE FROM TABLE | all changed, OR the table was empty | NOT ALL changed - the others were | compare the row count with the line count |
| MODIFY FROM TABLE | all processed, OR empty | unique-index clash | avoid on tables with a unique secondary index: behaviour differs by database |
| DELETE ... WHERE | at least one row | none | |
| DELETE FROM TABLE | all found, OR empty | some keys missing | |
- An empty source table always returns 0: "0" never proves that rows were written. Check the row count against the number of lines.
- An atomic array insert catches the SQL exception and the caller rolls back; otherwise the rows before the duplicate stay.
- UPDATE from a work area or table overwrites EVERY non-key column: safe only under a lock. To change some columns use SET ... WHERE, or set indicators (7.55).
- SET: literal, host value, function, CAST, another column, and col = col + x / col - x. No general arithmetic or CASE (multiply inside a CAST - unverified). A column on the right holds its old value.
- Never name an internal table like a database table: DELETE FROM x and MODIFY x then address the internal table.
- Work areas for writes are typed with the table; the client field in them is ignored. Dates and times are validated by the new date / time column types - an invalid date raises.
- Mass delete in a job: in bounded packages (ORDER BY + UP TO n ROWS, from 7.51), one commit per package, never inside code that a RAP object or BAPI calls.

## 7. Locks, cursors, units of work
- Every write holds exclusive row locks until the database commit: write late, keep the block short, never loop over or fetch from the table you are changing.
- A cursor is closed by every commit or rollback after its first fetch (WITH HOLD survives only a native commit). For "read a package, post it, commit" use keyset paging: WHERE key > last key ORDER BY key UP TO n ROWS.
- At most 17 open cursors; always close them.
- A global temporary table must be emptied (DELETE without WHERE, or an explicit commit / rollback) before any implicit database commit (RFC, dialog step, WAIT, message): otherwise a dump.
- In an update module an authority check checks nothing (always 0), and a SELECT on a CDS entity with access control dumps: check authority in the dialog part.
- A log that must survive the business rollback is written through a service connection of the standard database with its own commit - a deliberate design, named in the plan.

## 8. Client and buffer
- The client is implicit. It never appears in WHERE or ON. USING CLIENT only for a real cross-client requirement (admin tools), and not on entities with access control. Native SQL and AMDP have NO implicit client: filter explicitly.
- CLIENT SPECIFIED on reads is obsolete and an error from the 7.54 strict level.
- What keeps the buffer: plain columns, full key with equality and AND (single-record), the full generic area (generic), simple functions (left, right, upper, lower, substring, concatenation, absolute, floor, ceiling), ORDER BY and a lone COUNT(*) from 7.57. Everything else bypasses it.
- UPDATE SET ... WHERE and DELETE ... WHERE on a buffered table invalidate the whole table buffer. Other application servers may read stale rows for about two minutes: never buffer data whose staleness breaks logic (prices, status, numbers). More than about 1 % writes: do not buffer. Tables written by AMDP or native SQL are never buffered.
- A buffered table (condition tables such as A003, customizing) is never read in a JOIN: ATC P2 "SELECT statements that bypass the table buffer - Buffered table ... in a JOIN" (proven live on 7.58). Read the buffered table alone (no ORDER BY - SORT in ABAP), then the second table by key or key range, and combine in ABAP (sorted table or BINARY SEARCH on the key-ordered result).
- Reading current data on purpose: BYPASSING BUFFER, written out.

## 9. Dynamic SQL
- Put NAMES of host variables into the dynamic condition, never values. Values that must be literals go through the quote method of the dynamic-programming check class (CL_ABAP_DYN_PRG); table names through its table-name check with the allowed packages; column and sort lists through its allow-list check.
- In a string condition everything after a double quote is ignored, in a table condition every row starting with an asterisk: an attacker can comment out the rest. Dynamic SET and HAVING need the same care.
- Catch the dynamic-SQL error class (syntax and semantics subclasses) and raise the own exception with it as previous. Limit the result size.
- Host expressions are not allowed inside dynamic parts.

## 10. Privileged access
FROM entity WITH PRIVILEGED ACCESS (7.52) switches off the access control of that one entity; the statement-level addition after INTO (7.58 only) switches off every role of the statement including path targets. Both are a design decision with a written reason: technical reads only. ABAP SQL never checks authorization by itself - without a role on the view, the code checks.

## 11. Closing checklist
- [ ] no construct above the strict level of the lowest release the code must run on
- [ ] every inline or CORRESPONDING target column has an alias; lookup targets are typed sorted / hashed tables
- [ ] decimals not cut; NULL handled where it differs from initial; ELSE in every CASE; AVG with a type
- [ ] array writes: result judged by row count against line count, never by return code 0
- [ ] UPDATE from a work area only under a lock; MODIFY FROM TABLE not on unique secondary indexes
- [ ] no cursor or SELECT loop across a commit; keyset paging for mass jobs; temporary tables emptied
- [ ] buffered tables read engine-simple; no silent bypass; no USING CLIENT / privileged access without a reason
- [ ] dynamic parts carry names not values and pass the check class
