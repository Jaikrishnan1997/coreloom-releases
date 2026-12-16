---
name: coreloom-test-run
description: Use when planning or running tests of SAP changes - function module test cases, ABAP Unit and ATC runs, OData calls, report runs, business transactions in the test client. Sets the test design from the change's risk, the look-check-preview-approve-execute sequence for anything that posts, and how results are judged and recorded. Not for reproducing a runtime bug (evidence-first).
---
# Test runs: design, execute with approval, judge

Release scope: every release; a test level the system has no tool for (`coreloom-release-gate` section 2) is NOT RUN.

A test proves one stated expectation with one observed result. Everything that writes - a posting function, a report with an update, a business transaction - runs only from an approved card and only where the client's rules allow it.

## 1. Design from the change
- Take the test scope from the plan's impact list (`coreloom_knowledge_impact`, where-used): changed objects, their callers, the process steps and interfaces they sit in.
- Per changed behaviour: one case that shows the new behaviour, one that shows the old behaviour still holds for everything else (regression), one negative case (the input that must be refused), and the boundary the rule turns on.
- Never create a program, class or other object just to test; test through what exists (`coreloom-evidence-first`). A capability test that needs a new object puts it in the client's test package, by plan.
- Data: existing test documents of the test client by key, saved function-module test records (`fm_test_data`), or new documents created by the test itself. Never production data copied by hand; values in reports are stand-ins or keys only.
- State the expected result before running: message, document status, field values, postings, output.

## 2. Levels and tools
| Level | Tool | Notes |
|---|---|---|
| Static | `test_atc`, syntax and lint gates of the plan | new findings 0 before anything else |
| Unit | `test_abap_unit` | harmless, short; must exist for new logic |
| Function module | `test_case_plan` (generated cases, nothing runs), `test_case_run` (one read-only case), `test_run_propose` (cases on an approval card) | a posting case always goes through the card; the category is computed from the interface and may only be raised |
| Service | `test_odata_get` for reads; write calls through the API client with its own approval | compare payload fields, not just the status code |
| UI5 app (frontend) | the app's QUnit and OPA5 tests (or generated Fiori elements journeys) run in the workspace preview (`coreloom_preview_start`, console and network tools); then the change flow in preview against the development service | mock data: invented stand-ins; rules: `coreloom-ui5-fix-review` (tests reference); deploy only after lint and tests are clean (`coreloom-ui5` section 4) |
| Report / flow | the plan's report-run step; `coreloom_trace_value` to follow one key through the path | selection values stated, result compared with a second source |
| Business transaction in the test client | the application itself, driven by a person or by the built-in browser on an approved card | only what a key user could do; outbound interfaces off or pointed at test targets (`coreloom-safety-rules`) |

## 3. Anything that posts: five steps, in order
1. **Look:** read the current state of the document or record the test will touch.
2. **Check:** the preconditions the action needs - status, period open, authorization of the test user, customizing, number range - from tool answers.
3. **Preview:** the test run or simulation where the interface has one; show what would be posted.
4. **Approve:** the card in the Coreloom app, with client, cases, inputs, expected results and the commit decision (`coreloom-safety-rules` rule 8; status: `test_run_status`).
5. **Execute and read back:** run, then read the result from the system - document number, status, the fields the expectation named - and compare.
A failed precondition stops the case; it is reported with its cause for the consultant role and is not worked around by changing customizing or data. A case that cannot be previewed says so on the card.

## 4. Judging
PASS only when the observed values equal the expected ones, quoted from the read-back. FAIL with expected, actual and the first point of difference. NOT RUN with the reason. A test that passed for the wrong reason (the rule never fired) is a FAIL of the test design. Flaky = FAIL until explained.
After a fix, rerun the failed case and the regression cases of the same object; a pass from an earlier run is not carried over (`coreloom-evidence-report`).

Coverage: state it only if the run measured it (`test_abap_unit` does not today); never a goal by itself.

## 5. Record
Per run: plan id, client, cases with inputs (keys, stand-ins), expected, actual, verdict, documents created (numbers), who approved. `test_run_list` and `test_report` hold the engine's record; the summary for the person follows `coreloom-evidence-report`. Documents created by tests are listed for the key user; nothing is reversed or deleted without a card of its own.

## 6. Limits
Performance and load tests, interface tests against live partners and user acceptance tests are planned here and run by people. Client and data limits: `coreloom-safety-rules`.
Reproducing a runtime bug (failing and passing run, one input changed, no new objects just to test): `coreloom-evidence-first`.
