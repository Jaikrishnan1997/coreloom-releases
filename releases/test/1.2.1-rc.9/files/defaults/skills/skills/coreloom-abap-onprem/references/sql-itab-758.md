# ABAP SQL, internal tables and messages on S/4HANA 2023: lessons (reference of coreloom-abap-onprem)

Read before writing or fixing a SELECT, an internal table, a CALL FUNCTION with tables, a message with variables or a regular expression. Exact rules per statement: the SQL references of `coreloom-abap-coding`.

## Rules
- Never guess a table type's key (sorted key reads need a left-aligned initial key part): look it up or copy to an own HASHED table.
- `SELECT SINGLE`/`UP TO 1 ROWS` on text/header tables: restrict the language (RANGE) and `ORDER BY`.
- Elementary-line tables that are sorted/de-duplicated: `WITH DEFAULT KEY`; typed `WITH EMPTY KEY` for inline results.
- CALL FUNCTION with `EXCEPTIONS`: always evaluate sy-subrc (also cleanup calls); without `EXCEPTIONS` never.
- No COMMIT WORK in BAdI/user exit/RAP handlers; RAP owns the LUW.
- Tables handed to `TABLES` parameters of SAP function modules: the module's own table type or `WITH DEFAULT KEY`, never `WITH EMPTY KEY` - else dump PERFORM_CONFLICT_TAB_TYPE at runtime only (R030).
- Reads on buffered tables (TADIR, TSTCT, TVDIR, USOBX ...) by part of the key: ATC P2 CI_GENBUFF - add `"#EC CI_GENBUFF` on every line of the statement or `BYPASSING BUFFER` when intended (R025).
- SELECT targets and FOR ALL ENTRIES driver columns: type every component `TYPE dbtab-field` (or inline `@DATA( )`), never a guessed length.
- Never JOIN a buffered table (TADIR, TDEVC, TFDIR, TSTC, T100, SEOCLASSTX ...): read it alone by its full key, combine in ABAP. `SELECT SINGLE` only with the complete key; else `ORDER BY ... INTO TABLE @lt UP TO 1 ROWS`.
- Message variables hold 50 characters (SYMSGV): never a sentence as `&1`; numbers through a template `CONV symsgv( |{ lv_count }| )`. A T100 text holds 73 characters.
- PCRE in ABAP runs in extended mode: a literal `#` is `\#`, a literal space outside `[...]` is `\x20`. `CONDENSE` removes blanks only, never CR / LF / tabs.
- New Z table fields: a meaning prefix with an underscore (`APPL_MODULE`, `REQ_STATUS`) - single English words (MODULE, FORMAT, LEVEL, ORDER, STATUS ...) can be reserved words and stop the activation.
- Never assume a column because a sibling table has it (STXSADM has no DEVCLASS; the package is in TADIR): read the real TABL/STRU/FUNC with `sap_read_source` first (R035).
