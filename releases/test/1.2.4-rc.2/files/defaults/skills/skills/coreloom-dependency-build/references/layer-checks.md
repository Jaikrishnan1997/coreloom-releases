# Layer checks and the end-to-end test (reference of coreloom-dependency-build)

Read after a run ended and before you report "delivered", and for the proof plan of a new plan.

## 1. Checks of each layer (what a human would look at)
Coreloom does not run these per layer yet (the staged run checks the code layer's syntax and ATC before the write, section 3 of the skill). After the run, do them bottom-up with the tools named and report each as ran or could not run.
| Layer | Proof |
|---|---|
| DDIC | active, no pending nametab, table on the database, dependants still active |
| CDS | data preview answers, access control active, annotations resolve |
| classes / pool | syntax, activation log clean, ATC of the layer against the baseline (`test_atc`), unit tests |
| behaviour definition | active, draft table matches, every declared action / determination / validation has its handler |
| service | published, metadata answers, one GET per entity set (`test_odata_get`) |
| app | build and lint clean, deploy test mode, preview opens without console errors (`coreloom_preview_start`, `coreloom_browser_open`) |
| launchpad | tile resolves to the app |

## 2. End-to-end test before saying "done"
- With a service or app: open it, run the main action, save twice in a row on two different child rows (the ETag / 412
  check), read the result back. DEV test data only; QA tests follow the QA testing rules.
- Without one: run the unit tests or the report the assessment named.
- A failure here is a finding like any other: find the layer that causes it, fix forward.
