# Scoring method for a clean-core assessment (reference of coreloom-clean-core-assessment)

Source: SAP/ai-skills-library@e2f5d45 plugins/clean-core-skills/skills/clean-core-extensibility-atc-assessment (SKILL.md and the calculation rules of its dashboard generator, version 2.4.5) (Apache-2.0), adapted for Coreloom. The method is restated in words; no code or data is copied. The rules follow SAP's RISE with SAP Methodology Dashboard logic as SAP note 3761018 v3 describes it.

## 1. Which findings count
| Rule | Detail |
|---|---|
| in-scope checks | "Usage of APIs" (class CL_YCM_CC_CHECK_API_USAGE), "Critical Statements" (CL_CI_TEST_CRITICAL_STATEMENTS), "Allowed SAP Enhancement Technologies" (CL_CI_TEST_ADMISSIBLE_ENHANCM) |
| excluded | every other check (for example the extended program check, "Search for Customer Modifications"): counted and shown as "excluded", never in a score or level |
| focus object types | BDEF, CLAS, INTF, FUNC, FUGR, FUGX, PROG, DDLS, ENHO, SXCI (note 3761018). Findings on other types (TABL, DTEL, DOMA, VIEW, SSFO, SFPF, WAPA ...) are listed as "supporting objects", not scored |
| object identity | object type + object name together: the same name under two types is two objects |
| function modules | a finding on a function-module sub-object counts under that function module (FUNC) as its own object; other sub-objects of a function group (includes) stay under the group |
| deprecated with successor | message code DPRCTD_SUC is NOT counted in the debt score; it feeds only the potential score (section 4). Every other code ending in _SUC is counted normally |
| priorities | SAP's delivered priority. A client-changed priority, a baseline entry or an exemption does not change the SAP dashboard view - report the raw view, and the client-view next to it when they differ |

## 2. Technical Debt Score
- Per object: P1 x 10 + P2 x 5 + P3 x 1 over its counted findings. Example: 5 errors, 20 warnings, 10 infos = 50 + 100 + 10 = 160.
- Per package and in total: the sum of its objects. Also give the counts P1 / P2 / P3 and the number of scored objects.
- The score measures references to SAP objects; it says nothing about the business value of the code or its own quality.

## 3. Level per object
| Worst finding | Level |
|---|---|
| at least one P1 (error) | D |
| no P1, at least one P2 (warning) | C |
| only P3 (info) | B |
| no in-scope finding, classic language version | B by definition (note 3761018) - write "B (no findings)" |
| language version ABAP for Cloud Development, ABAP for key users, or generated for key users | A |
| not in the result at all | "not assessed here" - never A |
- Level distribution: counts and share of A / B / C / D over the scored objects; state the base (objects with findings only, or the full object list of `package_check`).
- Key-user generated objects show as B/C/D when SAP note 3593439 is missing on the system [check on the system]; mark them instead of counting them as debt.

## 4. Successors and the Potential Score
- A finding "has a successor" when its message code ends in _SUC.
- Look the referenced object up in the release file of the system's release and FPS (`clean_core_repository` / `clean_core_check`):
| Successor state | Residual points of that finding |
|---|---|
| successor is a released object | 0 |
| successor is a classic API, or the repository gives no information | 1 |
| finding without successor | its full weight (10 / 5 / 1) |
- Potential Score = the sum of residual points. It is the debt left if every successor were adopted; Debt - Potential = the reduction available from successors.
- Deprecated-with-successor findings (DPRCTD_SUC) add their residual (0 or 1) to the potential score although they are not in the debt score; say so when the two scores are compared.
- Write access: a finding for a WRITE on an SAP table (message codes for update / insert / delete) whose successors are only CDS views, or only a concept, is flagged "read-only successor": the successor does not cover the write. The real path is a released business object interface (EML) or a classic BAPI behind one wrapper (`coreloom-clean-core-verdict`).
- A successor is a hint from SAP's classification. Fields, semantics and authorization of the successor are checked before any plan promises it.

## 5. Level D investigation and upgrade candidates
- Level D objects are grouped by their P1 findings:
| Group | Rule | Meaning |
|---|---|---|
| with successor | every P1 has a successor that is not read-only | migration can clear D |
| read-only successor | every P1 has a successor, at least one is a write with a CDS-only successor | needs redesign of the write |
| without successor | at least one P1 has no successor | manual redesign or documented exception |
- Upgrade candidate: an object whose worst priority would disappear if its _SUC findings were adopted.
| Transition | Condition |
|---|---|
| D -> C | all P1 have _SUC; P2 remain |
| D -> B | all P1 and P2 have _SUC; only P3 remain |
| D -> A, C -> A, B -> A | all findings have _SUC AND the object type can carry ABAP for Cloud Development AND the language version is switched (a separate change) |
| C -> B | all P2 have _SUC; P3 remain |
| -> B* | all findings have _SUC but the type cannot carry the cloud language version (executable programs, function group customer includes): the score can reach 0, the level stays B |
- Types that can carry the cloud language version: classes, interfaces, function groups / modules, CDS (DDLS), behaviour definitions. Enhancement implementations of kernel BAdIs can be created in ABAP for Cloud Development on 2022+ [check on the system]; classic BAdI implementations (SXCI) and source-code enhancements cannot.
- Rank candidates by score reduction, then by usage when usage data exists (section 6).

## 6. Rankings and extra views
- Top objects by score, top objects by count of P1, top packages by score (with their top 5 referenced SAP objects).
- Referenced SAP object impact: per SAP object, the sum of weighted points of every finding that references it, and the number of distinct custom objects. Tables are split into read and write use. A second ranking uses only _SUC findings: it shows which single successor adoption removes the most debt.
- Fix-once leverage: an include reported under two or more parent objects. Unique score = the include's distinct findings (same check, code, referenced object, priority counted once). Inflated = unique x number of parents; saving = inflated - unique. It is an estimate; headline scores and levels are not changed by it.
- Package filter: when the report is limited to some packages, scores and levels are recomputed for the subset; fix-once savings of a shared include keep their cross-package value and are marked approximate.
- Production usage (optional, only when the client provides it, for example an aggregated usage export): execution count and last use per object, enrichment only - it never changes a score or level. Zero executions without a last-use date is "unknown", not "unused".

## 7. Report layout (markdown, Coreloom evidence-report style)
1. Evidence: system release line, variant and its proven check list, packages, run date, number of findings in scope / excluded / on supporting objects, successor data file (release + FPS).
2. Verdict in two sentences: total debt, potential, share of objects at D.
3. KPI table: debt score, potential score, reduction %, P1 / P2 / P3, objects scored, level distribution.
4. Top 10 objects and top 10 packages (score, P1 / P2 / P3, level).
5. Top 10 referenced SAP objects by impact, and top 10 by _SUC impact with the successor named.
6. Level D: the three groups with object, P1 finding, referenced object, successor or "none".
7. Upgrade candidates by transition.
8. Fix-once includes (when any).
9. What was not covered: objects with syntax errors, non-focus types, packages outside the scope, framework techniques not visible to ATC.
10. Next steps: one plan per group of objects through the normal gates; nothing is changed by the assessment.
Coverage sentence in every report: "Scores and levels cover only objects with at least one in-scope finding; objects without findings are not confirmed as level A."
