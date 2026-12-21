# CDS and RAP on S/4HANA 2023: lessons (reference of coreloom-abap-onprem)

Read before writing or fixing a CDS view, a behaviour definition, a pool or a table function on S/4HANA 2023. Exact forms: the CDS and RAP references of `coreloom-abap-coding`.

## Rules
- `define view entity`; no `sqlViewName`, no MANDT field. Table function client handling: CDS reference of `coreloom-abap-coding`.
- `@EndUserText.label` max 40 chars (the gate refuses longer ones before the card; proven). Projection views: do not use `@Metadata.ignorePropagatedAnnotations: true` (loses `@Semantics` currency/quantity references); annotate CURR/QUAN explicitly.
- RAP element names must not be DDIC reserved words (draft table field = element name; e.g. LineNo -> LINENO).
- Action on an authorization-dependent entity needs `authorization : update`.
- Table function + AMDP class activate together. If the root entity is inactive, every derived-type line errors: read the Problems list bottom-up.
- A reported error without FAILED triggers the Fiori 412 "Proceed anyway?" dialog like a warning: persist failures as information + status fields; `severity-error` only with FAILED; never BAPI warnings as warnings.
- Never enqueue an object in `lock` if a BAPI called via `DESTINATION 'NONE'` runs in another session and takes its own enqueue.
- Signed DEC domains: output length = calculated length.
- A determination / action that writes OTHER instances (header totals, sibling items) changes their ETags: in a non-draft UI (side effects are not effective without draft on 2023) the app keeps the old ETags and the next PATCH fails with 412 - saves hang.
- Fix for that: write only instances whose values really change, let the UI re-read the written entities (and retry once on 412), and test two consecutive PATCHes on two different child instances plus the action before calling it done.
- Coreloom checks both (R1): card line "Frontend impact" = what a changed handler writes (warning: other instances in a non-draft BO; "not determined": code it cannot follow - check it).
- Add the plan step `smoke`: in the development client it runs the two PATCHes on the settings' test record (value put back) and the action if proven non-posting; failure = done with findings.
