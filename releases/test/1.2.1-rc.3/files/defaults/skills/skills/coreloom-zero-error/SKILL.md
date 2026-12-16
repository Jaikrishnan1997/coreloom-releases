---
name: coreloom-zero-error
description: Use before proposing ANY change plan in Coreloom and after every gate refusal - the delivery contract "only error-free code reaches SAP". The ordered pre-flight a developer passes before proposing (reuse, clean core, signatures, syntax level, lint rules, offline ATC rules, unit test plan), what each engine gate checks and what to do on each refusal. Not for analysis-only work.
---
# Zero-error delivery: the contract before code reaches SAP

Release scope: every release; gates that need an ADT endpoint or a helper the system lacks report "not checked", never pass (`coreloom-release-gate` section 2). The ATC-before-write check covers classes; other object kinds are checked by SAP's ATC after activation.

The owner's rule: only code with no syntax error, no activation error and no new ATC finding may reach SAP, and it should pass the first time. The gates are code and cannot be argued with; this skill is what you do so they have nothing to refuse.

## 1. The rule above all others
**Never propose code you have not checked against the signature cards and the lessons.** "Checked" means: the card of every callee and referenced object was read in this task, and the accepted lessons and recipes were searched for the statements you use. A proposal that skips this is a guess, even when it compiles.

## 2. Pre-flight, in this order (stop at the first step that fails)
| # | Step | You do | Skill |
|---|---|---|---|
| 1 | Reuse | inventory and the reuse decision exist; "new" is argued | `coreloom-reuse-first` |
| 2 | Lean | the smallest complete change; every object in the plan is needed | `coreloom-lean-change` |
| 3 | Clean core | verdict and level per SAP object; no unreleased object without a recorded gap | `coreloom-clean-core-verdict` |
| 4 | Assessment | `coreloom_assess` with intents and change class per object; the developer's Proceed | `coreloom-architect` |
| 5 | Signatures | `coreloom_signatures` for every callee, table, structure, view, message you did not create; definitions read for kinds without a card | `coreloom-dependency-build` |
| 6 | Syntax level | the release line; every construct exists on it | `coreloom-release-gate`, `coreloom-abap-coding` syntax reference |
| 7 | Lessons | recipes and accepted lessons searched for each statement family used (SQL, EML, RFC, dynamic, COMMIT / ROLLBACK) | `coreloom-knowledge-graph`, `coreloom-abap-onprem` |
| 8 | Lint rules | walk the closing checklist of every coding reference you loaded, on the diff | `coreloom-abap-coding` |
| 9 | Offline ATC rules | section 3 below, by hand | here |
| 10 | Dictionary, texts | field typing and labels; text symbols and selection texts listed with lengths | `coreloom-ddic-build`, `coreloom-classic-ui` |
| 11 | Unit test plan | cases per changed method, doubles named; regression test for a fix | `coreloom-abap-coding` unit-test reference |
| 12 | Proof plan | which check proves each layer and the end-to-end test | `coreloom-dependency-build` |
Names: Before `coreloom_assess`, `chg_draft_put` or any plan propose, check every new object name against `coreloom-abap-coding/references/object-name-limits.md` (16 for tables, views, lock objects; 26 function groups and bindings; 30 most others); shorten names keeping the prefix; propose once.
Only then `chg_propose` / `coreloom_plan_propose`, once, with the whole object set. State in the plan's reason which steps ran and which could not (and why) - never claim a step that did not run.
A runtime fix adds step 0: the proven root-cause card id (`coreloom-evidence-first`).

## 3. Offline ATC rules to apply by hand (what SAP's ATC reports only after the write)
1. EML, SELECT, database change, COMMIT or ROLLBACK reachable from LOOP / DO / WHILE / SELECT-ENDSELECT - follow every call from inside the loop into the methods of the same source.
2. COMMIT WORK / ROLLBACK WORK / ROLLBACK ENTITIES anywhere: is it the outermost caller's? If intended at a boundary: marked on every occurrence with the reason. Never in a pool's test include.
3. Text in statements: user text is a text element; machine text a typed constant or the no-text pragma at the statement end - the one rule is in the atc-slin-abaplint reference, section 1.
4. SELECT *; SELECT without keyed WHERE; SELECT SINGLE without full key; FOR ALL ENTRIES without its guard set; buffered table in a join.
5. sy-subrc after every call with EXCEPTIONS; none after calls without.
6. Key reads on sorted / hashed tables use the real key.
7. Derived RAP types in a METHODS signature; inline declarations as CALL FUNCTION actuals; lines over 255 characters (proven: ABAP, metadata extension; other sources: best practice); breakpoints; obsolete statements.
8. Predicate operators (IS INITIAL, IS BOUND, IS ASSIGNED) apply to a data object, never to a function or method call result: `IF condense( v ) IS INITIAL` does not activate - assign the result to a variable first, or compare (`IF condense( v ) = ``.`).
9. CDS element names, aliases and service definition `expose ... as <alias>` names are never CDS/SQL keywords (proven live: COMMENT, Order): rename (`CommentText`, `OrderHeader`) - only activation reports it.
10. A `FOR DETERMINE` handler has keys and `reported` only - no `failed` parameter. ABAP has no decimal numeric literal: write `'1.5'` (text literal), never `1.5`.
Details and the right forms: `coreloom-abap-coding` (atc-slin-abaplint reference).

## 4. On a refusal
The refusal names the gate line, the object and a reason. Fix exactly that, in the code, and send only the changed units (`chg_revise`). Per gate - what it checks, who checks, what to do, and MASK_ROUNDTRIP: `references/gates.md`.
- Never work around a gate: no split plan, no pragma or pseudo comment to silence a finding the developer did not ask to accept, no renamed object, no other write route, no retry of the same source. (The no-text pragma on machine text and the marked rollback of a test teardown are what the coding rules prescribe, not suppressions.)
- "Not checked" lines are yours: say them to the developer and spend the extra care (definition read, smaller change) there.
- The same refusal twice: stop revising. The design or an assumption is wrong - back to the assessment (step 4), with what was learned.
- An exception (clean core below the minimum level, an ATC finding accepted) is proposed with its reason and decided by a person on the card. You never approve one.
- Rounds are limited (`coreloom-ams-orchestrator` retry rule). Out of rounds: report what is active, what failed, what was tried; ask with `coreloom_attempt_request`.

## 5. The card line "Error-free before SAP" and after the approval
Card line "Error-free before SAP": Approve stays closed until every check that can run before the write passed; "not checked" is never a pass. Dictionary + code is a staged run (`coreloom-dependency-build` section 3, `references/gates.md`).
Coreloom writes, activates in groups and runs SAP's ATC. A finding there is repaired by `coreloom-atc-repair-loop` inside the same approval. Then every layer check and the end-to-end test of `coreloom-dependency-build`. "Delivered" is said only when all of them ran green; each line of the report names who checked it (SAP, Coreloom, nobody).

## 6. What this contract cannot promise
Runtime behaviour with real data, customizing differences between clients, and anything a gate reports as "not checked". Those are covered by tests (`coreloom-test-run`) and stated as open in the report - not hidden behind "0 errors".

## 7. Every refusal teaches
Each gate refusal and each post-activation finding ends as a proposed recipe (message, check, release, right form). The developer accepts it; the next plan must not repeat it.
