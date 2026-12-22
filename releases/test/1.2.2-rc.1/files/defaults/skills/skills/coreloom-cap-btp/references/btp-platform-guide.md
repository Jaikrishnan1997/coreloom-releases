# BTP platform choices and ABAP environment operations (reference of coreloom-cap-btp)

Status: restated in own words from SAP Help Portal "SAP BTP Developer's Guide" (slices 1-3), read 29 Nov 2026; unproven on S/4 and in Coreloom projects. In this export the product appears as "SAP Business AI Platform, ABAP environment" (earlier SAP BTP ABAP environment): check the current name before quoting it.

CAP-or-RAP first decision: `SKILL.md` section 1. MTA, `cds up`, GitHub Actions, Cloud Logging facet: `deploy-mtx-tools.md`. Destinations, S/4 calls: `s4-integration-events.md`. XSUAA / IAS, audit log: `data-security.md`.

## 1. CAP vs ABAP Cloud per capability

| Capability | CAP on BTP | ABAP Cloud (ABAP environment or S/4 on-stack) |
|---|---|---|
| IDE | SAP Business Application Studio, VS Code, IntelliJ | ADT for Eclipse (BAS only for Fiori parts) |
| Delivery | SAP Continuous Integration and Delivery + SAP Cloud Transport Management | software components (Manage Software Components app, gCTS), ATC in the pipeline, Landscape Portal for partners |
| Persistence | SAP HANA Cloud, HANA Data Lake Files for objects | ABAP-managed HANA, reachable only through ABAP (ABAP SQL, ABAP-managed DB procedures, ABAP SQL Service for outside clients); NSE, secondary indexes, simple partitioning |
| Client library | SAP Cloud SDK | Service Consumption Model (local ABAP APIs for OData, SOAP, RFC) |
| Connectivity | Connectivity + Destination service, Cloud Connector | Communication Management (systems, arrangements, scenarios), Cloud Connector; native RAP events |
| Entry point | SAP Build Work Zone + HTML5 Application Repository | own Fiori launchpad |
| Jobs / logs | SAP Job Scheduling Service, Cloud Logging | Application Jobs, Application Logs built in |
| Roles | technical roles in role collections (Authorization and Trust Management) | business roles in Access Management |
| Credentials | SAP Credential Store | Communication Management; technical users with mTLS or basic auth |
| Security log | Audit Log service (also read access logging) | Manage Security Audit Log app |
| Monitoring | Cloud ALM (OpenTelemetry libraries, Java / Node on CF) | Cloud ALM, Technical Monitoring Cockpit (workload, outbound, SQL) |

- Both: Identity Authentication IdP, Cloud Integration for mediated flows, Master Data Integration for master data, Alert Notification. Prefer a BTP service (Feature Flags, Document Management, Object Store, Task Center, Automation Pilot) over homegrown code.
- Events: Event Broker is now SAP Cloud Application Event Hub (CAP yes, ABAP Cloud no); Integration Suite advanced event mesh stated as unsupported by both.
- Analytics on ABAP data: ABAP SQL Service + ABAP ODBC driver or HANA Cloud ABAP SDA adapter; InA for analytic CDS.
- ABAP environment built-in reuse: application jobs, logging, forms, mail, change documents, workflow; use them, not a CAP side app.
- CAP life span: plan at least 5 years against the supported Node / Java versions.
- UI order for both stacks: Fiori elements OData V4, then Flexible Programming Model (custom actions, pages, building blocks), freestyle SAPUI5 only when unavoidable.
- Extension rule: keep the core lean; a new field is an in-app extension, not a BTP app. Side-by-side only for decoupled lifecycle, new user groups, own scaling, hub or partner SaaS, and only after released APIs and events are confirmed. Plain CRUD needs no domain-driven design.

## 2. Runtime: Cloud Foundry or Kyma

| Point | Cloud Foundry | Kyma |
|---|---|---|
| Metering starts | first app deploy (runtime memory used) | when Kyma is ENABLED (cluster created), before any app runs |
| Packaging | MTA archive, one archive to several subaccounts | Helm chart and container image |
| Connectivity proxy | shared part of the Connectivity service | native Kyma modules (connectivity proxy, transparent proxy) |
| Resilience | several instances, spread over availability zones by the platform | Istio resiliency (separate guide) |

- Trap: Kyma left enabled for a PoC or trial bills with nothing deployed; disable it when idle.
- Without MTA on CF, deploy is manual (BAS or cockpit upload).

