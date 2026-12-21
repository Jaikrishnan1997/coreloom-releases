# Configuration knowledge: customizing as stored knowledge (CFG-1)

Read-only; nothing here changes customizing.

| Question | Tool |
|---|---|
| Where is X configured (text), which IMG activity maintains table T | `config_img_search` (client, text and / or table): IMG activity, view / view cluster / table, transaction, base tables with delivery class (live) |
| Build the client's configuration graph once | `config_graph_refresh` (client): bounded per call; PARTIAL = call again, it continues; restart starts over; links (switch on): package links |
| Which customizing a program / transaction depends on; which code reads table T; how P reaches T; built or stale | `config_graph_query` with template depends_on, read_by, neighbours, path or status, spelled like this (stored; depends_on of an SAP transaction may read TSTC / TFDIR once; also a BAdI, SMOD, CMOD project, enhancement); also `coreloom_health`, `coreloom_knowledge_status` |
| Is the customizing of T the same in 100 and 120 | `config_diff` (client, second client, table or maintenance view): key-wise, live |

Rules
- Name the client. Production is never read unless named and allowed by the owner; `config_diff` compares non-production clients.
- Reads pass the data-read policy and masking like `test_sql_select`; use stand-ins as given.
- The graph stores structure and counts only; masked rows only on request and when the client's policy gives rows to the AI.
- Incident: `incident_evidence` first; its customizing section probes what the graph says the code path reads. "Configuration graph: not built": `config_graph_refresh` once.
- Configuration question: `config_graph_query` before `config_img_search`, before single `config_entries` / `test_sql_select` reads.
- The graph knows only code the knowledge store holds; customizing read inside SAP code it does not hold is missing: say so, then trace / where_used.
