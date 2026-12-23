# Document outlines (reference for coreloom-documents)

Section lists. Keep the order; mark a section "not applicable" with the reason instead of dropping it.

## A. Functional specification written from code
1. Purpose in two sentences; business process and step; who uses it and how often (only if the system shows it).
2. How it is started: transaction, job, call from another object; authorizations checked.
3. Inputs: selection fields with label, type, mandatory / default, value help; files and interfaces read.
4. Processing rules, numbered, in business words - one rule per decision in the code, each with the object and line it comes from.
5. Data read and written: tables / APIs, read or write, key used; customizing that steers the logic (table, field, what it switches).
6. Outputs: list or screen layout, columns with labels, files, documents posted, messages to the user (number, text, when).
7. Error handling: what stops the run, what is skipped, what is logged where.
8. Dependencies: enhancements, other custom objects, interfaces, jobs.
9. Not covered; findings; open questions.

## B. User manual
1. What the transaction or report is for; before you start (role needed, data that must exist).
2. Step by step: screen by screen, each field with its label as shown, what to enter, what is filled automatically.
3. Buttons and menu functions of each screen (function text from the status).
4. Reading the result: columns, totals, colours / icons, layouts.
5. Messages you may see: text, what it means, what to do.
6. Frequent questions that follow from the rules (only those the code answers).
No object names beyond the transaction code; no code; screenshots are the reader's to add - describe the screen instead.

## C. Configuration document of an area
1. Scope: module, area, client, date of the read, organisational units covered.
2. Per configuration object: IMG activity name where known, table / view, entries with key and the fields that matter, text.
3. What steers what: which entry switches which behaviour (only where the standard documentation or the code read proves it).
4. Entries changed by customer transports (request, date, owner) - the trace of what was configured on purpose.
5. Consistency checks: entries that reference missing keys, organisational units without assignment, number ranges near their end.
6. Dependencies on custom code (enhancements that read the customizing).
7. Not covered; findings; open questions.
Customizing is described, never changed here; a wanted change is a request for a person.

## D. Interface mapping
1. Interface identity: name, direction, partners, trigger, frequency, protocol and format, where it is monitored.
2. Field mapping grid: source field (structure, type, length) -> target field (structure, type, length), rule (move, fixed value, conversion, lookup, computed), mandatory, example pattern (not real data).
3. Conversions: units, currencies, dates, codes, leading zeros, character set; value mappings with their source table.
4. Checks before posting and what happens on failure; duplicates; restart and reprocessing.
5. Volumes and timing where the system shows them; authorizations and technical users (names of roles, not credentials).
6. Open points: fields without a source, lossy conversions, target fields longer or shorter than the source.

## E. Comparison of two programs
Per dimension: same | different | only in A | only in B, each with the quoted lines.
1. Purpose and trigger. 2. Selection and inputs. 3. Data sources. 4. Rules and calculations. 5. Posting / update logic. 6. Output. 7. Authorization checks. 8. Error handling and messages. 9. Customizing and enhancements used. 10. Technique and quality (structure, tests, performance pattern).
End with: can one replace the other (yes / with changes / no) and what would have to move.

## F. Process map of a module
1. Scope and source of truth (knowledge store date, client).
2. Process list: process -> steps -> transaction or app per step; which steps carry custom logic.
3. Per step with custom logic: enhancement or program, what it changes in the standard flow (one line), customizing it reads.
4. Custom objects not attached to any step; transactions with logic but no recorded use.
5. Risks for an upgrade or change (modifications, unreleased objects) - counts, with the list in an annex.
Usage figures appear only when the system provides them; never estimate usage.
