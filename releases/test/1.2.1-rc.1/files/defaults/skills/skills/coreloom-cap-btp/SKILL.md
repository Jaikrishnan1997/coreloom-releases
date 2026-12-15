---
name: coreloom-cap-btp
description: Use when building, changing or reviewing an SAP Cloud Application Programming Model (CAP) app on SAP BTP in Coreloom - CDS models and services in Node.js or Java, SAP HANA Cloud, XSUAA / IAS security, MTA / Cloud Foundry or Kyma deploy, multitenancy, and side-by-side extensions of S/4HANA (remote OData, destinations, business events). ABAP-side work stays in coreloom-abap-coding.
---
# CAP on SAP BTP: side-by-side apps and S/4HANA extensions

Release scope: the S/4 side of an extension (which released APIs and events exist, on-premise vs Public Cloud) comes from `coreloom-release-gate`; the CAP side follows the project's own @sap/cds version.

Status: restated in own words from SAP's public CAP documentation (cap.cloud.sap, read 29 Nov 2026, @sap/cds 9 / 10 era); not yet proven in Coreloom's own projects. Lines marked "check", "beta" or "deprecated" must be confirmed against the project's installed versions (`cds version`) before they are relied on.

Coreloom's tools: CAP projects live in the workspace (`coreloom_ws_list`, `coreloom_ws_read`, `coreloom_ws_search`, `coreloom_ws_write`, `coreloom_ws_edit`).
The S/4 side is read with the usual SAP tools (`coreloom_api_find`, `coreloom_api_metadata` for the service to import). Coreloom has no BTP deploy or subaccount tool: deploys, service instances, role collections and trust settings are a runbook for a person, never done by an agent.

## 1. CAP or ABAP? Decide first
| Need | Choice |
|---|---|
| logic on S/4 data inside the S/4 system, on-stack, same LUW | ABAP Cloud / RAP (`coreloom-abap-coding`), not CAP |
| new app with its own data, users outside S/4, own release cycle, multitenant SaaS | CAP on BTP |
| side-by-side extension reading / writing S/4 through released APIs | CAP with a remote service on the released OData / SOAP API (`coreloom-integration` for the contract) |
| reaction to S/4 business events | CAP messaging (Event Mesh / Event Hub), after checking the event is published by this release |
State why the rows above the chosen one do not fit. Clean core (`coreloom-clean-core-verdict`): a CAP extension may only use released S/4 APIs and events, never tables, unreleased function modules or screen scraping.

## 2. References (read the one for the task before writing)
| Task | Reference |
|---|---|
| project layout, CDS entities, aspects, associations, annotations, services, Node.js handlers, cds.ql, OData V4 / V2, Fiori elements and drafts | `references/cds-model-services.md` |
| SQLite / HANA Cloud / PostgreSQL, HDI, schema evolution, test data, authentication (mocked, XSUAA, IAS), `@requires` / `@restrict`, data privacy, audit log | `references/data-security.md` |
| consuming S/4 (cds import, remote services, destinations, Cloud Connector, mocking), federation / replication, outbox, RFC, messaging and S/4 business events, OpenAPI / AsyncAPI | `references/s4-integration-events.md` |
| cds CLI, profiles, `cds bind` hybrid testing, MTA and Cloud Foundry, Kyma / Helm, CI/CD, multitenancy (@sap/cds-mtxs), extensibility, feature toggles, plugins, troubleshooting | `references/deploy-mtx-tools.md` |
| CAP Java (Spring Boot, event handlers, CQL in Java, change sets, errors, remote services, testing) | `references/java-services.md` |
| CAP or ABAP Cloud per capability, Cloud Foundry or Kyma, connectivity services, Terraform, observability, Work Zone entry points, BTP ABAP environment operations (gCTS, namespaces, ATC governance, hibernation) | `references/btp-platform-guide.md` |

## 3. Rules that hold in every CAP task
- Model with `@sap/cds/common` aspects and types; one service per use case as projections; UI and auth annotations in separate `annotate` files.
- Access is only authenticated by default: every service, entity and action gets `@requires` / `@restrict`, and child entities of deep writes are checked by own code.
- Never build query strings from input (cds.ql tagged templates in Node, `CQL.val` in Java); no module-level state (tenants share the process).
- S/4 reads are delegated by own `on READ` handlers with a limit; CAP never forwards queries by itself. Writes to S/4 go through the outbox and must be idempotent.
- Outbound auth only through destinations / principal propagation; never hand-written token code. CAP does not evaluate S/4 authorization objects.
- The CAP MCP and agent plugins (`@cap-js/mcp`, `@cap-js/agents`) must not proxy or expose SAP application APIs such as S/4 (SAP API policy); they serve the project's own services only.
- No data loss on deploy: no renames or narrowing in the model, HDI `undeploy.json` reviewed, tenants upgraded after every deploy in a multitenant app.
- Secrets never in `package.json`, `.cdsrc.json` or the repository; check `cds env --profile production` before a build.

## 4. Order of work
1. Contract and S/4 API (released, version, auth) per `coreloom-integration` section 1.
2. Model and services, then handlers, then UI annotations; local loop with SQLite and mocked auth / mocked remote service.
3. Hybrid test against the real services (`cds bind`), then the deploy runbook for a person.
4. Final report per `coreloom-evidence-report`: what was run (`cds build`, tests), what was only written.

## 5. Closing checklist
- [ ] CAP chosen over ABAP / RAP for a stated reason; only released S/4 APIs and events used
- [ ] every entity and action has an access rule; deep-write children checked
- [ ] remote reads delegated with limits; writes queued and idempotent
- [ ] no secret in the project; production profile checked
- [ ] "check" / beta items confirmed against the installed versions or named as open
