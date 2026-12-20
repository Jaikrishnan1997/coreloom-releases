# Read-only probes (fill the system-specific part of the graph)

All probes are READ-ONLY. Run in DEV first; repeat per client / per customer system. Each result becomes a graph fact with `confidence: probe-verified` and a timestamp.

| # | Probe | How (read-only) | Fills |
|---|---|---|---|
| P1 | Installed components and SP levels | ADT `GET /sap/bc/adt/system/components` (empty body = unsupported); fallback `SELECT * FROM cvers` | SystemProfile, Component |
| P2 | ABAP release id | Map SAP_BASIS (758) to abaplint release table (`seed/abap_releases.json`, anchor v793) | Release |
| P3 | S/4 FPS level | Read S4CORE release/SP from P1; choose `objectReleaseInfo_PCE2023_<n>.json` | which released-object file applies |
| P4 | ATC variants and default | ADT `GET /sap/bc/adt/atc/customizing`; list variants in SCI; record the variant the transport release uses and the blocking priority | AtcVariant, SystemProfile.atcBlockingPriority |
| P5 | ATC check on a known-bad sample | run ATC (3 calls: worklists, runs, worklist) on a sandbox object with one SELECT *, one empty-FAE, one hard-coded text | which findings really appear on 758 (not assumed) |
| P6 | ATC quick fixes | `POST /sap/bc/adt/quickfixes/evaluation` on a finding location; see if ATC findings return `automatic=true` | per-check "has SAP quick fix" flag |
| P7 | Release states on the system | ADT `GET /sap/bc/adt/repository/informationsystem/releasestates`; API State of 20 sample objects vs the FPS json | agreement between snapshot file and live system (notes 3565942, 3449860 applied?) |
| P8 | Language version per package | read TRDIR/package attributes of the test and sandbox package | which language version new objects get |
| P9 | Naming policy | existing Z objects by type (prefix/length), package naming, transport layer; client field names used in custom tables | NamingRule nodes |
| P10 | Activation behaviour | in the sandbox package create a header/item CDS pair + BDEF; try single vs group activation via ADT `POST /sap/bc/adt/activation` with preaudit; record which fail alone | ActivationRule edges (mustActivateWith) |
| P11 | DDIC change behaviour | sandbox domain + data element + table with 0 rows and with rows; lengthen CHAR, shorten CHAR, change type; record ADT/DD messages and what fixes them (quick fix payload, DB adjust method) | R015 recipe regexes, DDIC planner thresholds |
| P12 | Syntax-check response | `POST /sap/bc/adt/checkruns?reporters=abapCheckRun` on a deliberately wrong inactive source | parser fixtures |
| P13 | Async activation | `POST /sap/bc/adt/activation/runs` exists? result XML shape | choose sync vs async path |
| P14 | Clean-core API check | pick 10 objects the team uses (BAPIs, FMs, tables); look up state in PCE2023_1 file and in live API State | sample for Cloudification agreement |
| P15 | Table-function client handling (open contradiction, pack 2.2) | three table functions over one small client-dependent Z table, variants (a) (b) (c) as defined below the table; record SAP's exact activation messages and `test_sql_select` row counts in the logon client vs a direct count | which form 7.58 here accepts, whether other clients leak; closes recipe R002 |

P15 variants, each with its AMDP class, activated as one group: (a) client-dependent with the session-variable algorithm, NO client parameter, the AMDP filters by the CDS session client;
(b) no algorithm annotation (default), first parameter of type client annotated as the client system field, the AMDP filters by that parameter;
(c) no client-handling annotation at all, first return element the client, the AMDP filters by the session client.

Probes P10, P11 and P15 write objects, so they run only in the test package the client rules allow, on a plan someone approves, in DEV only, never production.
