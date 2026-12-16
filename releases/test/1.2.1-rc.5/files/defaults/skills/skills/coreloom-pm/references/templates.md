# Project templates (reference of coreloom-pm)

Plain tables a small team can keep in one document or sheet. Fill only from records and reads; empty cells stay empty and are listed as open.

## 1. Requirement baseline
| Id | Date | Request (requester's words) | Acceptance check (observable result) | Verdict (standard / configuration / custom / not possible) | In scope | Owner | Status |
|---|---|---|---|---|---|---|---|
Status: open / agreed / in build / in test / accepted / dropped. Baseline line: "Agreed on <date> by <name>: rows ...".

## 2. Estimate sheet
| Requirement | Work package | Objects (new / changed) | Impact set | Size S/M/L | Best | Likely | Worst | Assumptions | Not included |
|---|---|---|---|---|---|---|---|---|---|
Fixed rows to add per project: analysis and design, review, unit and integration tests, QA / UAT support, documents and training, transports and cutover, hypercare, project management.

## 3. Plan
| Work package | Depends on | Owner | Input | Output | Done when | Gate | Planned | Actual |
|---|---|---|---|---|---|---|---|---|

## 4. Status report
```
Project / period:
Overall: on track | at risk | off track - <reason against the baseline>
Done:      <item> (evidence: plan / test / transport id)
Next:      <item> (owner, date)
Blocked:   <item> - by <whom> since <date> - needs <what>
Risks / issues changed: <id> <change>
Scope changes pending:  <CR id> <state>
Decisions needed:       <decision> - <name> - by <date>
Not covered in this report: <what was not checked>
```

## 5. Change request
| Field | Content |
|---|---|
| Id, date, requester | |
| Change (what, why) | |
| Affected requirement rows | |
| Impact from the system | objects, where-used count, tests to repeat, documents, transports |
| Effort range and assumptions | |
| Effect on milestones | |
| Risk if not done | |
| Options | now / defer / reject / smaller variant |
| Decision, by whom, date | |

## 6. Risk and issue log
| Id | R / I | Cause -> event -> effect | Probability | Impact | Owner | Response | Trigger | Reviewed | State |
|---|---|---|---|---|---|---|---|---|---|

## 7. Hand-over to support
| Section | Content |
|---|---|
| What was delivered | requirement rows with state |
| Objects | name, type, purpose, package, transport |
| Configuration | what changed, where, transported or manual per client |
| Interfaces and jobs | partner, direction, schedule, where to monitor, how to reprocess |
| Authorizations | roles changed, who needs what |
| Known limits and open items | with owner |
| Test evidence | test record ids, UAT sign-off |
| Rollback | how, by whom |
| Contacts | named people per area |

## 8. Closure
| Requirement | Baseline | Delivered | Changed by | Estimate (likely) | Actual | Reason for difference |
|---|---|---|---|---|---|---|
Lessons: three lines each for "repeat" and "change next time".
