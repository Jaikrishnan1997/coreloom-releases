---
name: coreloom-cpi-pipeline
description: Use when an SAP Cloud Integration (CPI) interface is designed, reviewed, migrated from SAP PO or debugged on SAP's Pipeline concept (Pipeline v2 generic Step01-Step08 flows, Partner Directory entries, receiver / interface determination XSLT, JMS retries, EOIO, Virtual Landscape).
---
# CPI Pipeline concept: scenarios on SAP's generic pipeline flows

Source: cch-engineering/sap-cloud-integration-pipeline-concept-skill@2e87eb1 skills/sap-cloud-integration-pipeline-assistant (MIT), adapted for Coreloom.
Community, not SAP-verified; package behaviour was read from exported generic packages (Generic Inbound 1.0.9, Generic Pipelines 1.0.7, Generic Outbound 1.1.1, Templates 1.2.1, Oct 2026) - every version-specific line is [check on the system] against the deployed package.

Release scope: SAP Integration Suite, Cloud Integration (Cloud Foundry tenants, and Edge Integration Cell where stated). Backend side (IDoc, XI proxy, OData) on any S/4HANA / ECC release: `coreloom-integration`. Release differences go through `coreloom-release-gate`.
Contract, technology choice, idempotency and test rules stay in `coreloom-integration`; this skill adds only the Pipeline-specific design.

Coreloom's tools: `coreloom_cpi_packages`, `coreloom_cpi_read`, `coreloom_cpi_diff` (read flows and scripts), `coreloom_cpi_messages` / `coreloom_cpi_message` (MPL, custom status), `coreloom_cpi_groovy_run` (scripts with sample payloads), `coreloom_cpi_propose` (scenario flows, development / quality tenants only).
Partner Directory entries, security material and production deploys are a runbook for a person [check whether the connected Coreloom build can write Partner Directory].

## 1. Rules that always hold
- **Generic flows are SAP content:** never change the delivered generic packages. Only scenario-specific flows (Step01, Step03, Step07, custom exits) are built; a second pipeline is a copied package set with its own prefix.
- **Version first:** read the deployed package versions (`coreloom_cpi_packages`) before any rule below is applied; where a flow's script differs from this skill, the flow wins and the difference is reported.
- **Discovery gate before design** (section 2): ask only what is still open, never twice.
- **Simplest Partner Directory design first:** one configuration-scenario partner ID when no sender / receiver abstraction is needed; dedicated partner IDs only for stage aliasing, receiver-specific parameters or queues.
- **Every Partner Directory entry fully stated:** partner ID, entry type (Alternative Partner, String Parameter, Binary Parameter, Authorized User), ID, agency / scheme / identifier or value, purpose, required or optional, runtime, consuming step. Never "create a Partner Directory entry".
- **Placeholders only:** hosts, client IDs, credential names, queue names and payload values of a client are never written into a design or sent to the AI (masking); use `<Placeholder>`.
- **Determination XML is exact:** namespace, node names, capitalisation and hierarchy as the deployed package expects; if unknown, mark the XSLT illustrative and read the generic flow first.
- **Retries are per runtime:** JMS retry exists only in Fully Decoupled and Integrated Async; Integrated Sync has no JMS, no retry and no inbound conversion.
- **EOIO is not end-to-end:** the XI / IDoc Step01 only routes in-order messages to an exclusive queue or a ProcessDirect flow; that downstream flow owns the ordering.

## 2. Discovery gate (ask only what is missing)
1. Asynchronous or synchronous? 2. Fully Decoupled or Integrated Messaging Runtime? 3. One backend stage per tenant, or several stages on one tenant (Virtual Landscape, and which stage identification)? 4. Pattern: point-to-point, content-based routing, recipient list, interface split? 5. Deployed package versions. 6.
   Receiver / interface determination mode (rules in `references/partner-directory.md` section 3). 7. Does the sender interface carry a namespace? 8. Inbound conversion (Step03) needed - not asked for Integrated Sync. 9. XI / IDoc sender with ExactlyOnceInOrder: which EOIO route and which downstream consumer? 10. Sender or receiver parties (`<Party>.<System>`)?

## 3. Answer shape for a Pipeline design
Assumptions -> Step01 headers and properties (source, required, consumer) -> pipeline flow by step -> simplest Partner Directory option (expanded option only if useful) -> entry inventory -> routing XSLT or bypass -> JMS, ProcessDirect, retries, errors -> test and monitoring checklist (`testMode`, MPL custom status, DLQ) -> risks and version notes.
Each Partner Directory entry also as a small JSON block (fields per type in the reference) with a comment line outside the JSON.

## 4. You are about to X -> read
| You are about to | Read |
|---|---|
| choose a runtime, list Step01 headers, plan retries, queues, EOIO, outbound XI / IDoc Step08, custom exits, maintained-order interface split, or review an exported pipeline flow | `references/pipeline-runtime.md` |
| write Partner Directory entries, decide bypass vs XSLT determination, write the routing XSLT, set up Virtual Landscape, name partner IDs / flows / endpoints, handle `/` in interface names, migrate a PO XI scenario | `references/partner-directory.md` |
| design the contract, mapping table, error and retry policy, or the S/4 side of the interface | `coreloom-integration` |

## 5. Closing checklist
- [ ] deployed package versions read; version-specific behaviour confirmed in the flow
- [ ] every Step01 header has a source and a consumer; custom headers that must cross JMS are in `customHeaderProperties`
- [ ] every Partner Directory entry typed and complete; no `interfaceDetermination_<alias>` beside an XSLT `receiverDetermination`
- [ ] retry limit, DLQ and receiver-not-determined behaviour stated per runtime
- [ ] no client value in the design; production entries and deploys handed to a person
