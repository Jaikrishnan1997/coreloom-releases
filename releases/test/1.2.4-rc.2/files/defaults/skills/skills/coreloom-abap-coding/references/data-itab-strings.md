# Data, conversions, internal tables, strings, dates (reference of coreloom-abap-coding)

Status: behaviour from the ABAP keyword documentation for 7.58 as read by the owner (doc); rows marked proven were seen on S/4HANA 2023. Release of each construct: `syntax-by-release.md`. Table-kind choice and volume rules: `sql-itab-performance.md`.

## 1. Conversions that surprise
| Case | What happens | Write |
|---|---|---|
| inline declaration from a packed expression | packed, 8 bytes, NO decimals | a typed target, or CONV with the decimal type |
| power operator | result is floating point | the integer power function |
| character to integer | rounds commercially; blank or empty gives 0 without an error | validate before converting |
| character to date | no validity check | check the date before using it |
| character to string | trailing blanks dropped | string literals (backquotes) where blanks count |
| integer to character | sign at the END; too short gives an asterisk | a template |
| packed to shorter packed in a structure move | only the length is compared - the decimal point shifts silently | move field by field |
| long time stamp to short | ROUNDS (can become the next second) | the truncating method of the time-stamp class |
| a failed conversion | target undefined | catch the conversion error, do not use the target |
| enumeration to character | gives the constant's NAME; CONV to the base type gives the value | decide which one the interface needs |
- CONV to a generic formal parameter derives: character-like to string, numeric to the 34-digit decimal float, packed to length 8 without decimals. Pass a typed value where decimals matter.
- EXACT raises when the value would be rounded or cut - use it for money conversions that must not lose anything.
- A cast of an initial data reference with dereferencing dumps; check the reference first.

## 2. CORRESPONDING, ASSIGN, field symbols
- CORRESPONDING #( source ) clears every target component without a match; BASE ( target ) keeps them (the same as MOVE-CORRESPONDING). BASE needs parentheses and does not set the type.
- MAPPING lists each target once; EXCEPT removes same-named components that do not convert. DEFAULT in a mapping is 7.58 only.
- The lookup form (CORRESPONDING ... FROM lookup USING ...) needs a sorted or hashed access to the lookup table.
- A dynamic ASSIGN, a component ASSIGN or an ASSIGN of a table expression that fails returns 4 (8 for the table expression) and the field symbol KEEPS its old target unless ELSE UNASSIGN (7.57) is written. Test the return code, not IS ASSIGNED.
- Writing a key field of a sorted or hashed table through a field symbol dumps.

## 3. Calculations
- Calculation type: any decimal float makes it decimal float; any floating operand or power makes it floating; any packed makes it packed; else integer. The result field takes part - except for an inline declaration.
- Floating point holds about 15 digits: never for money or quantities.
- Division rounds commercially; 0 / 0 is 0; x / 0 raises the zero-divide class. DIV and MOD: MOD is never negative in ABAP (in SQL it can be).
- The rounding function returns the 34-digit decimal float; choose the mode explicitly where half-even or down is needed.
- A template with DECIMALS above 14 for integer or packed dumps. CURRENCY in a template uses the currency's decimals and IGNORES the type's decimals.

## 4. Date, time, time zones
- sy-datum / sy-uzeit are in the system time zone; the context-information class returns UTC date and time. For a business date convert with the user's (or the plant's) time zone - decide and say which.
- Time stamps are UTC. Packed time stamps are plain numbers: arithmetic on them is nonsense - use the time-stamp class (add, subtract, convert).
- CONVERT TIME STAMP with an initial time zone means UTC, not the system zone; return code 8 = unknown zone, 12 = invalid value. CONVERT UTCLONG raises instead of setting a return code.
- The UTC long type (7.54) cannot be used in arithmetic: the add and difference functions; no month or year steps.
- The initial date 00000000 is invalid everywhere; an invalid date converted to an integer is 0.

## 5. Strings and templates
- Fixed-length fields ignore trailing blanks; strings keep them. A blank constant loses its blank in operand positions: use a string literal with one blank.
- A template closes on its line; expressions inside braces need blanks on both sides. Join long text with the ampersand operator between templates (no 255 limit for templates; literals joined with ampersand are limited to 255).
- ALPHA in a template with one embedded field assigned to a fixed-length target uses the TARGET length; with an expression it uses the operand length. Convert in a separate step when the lengths differ.
- A minus before a division inside a template is calculated as integer: convert to decimal float first.
- FIND / REPLACE with an empty search string and ALL OCCURRENCES raises the infinite-loop exception. The replace function with occurrence 0 replaces all.
- Substring functions raise the out-of-bounds exception for a wrong offset or length: check the length first.
- The escape function (formats for XML, HTML, URL, JSON, regex) for every value put into markup - never own replace chains.

