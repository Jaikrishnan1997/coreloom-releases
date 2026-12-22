# Consultant deliverables (reference of coreloom-consultant)

What a functional consultant hands over, with the minimum content of each. Document layout and reading rules: `coreloom-documents`; tests that post: `coreloom-test-run`; project tracking: `coreloom-pm`. Every statement comes from a read of this system or from the requester - mark which.

## 1. Functional specification (when business rules change)
1. Purpose and the business need in the requester's words. 2. Scope: in / out. 3. Process today (transaction or app, steps, documents created, who does it) with evidence. 4. Process after the change, step by step. 5. Rules as a decision table: condition -> result, one row per case, including the error cases and their message. 6. Data: fields in / out with source, check, default. 7.
   Organisational scope (company codes, plants, sales areas, document types). 8. Authorizations: who may do what. 9. Outputs and interfaces touched. 10. Standard / configuration / custom verdict per rule, with the reason. 11. Acceptance checks: one observable result per rule. 12. Test data: where it is in QA. 13. Open questions with owner.
The business owner approves the intent; the specification never contains code or object names beyond what the requester must recognise.

## 2. Configuration runbook (a person executes it; Coreloom never changes customizing in QA or production)
| Step | Client | Menu path / transaction | Table or view | Key | Field | Old value (read) | New value | Why | Transport (customizing request) or manual per client | Check after |
|---|---|---|---|---|---|---|---|---|---|---|
- Old values are read now (`config_entries`), not remembered. Dependencies between steps stated; number ranges, and other settings that are not transported, listed separately per client.
- Each step has a check a person can do afterwards and a way back.
- The runbook says in which client the change is made and how it travels.

## 3. Test scripts (for key users, UAT)
| Case id | Requirement row | Precondition (master data, open documents, user role) | Steps (transaction / app, input) | Expected result (document, field values, message, output) | Actual | Pass / fail | Tester, date |
|---|---|---|---|---|---|---|---|
One positive case per rule, one negative per error rule, one end-to-end across the process, one regression for each neighbouring process in the impact set. Expected results are observable values, not "works".

## 4. User manual (for end users)
Per task: when to do it, where (app tile or transaction), steps numbered with the field values, what the result looks like, the frequent messages and what to do, whom to ask. Screens described from the real screen; no technical names unless the user sees them. Agree reader and depth first (`coreloom-documents` section 1).

## 5. Cutover checklist
| # | Task | System / client | Owner | When (relative to go-live) | Depends on | Check | Fallback |
|---|---|---|---|---|---|---|---|
Standing items:
- transport list in import order with the customizing requests; manual configuration per client (not transported); number ranges
- master data to create or change; authorizations and role assignments; jobs to schedule or stop
- interfaces to switch (partner informed, test targets replaced by productive ones by the owner); open documents to finish before the change
- data migration or corrections with a dry run; smoke test after import (named cases); communication to users
- go / no-go decision by a named person; rollback point and how to return
