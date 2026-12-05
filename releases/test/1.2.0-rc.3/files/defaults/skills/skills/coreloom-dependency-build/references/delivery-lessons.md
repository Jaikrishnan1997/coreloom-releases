# Delivery runs: lessons from batched deliveries (reference of coreloom-dependency-build)

Read before the first batch of a delivery of several plans (B1, B2a ...), and when a run of such a batch stops. Proven live on S/4HANA 2023, 12-13 Nov 2026, delivery log L1-L17. Dictionary rules (names, domains, DATS length) live in `coreloom-ddic-build`; activation messages in `coreloom-activation`.

## Before a batch
- Sign-in mode, the 20-object limit and "next batch only after the previous one is active" are rules of the skill (section 3): read the mode on screen before a batch (L1, L3, L4).
- One assessment feeds one plan; size each assessment to one plan (L2).
- Table maintenance (SM30) of a table users maintain: same plan, after the DDIC layer, before CDS / RAP (owner 23 Nov; was L11).
- Objects that need an exception approval (a clean-core warning at TIER 3 / level C) go into a plan of their own: the agent never approves an exception, the rest of the batch goes on (L14).
- Cloud objects (ABAP for Cloud Development) and standard-ABAP objects in separate plans: Coreloom cannot set the language version at creation; assess cloud objects with language version cloud (the CC-1 cloud rules apply) and the owner switches them in ADT after the run (L15).

## When a run stops
- Activation error of a dictionary object after the write (L8-L10): the fix route is in `coreloom-activation` (activation quirks) - `chg_revise` with the corrected definition for a new domain / data element of the plan (several definitions, then one `chg_execute`); otherwise a new plan with `changes` + `activate_only`.
- Staged stop ("Staged run stopped before the code layer was written ... errors in the source"): the code objects are not in SAP - `chg_status` shows their source as stored in the plan; fix what the Blocking lines name with `chg_revise`, then `chg_execute`.
  A revision of new code SAP does not have yet is accepted even when the plan's purpose says it copies (live Z1 L4); a DDIC source and code that exists in SAP keep that rule.
- "Objects active; ATC not run - the SAP connection dropped after the activation" (L12): nothing to revise. The owner presses Retry: the steps from the ATC on run (the plan's publish / launchpad / role / test steps after it too, if it has them); no object is written or activated again.
  Until then check the objects' state in the report and run `test_atc` read-only; continue with the next batch only when all objects are active and ATC is 0.
- DATS without a length gives an activation warning (L7): give the length in the source (`coreloom-ddic-build`). A CDS label over 40 characters gives a warning (L13): the gate refuses it before the card - shorten it in the source.
- ATC P2 "Buffered table ... in a JOIN" on the first run (L16): the SQL rule is in `coreloom-abap-coding/references/sql-exact-rules.md`, section 8 - fix with `chg_revise`.

## Unattended screen runs (an agent clicking Proceed / Approve for the owner)
- Never bring Coreloom to the front with an "open application" call: it opens a second, empty Coreloom window and leaves another process frontmost; every click is then refused. If clicks are refused, stop and tell the owner - do not ask for wider screen access (L17).
- Before the run the owner closes or disables desktop overlays (the NVIDIA GeForce overlay took the front and blocked the clicks) and leaves the one Coreloom window in front (L17).
