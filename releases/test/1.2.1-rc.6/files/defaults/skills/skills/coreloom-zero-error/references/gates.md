# Engine gates: what each checks, who checks, what to do on a refusal (reference of coreloom-zero-error)

Read from the engine's gate code as it stands with pack 2.2 (gate lines of the plan card). The card names the checker of every line; "nobody" means the line did not run. This table explains the lines - the card is the truth.

## 1. Before the card (no write to the real objects)
| Card line | Checks | Checker | Limits | On refusal |
|---|---|---|---|---|
| Ready to deliver | helpers, package, transport, tools the plan needs are there | Coreloom + SAP look-ups | - | fix the precondition named; a missing helper is never a reason for another write route |
| Complete | every object the sources name exists in SAP or in the plan; plan fields filled | Coreloom + SAP look-ups | - | add the object or drop the reference |
| Dependencies / layers | layers L1-L13 computed from the sources; a missing lower object | Coreloom | per-layer runs are not built yet | add the missing object to the plan; re-read the dependency when your layers differ |
| Naming / DDIC | customer namespace, a data element for every field, client field first key, reserved words | Coreloom | new tables and structures only; no length, label or domain rules | `coreloom-ddic-build` |
| Text elements | text symbols and selection texts used against those delivered, lengths | Coreloom | executable programs | list every symbol and selection text in the plan (`coreloom-classic-ui`) |
| Policy | the client's security policy (packages, direct writes to SAP tables off, minimum clean-core level) | Coreloom policy | - | change the design; an exception is a person's decision on the card |
| Authorization | development and transport authorization of the user for each object | SAP, through a helper | for a write plan a missing helper blocks (it is not "not checked") | report to the developer; never another user or route |
| abaplint | parser errors at the system's release | Coreloom (abaplint) | parser only; programs, classes, interfaces, function modules; overruled by SAP's syntax check when that passes | fix the statement; if it is valid for the release and SAP's check passes the line becomes a warning - prefer the plain form |
| Syntax | SAP's syntax check on the unwritten source | SAP | changed objects one at a time against the active version of the rest; a new class / program / CDS / behaviour definition has no check before activation; cross-object dependencies inside one plan are "not fully checked" | fix what SAP names; for "not checked" parts apply the offline rules with extra care |
| Signatures | every CALL FUNCTION, method call, field reference and message against the signature cards | Coreloom (cards read from SAP) | dynamic calls, inherited and redefined methods, partial cards: "not checked" | apply exactly the fix the refusal names (parameter, type, card excerpt) |
| Where-used / Change & impact (G2) | impact set of each changed object from graph, live where-used and literal mentions; dispositions; DDIC change class safe / conversion / blocked | SAP where-used + Coreloom | - | every "must change with it" entry goes into the plan or choose the approach that avoids it; "blocked" stops the approach |
| Clean core (CC-1) | new SAP object usages against the released-object repository and design-time patterns; level against the policy minimum | Coreloom (repository file of the system's feature pack) | legacy usages never block; ATC cloud-readiness itself only after activation | released successor, wrapper with recorded gap, or an exception proposed for a person |
| CDS performance annotations | new views carry the performance annotations | Coreloom | - | set them from real row counts |
| Proven cause (E1) | a plan that fixes a runtime error names a concluded root-cause card and stays on its fix contract | E1 gate | - | no plan before the card is proven (`coreloom-evidence-first`) |
| Unchanged since analysis / Change map | the objects did not change in SAP since they were read; patches fit the current source | SAP version stamps | - | re-read and re-propose; never force |
| Frontend impact | RAP changes that a UI app depends on | Coreloom | warning only | name the app and its test in the plan |
| Rework rounds / Gate time | counters | Coreloom | - | see the retry rule |
| ATC pre-check (CC-3), existing code | SAP's ATC on the objects as they are (the baseline) | SAP | - | baseline findings are reported, never blocking |
| ATC pre-check (CC-3), new code | a class: SAP's ATC on the NEW code through a temporary local copy that is deleted again; every source: offline statement rules as hints | SAP (shadow copy) / Coreloom (offline rules) | shadow covers classes only; text symbols are not copied | findings at priority 1-3 block the approval: fix the code, propose again; accepting one is a person's audited exception |
| ATC pre-check (CC-3), a class that uses the plan's own dictionary objects | nothing before the card: SAP cannot compile the copy before those objects are active | SAP, in the staged run (section 2) | shown as "after the DDIC layer" | nothing to do before the card |
| **Error-free before SAP (Z1)** | the delivery contract over all lines above: each reads passed, NOT PASSED, not checked (why, who checks later), after the DDIC layer, or running | Coreloom delivery contract | fail = Approve closed in the app and refused by the engine | fix what the blocking line names and propose again; wait for a running pre-check |
| - not checked is never a pass | a warning whose check did not run; a failed or timed-out ATC pre-check (Approve starts it again, twice at most); the passes of a proposed plan the developer edited (its ATC pre-check runs again) | Coreloom | all read "not checked" | report these lines as not checked, never as passed |
| - a source that does not compile | a new class whose temporary copy SAP refuses to compile | SAP | never accepted by an exception (an ATC finding can be, by a person) | fix the code and propose again |
| - a change of an existing object | Signatures and abaplint also run on the ORIGINAL source: the same finding on the same code is "existing - not changed by this plan" (SAP's syntax check judges the whole new source) | Coreloom (before / after) | only findings the change adds or causes block | never rewrite or "fix" untouched legacy lines to please a gate; patch only what the requirement needs |
Functions, programs, CDS and behaviour definitions get SAP's real ATC only after activation.
Line length (255 characters) is a proven SAP limit for ABAP and metadata extensions and best practice for CDS, behaviour and service definitions, access controls and table sources (not yet proven live) - counted on the text SAP stores; it is checked on the text that is written and wrapped where possible; a long single literal is refused - split it.
Field lists, `on` conditions and `Prepare { }` validation lists: one item per line once there are more than 3.

## 2. After the approval
| Stage | Checks | On a finding |
|---|---|---|
| staged run (Z1): dictionary layer, then the code layer check | dictionary objects AND code in one plan: the dictionary layer is written and activated; then SAP checks the code layer BEFORE it is written (check run on changed sources, new function module in its group, class through a temporary copy) | a syntax error or blocking ATC finding stops the run: no code written, dictionary stays active |
| - after a stop | - | fix with `chg_revise` (`chg_status` lists the findings), run again: the dictionary is not written again, the code is checked again. "SAP's check did not run": do not revise, the developer presses Retry (after two such stops the run goes on, objects listed as not checked) |
| - not covered | new programs, interfaces, CDS and behaviour sources | their activation in the run is SAP's check |
| write + group activation | SAP's activation of each group, judged from the result body and the inactive list | fix the object SAP names, lowest layer first (`coreloom-activation`) |
| ATC on the written objects | new against baseline, blocking priority from the system | `coreloom-atc-repair-loop`, same approval, bounded rounds |
| ABAP Unit | tests of the changed objects | a red test is a finding of the change |
| publish, service answer, deploy test mode | binding published, metadata and one GET per entity set, UI deploy in test mode first | step failure is retried idempotently, then reported |

## 3. Not covered by any gate today (so you cover it)
New programs, interfaces, CDS and behaviour sources have no SAP syntax check before activation; a new class only when its copy can compile (alone before the card, or in the staged run after the plan's dictionary layer).
Cross-object errors inside the code layer of one plan; ATC on new code for anything but classes; UI5 lint, manifest and annotation checks before deploy; locks by another user and transport changes between card and run; runtime behaviour.
Design reference: the zero-error delivery design (Z1) and ATC-before-write (CC-3) documents of Coreloom.

## 4. Refusals by name
- MASK_ROUNDTRIP on a name, phone or plant value in a literal / comment: no such value in code - read it from TVARVC, a parameter table or the selection screen.