## 3. Connectivity services

- Cloud Connector: reverse-invoke proxy in the customer network, no inbound port; identified by subaccount plus Location ID (needed with several).
- Destination service: URL, credentials, certificates, headers and token retrieval at runtime (also X.509 renewal through SAP Cloud PKI). Add the Connectivity service only for on-premise targets.
- Connectivity proxy is built in for ABAP environment, S/4HANA Cloud and IBP; on plain Kubernetes install it and pair it with a subaccount.
- Transparent proxy (Kyma module, also Kubernetes): destinations become local Kubernetes services with auth and user propagation handled. Prefer it in Kubernetes to calling the Destination service by hand.
- Service channels run on-premise into cloud: RFC into an ABAP Cloud or S/4HANA Cloud tenant host, DB tools to HANA.
- ABAP environment: connectivity and destinations are native; pair the Cloud Connector with the region of the ABAP system.

## 4. Security and credentials

- Secrets (API keys, DB credentials) go to SAP Credential Store, never into code or MTA descriptors.
- Pipeline: code scanning and security tests (CAP query rules: `data-security.md`).
- Audit log events are digitally signed by BTP.

## 5. CI/CD and Terraform

- SAP Continuous Integration and Delivery: predefined pipelines for 3 job types: CF environment (Fiori + CAP), SAP Fiori for ABAP platform, Integration Suite artifacts; transport hand-over to Cloud Transport Management built in.
- Setup: enable the service, assign Administrator or Developer; only Administrators set credentials, repositories (GitHub, GitLab, Bitbucket Server, Azure Repos), webhooks, timed triggers.
- Terraform for Kyma: provider "SAP/btp" (shown as ~> 1.18.1, check), "devops-rob/terracurl", and the kyma-project module terraform-btp-kyma-environment; files main.tf, provider.tf, variables.tf, outputs.tf, terraform.tfvars.
- Technical user must be a platform user (invited through a custom Cloud Identity Services tenant trusted at global account level): Subaccount Administrator for an existing subaccount, Global Account Administrator to create one.
- Variables seen: "BTP_NEW_SUBACCOUNT_NAME", "BTP_NEW_SUBACCOUNT_REGION", "BTP_KYMA_PLAN" (default azure), "BTP_KYMA_REGION" (default westeurope), "BTP_KYMA_CUSTOM_ADMINISTRATORS".

| Trap | Cause | Fix |
|---|---|---|
| parallel CI runs corrupt state | local state file | remote backend (Terraform Cloud, S3, GCS, Azure Blob) |
| kubeconfig.yaml / CA.crt in git | flags "store kubeconfig locally" / "store cacert locally" | never commit; keep in a secret store |
| bot password leaked | plain variable | secret store such as Vault |
| whole landscape gone | `terraform destroy` removes all in state | never with -auto-approve locally |


## 6. Observability

- Central layer SAP Cloud ALM; local layer SAP Cloud Logging (OpenSearch based: logs, metrics, traces from CF and Kyma, API ingestion for others). OpenTelemetry for custom telemetry.
- Cloud ALM libraries (Java, Node on CF): real user, health, integration / exception, job and automation monitoring. Custom apps send directly; SAP products go through a Data Collector Runtime.
- Cloud Logging: log analytics, tracing on the four golden signals (latency, traffic, errors, saturation), runtime metrics, dashboards, alerts; Alert Notification routes to email, SMS, chat.

## 7. Resilience

- CF: run at least 2 instances. With 3 zones a zone failure removes about a third of instances until rescheduling: size for N-1 zones.
- Remote-call resilience in code: `s4-integration-events.md`.

## 8. Work Zone entry points (multitenant SaaS)

| | Central entry point | Local entry point |
|---|---|---|
| Consumer needs | own Work Zone (standard or advanced plan) | nothing |
| App router | managed | standalone (extensible) from the provider |
| Site | consumer administers, can change spaces / pages | provider-managed, fixed layout, no groups |

- Central when consumers need layout control; local for simple provider-run SaaS.

