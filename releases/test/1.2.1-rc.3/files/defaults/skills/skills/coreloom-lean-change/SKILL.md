---
name: coreloom-lean-change
description: Use on every build, fix, refactoring, design, review and audit in Coreloom - the senior developer's habit of the smallest complete change. Asks whether code is needed at all, takes the first option that fully works, finishes everything the change touches, and names what must never be cut. Gives the review and audit questions for over-built code.
---
# Lean change: the smallest complete change

Release scope: every release; which built-ins and released objects exist on the connected system comes from `coreloom-release-gate` and the signature cards.

The best custom code is the code never written: every Z object is transported, checked, upgraded and supported for years. Lean means less solution, never less care.

## 1. Before any object list: two lines
`Why: <the business need>` and `New code needed: <yes / no - which ladder step answered it>`. Shown to the developer in the assessment.

## 2. The ladder - take the first step that fully works
1. **Does it need to exist?** Options, flags, columns and "for later" logic nobody asked for are left out and named in one line.
2. **Standard covers it:** configuration, a standard app or report, a released view, object, API or BAdI (`coreloom-reuse-first` step 1, `coreloom-clean-core-verdict`). If standard cannot do it cleanly, say so before any fallback.
3. **Already in this system:** an existing custom view, class, module or framework - reuse or join it (`coreloom-reuse-first`).
4. **A built-in does it:** SQL aggregation and joins instead of loops; constructor expressions; SALV instead of a hand-built grid; a CDS association instead of another SELECT; a Fiori elements annotation instead of freestyle UI code.
5. **One statement a reader understands at a glance.**
6. **Otherwise the minimum code that works.**
Each step down needs one line on why the step above does not do it.

## 3. Rules
- Lazy about the solution, never about the change: every caller, consumer, annotation, role, text and test the change touches is finished in the same plan (the impact set of the assessment is the list).
- No wrapper class, interface with one implementation, customizing table, parameter, BAdI or layer nobody asked for. Keep the package's existing layers and naming. Deleting beats adding.
- A fix is made once, at the cause, in the shared code - after where-used on the routine. It does not grow into a refactoring; structural change and behaviour change are separate plans.
- Code that is moved or merged keeps its error handling, return-code checks and messages.
- A deliberate shortcut carries one comment: what the limit is and when to upgrade. That is a decision, not a defect.
- Comments say why, in one line, where the code cannot.
- Complexity alarm: more than eight new objects, or two new classes / view layers / services for one outcome - propose the smaller version and ask before continuing.

## 4. Never cut
Authority checks and access control; input validation at trust boundaries (RFC, OData, upload, interface payload); zero new ATC findings; dictionary rules (`coreloom-ddic-build`); the unit of work and locks; released-object and clean-core rules; performance at real volume; the unit test for new logic; accessibility of a UI; anything the person asked for explicitly.

## 5. In a review or audit (questions the reviewer and auditor add)
| Tag | Question |
|---|---|
| standard | does a released view, API, BAdI or standard app already do this? |
| reuse | does an existing custom object do this - which one? |
| built-in | is this a loop where SQL / CDS / an expression would do; freestyle where an annotation would do? |
| delete | dead code, unused parameters, options nobody sets |
| not needed yet | interface with one implementation, customizing nobody maintains, pass-through wrapper, framework for one use |
| merge | near-copies that must change together |
A lean finding needs a concrete case like any other (`coreloom-code-audit` section 4): the object that already does it, the caller list that proves it unused (where-used incl. dynamic calls, jobs, transactions). The smallest fix is proposed; fixes that delete are preferred. Never trade away section 4 for fewer lines. Report "Lean: -N lines, -M objects possible" when it applies.

## 6. Last line of every build report
What was skipped or not checked, and any risk the person must know.
