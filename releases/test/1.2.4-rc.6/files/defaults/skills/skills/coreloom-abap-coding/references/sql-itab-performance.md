# ABAP SQL, internal tables and performance at real volume (reference of coreloom-abap-coding)

Status: rules are release-independent unless a release is named; "from 7.xx" rows are doc (SAP keyword documentation), the 7.58 behaviour is proven. Volume is always judged against the row counts of this client (`test_sql_select` for a count, the knowledge store), never against the development client's few rows.

## 1. Push work to the database (HANA or not)
| Instead of | Write |
|---|---|
| LOOP and add up | SUM / COUNT / MIN / MAX with GROUP BY in the SELECT |
| SELECT in a loop, or one SELECT per header | one SELECT with a join, or the driver as data source (FROM @itab, from 7.52), or FOR ALL ENTRIES with its guard set |
| read all, then delete what is not needed | the condition in WHERE; HAVING for conditions on aggregates |
| a second SELECT for texts | join the text table with the language in the ON condition, or a CDS association |
| several reports repeating one join | one CDS view (reuse first: an existing view that covers the data is joined, not rebuilt) |
| ABAP logic over millions of rows that SQL cannot express | a table function with AMDP - last resort, justified in the plan (`cds-dcl-amdp.md`) |
What stays in ABAP: buffered customizing reads, calls of function modules per distinct key (cached in a hashed table), anything that needs an authority check per row.

## 2. SELECT rules
- Field list in the order used; target typed from the fields (inline target from 7.40 SP08) - never INTO CORRESPONDING FIELDS of a wide structure for a narrow read.
- WHERE on the leading key or an index. Avoid as the only restriction: NOT, inequality, LIKE with a leading wildcard. Large document tables (accounting, material documents, purchasing and sales items) never without document key, date or organisational restriction.
- Empty select-options and ranges are checked before the SELECT; an empty range in IN restricts nothing.
- Existence check: SELECT SINGLE @abap_true ... INTO @DATA(found) with the full key, or UP TO 1 ROWS - never COUNT(*) over the table.
- Aggregates into a table need an alias per aggregate. Duplicate-key probe: SELECT 1 AS cnt ... GROUP BY key HAVING COUNT(*) > 1 ... UP TO 1 ROWS.
- Client: never specify it by hand in ABAP SQL on client-dependent tables; USING CLIENT only where cross-client reading is the requirement and authorised.
- Strict mode: once one new-syntax element is used (@, commas), the whole statement follows it - INTO last, every host variable escaped.
- CDS views with access control filter rows silently: an empty result may be an authorization, not data. Privileged access is a design decision written in the plan, never a repair.

## 3. FOR ALL ENTRIES (when a join is not possible; worked example with the alternatives: `sql-for-all-entries.md`)
1. IF driver IS NOT INITIAL - enclosing the SELECT.
2. Driver sorted and de-duplicated on the compared fields.
3. Field list contains the full primary key (duplicates are removed from the result otherwise).
4. Compared columns have the same type and length as the database columns.
5. No ORDER BY except PRIMARY KEY; SORT the result if order matters.
6. Driver size bounded (thousands, not millions): otherwise a join or a temporary table.

## 4. Writes
- Only own tables; SAP data through released objects or BAPIs (`api-luw.md`).
- Array forms: INSERT / UPDATE / MODIFY / DELETE ... FROM TABLE. Afterwards sy-subrc and sy-dbcnt against the line count; a duplicate key in an array insert raises the SQL exception and keeps earlier rows until rollback.
- UPDATE ... SET with a full-key WHERE for single fields; MODIFY only when insert-or-update is really meant.
- Lock before read-for-update (enqueue function of a lock object), release in every exit path; in RAP the framework locks.
- Log rows are collected and written once per user action.

## 5. Internal tables
| Need | Table kind |
|---|---|
| append and process in order, index access | STANDARD, empty key (default key only for elementary lines that get sorted, and for TABLES parameters) |
| many key reads, key unique | HASHED with that key |
| key reads and ranges, or sorted processing | SORTED (unique or not) |
| a second access path on one table | secondary sorted key + USING KEY |
- READ / table expressions in a loop only against sorted or hashed access. A read on a sorted table must use a left-aligned part of its key; on a hashed table the whole key.
- Nested loops: inner LOOP ... WHERE on a sorted key (optimised for equality from the first key field; more operators from 7.58).
- LOOP ... ASSIGNING or REFERENCE INTO for rows that are changed or wide; INTO copies.
- A table expression for a missing line raises an exception: use OPTIONAL / DEFAULT or check existence first. READ TABLE sets sy-subrc instead.
- COLLECT only into hashed or sorted-unique tables. DELETE inside the loop over the same table by condition after the loop.
- Building big strings: join a table of strings once, not && in a loop.
- Parallel processing (parallel worker classes, asynchronous RFC): no database writes inside the tasks, bounded task count, results merged by the caller.

## 6. Closing checklist (volume: state it in the plan's reason)
- [ ] expected rows at production volume named for every SELECT and loop over database data
- [ ] no statement whose cost grows with rows x rows
- [ ] every read inside a loop is keyed; every per-row call is cached by distinct input
- [ ] dialog step stays interactive at that volume, or the work is a background job with paging / packages
- [ ] OData: filtering, sorting and paging happen in the database, not after reading everything
