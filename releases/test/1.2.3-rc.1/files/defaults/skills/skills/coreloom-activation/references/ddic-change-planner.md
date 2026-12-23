# DDIC change planner (reference of coreloom-activation)

Read before a plan changes an existing domain, data element, structure or table field, and when an activation reports waiting runtime objects, "dependent tables", AD449 or a QCM table.

## Planner: domain / data element / structure / table field
0. ONE plan for a new domain / data element and the structure / table field that uses it (never split into two plans): the cockpit writes domain -> data element -> structure/table -> table type/view and activates them as one group; a syntax message before the card that names another object of the same plan is expected and ignored (D46).
1. Where-used: list every dependent table, structure, CDS view.
2. Per dependent table: row count in the DEV client (other clients hold other data) and classify: **safe** (add field at end, lengthen CHAR/NUMC, text/label change) | **needs conversion** (shorten, change type/decimals, change key, remove field) | **blocked** (key of a table used by a RAP draft or lock object -> separate plan).
3. Put the classification and data-loss risk on the single plan card.
4. Group-activate (D45, automatic for a domain / data element type, length or decimals change): the cockpit adds the where-used group to the card (SAFE / CONVERSION / BLOCKED) and activates the type with ALL dependents in ONE call, then reads DDXTT; a CONVERSION table needs a `database_adjust` entry in the SAME plan (runs after the activation). Lengthening CHAR/NUMC needs no adjust.
   Repair of waiting runtime objects (DDXTT, "Inconsistent type properties of field X", DDIC_COMPTYPE_INCONSISTENT): one plan with `activate_only` entries (objectType domain|data_element|structure|database_table|table_type|cds_view) for every waiting customer object - no source change; never refuse it.
   On "cannot be activated due to dependent tables" / "TABLE ... was not activated" / AD449: run the adjustment (ADT quick fix "adjust and activate, convert data" or the Coreloom adjust helper; exact payload = probe P11), then re-activate the changed domain/data element and re-read the inactive list.
   SE14 online never applies a PENDING (inactive) domain / data element: read the SAP log before trusting its return code (R040). Data class, size category and buffering are the table's technical settings, a separate object from the DDL source (R041).
5. Never drop-and-recreate or delete data automatically. An interrupted conversion leaves a `QCM<table>` table: continue the conversion (SE14), never drop it.
6. Afterwards run syntax check + ATC on the dependents found by where-used (programs regenerate on first use, so errors appear late).
7. Names: no reserved words (TRESE) for fields; field typing, labels and the client-field rule per `coreloom-ddic-build`; `@EndUserText.label` max 40.
8. Pre-card validation gate (D-A13): chg_propose runs completeness, naming/DDIC, abaplint at the system's release, SAP syntax check of the unwritten sources, where-used impact and clean-core checks BEFORE the card. A refusal starting "Pre-card validation gate failed (round N of 2)" lists the findings per check - fix all of them and propose the revised plan (same title).
   After 2 failed rounds the plan is shown with the failed checks and cannot be approved: do not ask the developer to approve it; propose a corrected plan.
9. Helper adaptation (D-A14): before you are asked to adapt a helper, the engine compares its manifest (called FMs and parameters) with the live interfaces and fixes clear cases by rule (WITH EMPTY KEY -> WITH DEFAULT KEY for TABLES actuals, new mandatory flag = space, rename).
   The run log lists the manifest findings left for you (removed / type changed / object missing) - fix exactly those.
