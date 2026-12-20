---
name: coreloom-data-read-policy
description: Use before reading table contents or business data from SAP - data preview SQL, customizing entries, value traces, test data, logs with document or person data - in any client. Sets which data may be read for which purpose, how little of it, how sensitive tables are handled, and that a refused read is never obtained another way.
---
# Reading SAP data: purpose, minimum, no detour

Release scope: every release. Below SAP_BASIS 7.40 there is no data preview (`coreloom-release-gate`): say so, never read rows another way.

Definitions (source, dictionary, customizing structure) are read freely. Contents are the client's business and personal data: masking protects what reaches the AI, this skill governs what is asked for.

## 1. Before any content read
1. **Purpose in one line** tied to the task: which question the rows answer. No purpose, no read.
2. **Smallest form that answers it:** existence -> COUNT; distribution -> GROUP BY; one case -> the key fields of that case; structure -> the definition, not rows. Named columns only, never all columns of a wide table; a row limit on every statement; one statement per question.
3. **Right client:** development for structure and test data, the test client for behaviour with realistic data, production only where the landscape policy allows reads (`coreloom_authz`, `cockpit_my_access`) and the question cannot be answered elsewhere.
4. **Right tool:** `config_entries` for extracted customizing, `test_sql_select` for a single SELECT, `coreloom_trace_value` for following one business key (its probes are limited to the traced objects' tables), `fm_test_data` for saved test records.

## 2. Classes of tables
| Class | Examples | Rule |
|---|---|---|
| Never read | user master records and who holds which role or profile (by name), password and logon data, secure store, payment card and bank account details, HR infotype data, health and other special categories | not requested; say the read is not possible here and what a person can check instead |
| Sensitive | business partner, customer, vendor and employee master data, addresses and communication data, conditions and prices, payroll-related and salary cost data, change documents, bank lines in FI documents | only with the purpose stated to the person first, keys and the needed fields only, test client first; aggregate where possible |
| Business | documents, stocks, orders, postings | allowed for the task, minimal form as above |
| Technical | customizing, dictionary, repository, transport and job tables, logs without person data | allowed |
The engine enforces "Never read" (single home: `packages/engine/src/datapolicy/policy.ts`) everywhere; a pure COUNT passes.
Role definitions (menu, objects, values) and the number of users a role has, as `role_read` returns them, are technical data (`coreloom-roles-sod`); names of holders are never read. When unsure which class a table is in, treat it as the stricter one and say so. Client-specific additions come from the landscape policy, never from this file.

## 3. No way around a refusal
When a read is refused - by SAP's authorization, by Coreloom's policy, by this skill - the answer is to stop and report: what was refused, by which rule, what a person with the right access can check. Never obtain the same data through another table, a view, a join, a CDS view, a function module, a report output, an export, a log, a file or another client.
Never ask for a wider role to be assigned in order to read.

## 4. What happens to rows that were read
Use them for the question; quote at most the few values the report needs, as they were returned (stand-ins stay stand-ins). Do not copy rows into plans, tickets, knowledge files, recipes or documents; store conclusions, not contents.

## 5. Volume and repetition
No paging through a table to "see what is there". No repeated narrowing by guessing values of a personal field. Bulk extracts for migration, reconciliation or reporting are a person's job with SAP's own tools.