## 6. Regular expressions (PCRE from 7.55; POSIX is obsolete and warned)
| Trap | Rule |
|---|---|
| blanks in the pattern are ignored (extended mode is on) | escape the blank, or switch extended mode off at the start of the pattern |
| the hash sign starts a comment | escape it |
| the dot does not match a line break | the single-line option |
| alternation is leftmost-first, not longest | order the alternatives |
| whole match in the replacement | dollar zero only |
| a real line feed inside a template used as pattern is ignored | write the escape sequence as text |
SQL and CDS regex functions use the database's engine, not the kernel's: test them separately. An invalid pattern at runtime raises the invalid-regex class.

## 7. Reading internal tables
- READ TABLE return codes: 0 found, 2 found but compared fields differ, 4 not found, 8 not found at the end of a binary search.
- READ TABLE ... WHERE does not exist on 7.58: LOOP ... WHERE with EXIT, or a key.
- WITH KEY converts the operands to the column type, WHERE compares by comparison rules: the two can give different hits for values of different length.
- BINARY SEARCH only on a standard table sorted by exactly those fields in that order - never after a text sort. Prefer a sorted table.
- A table expression that finds nothing raises the line-not-found exception, except inside VALUE / REF with OPTIONAL or DEFAULT, in ASSIGN, and in the existence and index functions. It does not set sy-tabix. Do not repeat the same table expression on one line in a loop: assign once.
- A standard table with an empty key read FROM a work area returns the first line.

## 8. Loops
- LOOP ... WHERE is optimised only on a sorted primary key (left-aligned), a hashed key (all fields, equality) or with USING KEY. A secondary key with a condition that cannot use it is a syntax error or exception. From 7.58 ranges and inequalities on the leading sorted-key fields are optimised too; on 7.56 and below only equality joined by AND.
- OR, a key field compared twice, and IN with a range are never key access. IN with an initial range is true for every line.
- A dynamic WHERE is not evaluated for an empty table: an invalid condition goes unnoticed until data exists - unit-test it with rows.
- Replacing the whole table inside its loop dumps; clearing the table a FOR iterates dumps.
- STEP (7.57) not with group-level processing; with WHERE only plus or minus 1.
- LOOP ... GROUP BY: the table must not change inside unless WITHOUT MEMBERS; aggregates are built with REDUCE over the group.
- A static WHERE inside FOR needs parentheses.
- FILTER needs a sorted or hashed key on the table (or USING KEY): on a plain standard table it is a syntax error.

## 9. Changing internal tables
| Operation | Duplicate or wrong order |
|---|---|
| INSERT one line, duplicate unique primary key | not inserted, return code 4 |
| INSERT / APPEND one line, duplicate unique secondary key | catchable duplicate-key exception |
| INSERT by index or LINES OF, duplicate unique key | dump |
| APPEND that breaks the order of a sorted table, or duplicates a unique primary key | dump |
| assignment of a table into a unique-key table with duplicates | dump |
- Non-unique secondary keys are updated lazily: a duplicate in a unique secondary key can surface later than the insert.
- SORT is not stable unless STABLE is written; not allowed on sorted tables. DELETE ADJACENT DUPLICATES needs the sort by the compared fields first.
- COLLECT: all non-key components numeric; only into hashed or unique sorted tables.
- MODIFY ... WHERE needs TRANSPORTING. DELETE on a standard table is linear and frees no memory.
- Secondary keys cost on every change: only for tables filled once and read often.

## 10. Exceptions worth knowing (catchable unless stated)
Conversion: no number, overflow, no date / time. EXACT: rounding, data loss. Cast: move-cast error. Arithmetic: overflow, zero divide. Table expression: line not found. Strings: range out of bounds, invalid regex, parameter value. Template: format error.
Not catchable: duplicate unique primary key on block or index insert, write to a key field of a sorted / hashed table, unsupported move between date and time, DECIMALS above 14.
An undeclared checked exception that leaves a procedure becomes the no-handler exception with the original as previous: fix the declaration, never catch the no-handler class.

## 11. Closing checklist
- [ ] money and quantity targets are typed (no inline packed result, no floating point)
- [ ] every CORRESPONDING decided: clear or keep (BASE)
- [ ] every dynamic ASSIGN tests the return code; every table expression has OPTIONAL / DEFAULT, an existence test, or a handler
- [ ] dates validated at the boundary; time zone of each business date decided
- [ ] patterns: blanks and hash escaped; a unit test shows ordinary text passes unchanged
- [ ] loops with WHERE use a key that is really optimised on this release
- [ ] no insert that can dump on a duplicate: unique tables filled from de-duplicated data