Single-tenant apps and S/4 content in SAP Build Work Zone (standard edition)
- An HTML5 app reaches a Work Zone site through the HTML5 Application Repository: `manifest.json` needs `sap.cloud.service` (equal to the value on the content-deployer destinations) and at least one `sap.app.crossNavigation.inbounds` entry (semantic object + action) - without them the app is not offered as content or has no tile.
- Prefer the managed application router of Work Zone over an own app router unless own routes or middleware are needed; the backend destination then carries `sap.cloud.service` and token-service settings, and the app's `xs-security.json` allows the launchpad redirect URIs [check on the system].
- Users need the site role collection (e.g. `Launchpad_User` or the site-specific one) plus the app's own role collections; a missing site role means an empty launchpad.
- Content federation of an on-premise S/4HANA: expose roles / catalogs in S/4 with transaction /UI2/CDM3_EXP_SCOPE, then two BTP destinations - design-time (content import) and runtime (app start, usually principal propagation through the Cloud Connector) - added as a content provider in the Work Zone channel manager; never one destination for both.
  The S/4-side exposure and the destinations are a person's configuration task.

## 9. Third-party cookies, free tier, trial

- BTP uses third-party cookies for service management and SSO; Chrome / Edge removal can break logon and sessions. Test apps; fixes per SAP Note 3409306.
- Free tier: 30+ services, upgradable to paid; allowed under BTPEA, CPEA, pay-as-you-go. One free plan each for CF and Kyma per global account, assigned to one subaccount at a time (entitlements in cockpit). HANA Cloud free tier 16 GB memory (check limits and licence). Trial: 90 days.

## 10. ABAP environment operations

- Landscape: start with DEV; default 3 systems (DEV, QAS, PRD); 5 systems (DEV, COR, TST, QAS, PRD) for larger teams with parallel corrections.
- Sizing: productive minimum 1 ABAP Compute Unit (16 GB) + 2 HANA Compute Units (16 GB each); 1 ACU serves about 1,000 active users a day. Manual scaling in cockpit: ACU without downtime, HCU near zero.
- Elastic scaling: parameter "elastic = true", since release 2402, consumption-based contract only; app servers scale between 1 ACU and the set maximum in server-size steps; one server cannot grow vertically beyond 0.5 ACU.
- Hibernation (Landscape Portal app "Manage System Hibernation"): stopped system uses no ACU and minimal HCU. Trap: opening the launchpad does NOT wake it; restart in the app. SAP starts it for upgrades and hotfixes. Free-tier systems stop nightly (no schedule).
- Upgrades: preparation in a shadow layer (transports and tenant lifecycle blocked), takeover about 10-40 min downtime (about 1 min for a hotfix collection), postprocessing. Pre-upgrade: nominate non-development systems in Landscape Portal up to 4 weeks early for regression tests; no early features.
- Transport: gCTS through Manage Software Components, DEV to TEST to PROD within one global account; unit is the software component (managed git repo). abapGit only to migrate on-premise code in, for backup or export at decommission; NOT for system-to-system transport inside BTP.
- Products: across global accounts (even DEV and PROD in separate accounts) build a Product in Landscape Portal. Add-on: installed in the customer's own ABAP environment via Landscape Portal (PartnerEdge Build contract, SAP Store); multitenant SaaS runs in the partner's account.
- Namespace: a registered ABAP namespace is mandatory for all objects of a Product; Y/Z only if everything stays in one global account with Manage Software Components.
- ATC governance: central ATC system connected to DEV and QAS, blocking mode in DEV for priority 1 and 2 findings. Copy `ABAP_CLOUD_DEVELOPMENT_DEFAULT` (also runs ABAP Unit) and add: Allowed SAP enhancement technologies, Usage of APIs, Critical statements.
- Optional Code Vulnerability Analyzer: separate licence (another chapter says no extra licence: check). Variants and pragmas in the ATC Configurator app.
- Legacy code: Custom Code Migration app or "Analyze Custom Code" with exemptions / baselines; new code always clean; measure ABAP Unit coverage before release.
- Extensibility is opt-in: the original BO or service must enable each option. Joule for Developers and ABAP AI SDK: license activation per SAP Note 3571857 (Private Edition availability: check).

## 11. Closing checklist

- [ ] Each capability mapped to the CAP or ABAP Cloud service in section 1; no homegrown replacement for a BTP service
- [ ] Runtime chosen with metering known; Kyma disabled when idle
- [ ] Connectivity path named (Cloud Connector + Location ID, destination, transparent proxy); secrets only in Credential Store
- [ ] Terraform state remote, kubeconfig and passwords out of git; at least 2 CF instances sized for N-1 zones
- [ ] Logon tested without third-party cookies (SAP Note 3409306)
- [ ] ABAP environment: gCTS for transports, registered namespace for Products, blocking ATC on the copied clean-core variant, hibernation and upgrade windows planned
