---
name: coreloom-documents
description: Use when asked to document what exists in SAP - a technical or functional specification of a program, a user manual, a configuration document of a module, an interface mapping, a comparison of two programs or of DEV against production, a process map of a module. Sets what is read, how deep, for which reader, and that every statement in the document comes from the system.
---
# Documents from the system

Release scope: every release (read-only); the document states the release line (`coreloom-release-gate`).

A document is a record of what the system does today. Every sentence must be traceable to a read; what could not be read is listed as not covered.

## 1. Agree three things before reading
- **Kind** (table below) and **reader**: developer, functional consultant, key user, auditor.
- **Depth:** overview (purpose, inputs, outputs, one page) | standard (plus flow, rules, objects, texts) | full (plus every branch, message, authorization check, table access, enhancement) | hand-over (full plus open risks and test hints). Say which depth was delivered.
- **Language and form.** Default: the technical document flow of the app (`coreloom_techdoc_plan` gives the sections and the reads to make, `coreloom_techdoc_save` checks and stores it). Other kinds follow the outlines in `references/outlines.md` and are returned as Markdown.

## 2. Kinds
| Kind | Reads | Outline |
|---|---|---|
| Technical specification of an object | `coreloom_techdoc_plan`, then source with all includes, `coreloom_program_flow`, definitions, where-used, transports | the app's template |
| Functional specification (from code) | the same reads, plus selection screen and texts, customizing read by the code (`config_entries`), messages | outlines A |
| User manual | selection screen, texts, screens and statuses, messages, authorization checks; no code detail | outlines B |
| Configuration document | `config_tables`, `config_entries` per area, last transports of the entries; what differs from SAP's delivery only where the system shows it | outlines C |
| Interface mapping | both ends' structures (`sap_read_definition`), the mapping code or CPI artefact, conversions, error handling | outlines D |
| Comparison of two programs | both sources in full, then per dimension | outlines E |
| DEV against production | `coreloom_compare_objects`, `coreloom_transport_inspect` | status per object, what is not yet imported, risk of importing |
| Process map of a module | `overview`, `tcode_logic` per transaction, `search`, the knowledge graph | outlines F |

## 3. Reading rules
- Read the source, never infer behaviour from names. An include that was not read is listed as not read; its behaviour is not described.
- Large objects: map first (includes, classes, entry points, sizes), then read by unit; the flow comes from `coreloom_program_flow` and is checked against the source where it matters.
- Follow calls one level into custom code; stop at SAP code with its documented contract (`coreloom_signatures`).
- Texts shown to users are quoted from the text pool and message class in the document language; missing translations are a finding, not something to fill in.
- Data values are not documented: customizing keys and texts yes, business data and personal data no (`coreloom-data-read-policy`). Stand-ins are copied exactly.
- When the system and an older document disagree, the system wins and the difference is listed.

## 4. Writing rules
Plain sentences a reader of the stated kind understands; SAP terms as SAP writes them; object names exactly as in the system. One fact once. Tables for lists (fields, messages, authorizations, objects), numbered steps for procedures, a flow diagram where the template asks for one. No praise, no advice hidden in a description:
observations that something is wrong go to a separate "Findings" section with object and line.
Every document ends with: sources read (objects, date, client), not covered, findings, and the open questions only a person can answer.

## 5. Quality check before delivery
Each section filled or marked not applicable with the reason; every object name resolvable (`sap_object_info`); counts match (selection fields against selection texts, messages against the message class); the comparison verdicts are backed by quoted lines; report around the document in the layout of `coreloom-evidence-report`.
Offer `save_analysis` for the per-object summaries so the next question is cheaper.
