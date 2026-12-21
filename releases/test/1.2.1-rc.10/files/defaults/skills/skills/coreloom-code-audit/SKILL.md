---
name: coreloom-code-audit
description: Use when asked to review, audit or assess existing custom code that is not part of the current change plan - a program, class, function group or whole package - for defects, risk, performance, security, upgrade and clean-core fitness. Reads in sized steps, verifies every finding against the source, reports ranked findings; changes nothing. Not for a plan's diff (coreloom-reviewer).
---
# Code audit of existing objects (read-only)

Release scope: every release (read-only). Rule group 5 per platform (`coreloom-release-gate` section 5): on ECC upgrade readiness, not clean-core levels.

`coreloom-reviewer` reviews the diff of a plan after the gates. This skill judges code that already exists; its product is a ranked list of findings a developer can trust without re-reading the source.

## 1. Scope and size first
- Object or package, the client it is read from, and what the asker wants to decide (take over support, upgrade, performance complaint, security review).
- Size before reading: object list with type and line counts (`package_check`, `sap_object_info`, `overview` when the knowledge store holds the client). State what is in and what is out.
- Small (one object, a few hundred lines): read in full. Medium: read by include / method, one pass per rule group. Package: machine checks for everything, full reading for the objects ranked highest by use and risk; say which were only machine-checked.

## 2. Machine evidence before opinion
`test_atc` (the client's variant), `test_abap_unit` (do tests exist, do they pass), `clean_core_check`, `cds_usage_scan` for CDS packages, where-used counts (`sap_where_used`), last change and transports (`sap_object_info`, `coreloom_transport_inspect`), dumps of the last weeks for the objects (`sap_dumps`).
An object nobody calls and nobody changed is a deletion candidate for a person to decide, not a finding list.
Package or system debt in numbers (score P1 x 10 + P2 x 5 + P3 x 1, level per object, successors, top packages): `coreloom-clean-core-assessment`; this audit quotes its totals for rule group 5 instead of recounting.
Usage evidence: production usage aggregated from the ABAP call monitor (SCMON / SUSG) or the client's usage export, when the client provides it - zero calls without a last-use date is "unknown", not "unused". Intentional modifications of SAP objects (modification log, without note-implementation entries) are business modifications: list them under rule group 5.

## 3. Rule groups (one pass each)
1. **Correctness:** unchecked return codes, wrong key or missing language / client handling, FOR ALL ENTRIES on an empty table, type and unit / currency handling, dates, rounding, error paths that continue.
2. **Data and transactions:** commits and rollbacks in exits, BAdIs or update tasks, missing locks, direct updates of SAP tables, partial updates without all-or-nothing.
3. **Security:** missing authority checks before data is read or changed, dynamic SQL or dynamic program calls built from input, file and command access, hard-coded users, clients or system names.
4. **Performance at real volume:** SELECT in loops, missing or unusable keys, SELECT * into wide structures, nested loops on standard tables, buffer bypasses; always against the row counts of this client.
   Also: one table read twice with the same WHERE in a run; FORM logic growing (`coreloom-abap-coding/references/reuse-modularization.md`).
5. **Upgrade and clean core:** modifications, unreleased or obsolete objects with a successor, implicit enhancements, copies of SAP programs, ECC-only tables on S/4HANA (`coreloom-release-gate`).
6. **Maintainability:** dead code, copies of the same logic, global state, missing texts and labels, no tests. Reported once per object, not per line.
   A FORM holding new logic in an object created or changed recently (its last transports, or a Coreloom plan) is a finding against `coreloom-abap-coding` rule 21 - severity minor, major when it holds business logic; fix technique: move it into a method. Old FORM code nobody changed is not a finding by itself.
7. **Lean:** what can be deleted, merged or replaced by standard or a released object - the six questions of `coreloom-lean-change` section 5, each finding with the object that proves it.
8. **UI5 apps (BSP / UI5 repository objects):** download the app first (`coreloom_ui5_download`) and read its manifest for the minimum UI5 version; the system's UI5 version decides. Passes: the five families of `coreloom-ui5-fix-review` (tests, manifest + Component, modules and globals incl.
   blind spots and cycles, deprecated APIs and controls, CSP), then controls, accessibility and Fiori design per `coreloom-ui5-controls`. Each finding carries its band: "now" or "deferred until UI5 >= x.y"; deferred items are readiness notes, never blockers.
   Severity: blocker = breaks at runtime on today's version; major = synchronous loading, global access or deprecated API with a replacement available now; minor = readiness or design.
Naming and formatting are findings only where they break the client's stated policy. What "wrong" means per statement: the references of `coreloom-abap-coding`.

## 4. Every finding is verified
A finding is kept only when all of this is true and quoted: object, include or method, line; the statement as it stands; why it is wrong here (the path that reaches it, the data that triggers it); what happens. Re-read the line before writing it down. A pattern match that the surrounding code makes harmless is dropped, not downgraded. No finding from memory of "typical" code.
Severity by consequence: **blocker** (wrong postings, data loss, security hole reachable today), **major** (wrong result or outage under conditions that occur), **minor** (cost, risk on change), **note**. Each with effort S / M / L and the technique of the fix in one line - no code.

## 5. Report
Layout of `coreloom-evidence-report`: evidence block (what ran, counts), verdict in two sentences, findings by severity then object, what was not read, decisions taken (depth, samples), next step. Offer to store the business explanation of each read object (`save_analysis`) and to turn findings into change requests - one plan per finding group, through the normal gates.

## 6. Limits
Read-only: no pretty-printer runs, no test data, no ATC exemption. A masked stand-in in the source is not a finding.

## 7. Tools
Which debugger, trace, finder or log answers which question, and outdated tools mapped to current ones: `references/analysis-tools.md`.
