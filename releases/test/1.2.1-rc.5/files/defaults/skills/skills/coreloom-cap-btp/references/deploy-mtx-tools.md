# CAP deploy, multitenancy and tools (reference of coreloom-cap-btp)

Status: restated from SAP's CAP documentation (cap.cloud.sap, read 29 Nov 2026), own wording, unproven in Coreloom's own projects.

Modelling in `cds-model-services.md`, auth/HANA in `data-security.md`, S/4 calls and events in `s4-integration-events.md`, Java runtime in `java-services.md`.

## 1. cds CLI essentials

- Install `npm i -g @sap/cds-dk` (Node LTS; Java also SapMachine + Maven). `cds version` shows the stack (docs show cds 10.2, Node 24 - check). Keep both packages current.
- Design-time API (`require('@sap/cds-dk')`) is a devDependency only; never load it at app runtime.

| Command (alias) | Use |
|---|---|
| `cds init <p> --nodejs\|--java --add <facets>` | new project |
| `cds add (a) <facet,...>` | add config, e.g. hana, xsuaa, ias, mta, kyma, multitenancy, extensibility, toggles, approuter, destination, data, http |
| `cds watch (w) [--profile p] [--with-mtx]` | dev server with mocks, live reload |
| `cds build (b) --production` | production artefacts into `gen/` |
| `cds deploy (d) --to hana\|sqlite` | push schema |
| `cds up [--to cf\|k8s]` | build + deploy in one step |
| `cds bind (y)` | hybrid testing (section 3) |
| `cds env get <key> [--profile p] [-b]` | effective config |
| `cds compile <m> -2 edmx\|sql\|hana\|xsuaa\|openapi` | compile |
| `cds debug [<app>]` | local or remote (CF / `--k8s`) debug via SSH |
| `cds subscribe/unsubscribe/upgrade`, `login`, `pull`, `push` | MTX and extensions |
| `cds lint` | CDS Lint (`@sap/eslint-plugin-cds`) |
| `cds upgrade` | beta: migration help to cds 10 (pattern scan, false positives) |

- `cds add <facet> -p <npm-pkg>` installs a plugin and runs its facet. `cds export srv/x.cds` builds an API client package for CAP-to-CAP use (prefer it over exchanging EDMX between CAP apps).
- Java: `mvn cds:watch`; cds-dk as devDependency via goal `npm` (`install-cdsdk` deprecated); sidecar cds-dk version must match.

## 2. Configuration, profiles, build

- `cds.env` merges (low to high): defaults, `~/.cdsrc`, `.cdsrc.*`, package.json `cds`, `.cdsrc-private.json`, `.env`, `.<profile>.env`, `CDS_CONFIG`, process env, `VCAP_SERVICES`, `~/.cds-services.json`. Env vars use underscores ("cds_requires_db_kind"); dots only inside `.env`.
- Profiles: `[development]` (default when not production), `[production]` (`--production`, `NODE_ENV`, `CDS_ENV`), custom like `[hybrid]`. Keep landscape values out of static config.
- `cds build` tasks come from config (`for`: hana, nodejs, java, mtx-sidecar, mtx-extension); omit `model` in own task entries. Node target `gen/`; Java writes `db/src/gen`.
- Trap: `.cdsrc.json` / `.npmrc` in root or `srv/` are copied to `gen/srv` and ship to production; `.env` and `default-env.json` never ship. Verify with `cds env --profile production` in `gen/srv`.
- TypeScript: `cds add typescript`; production precompiled by `cds build`, never ship tsx/ts-node. `cds add typer` types (`#cds-models/*`): generate in CI, do not commit.

## 2a. Major cds upgrades (9 and 10)
Source: DanKromp/skillOverflow@bfea988 (Apache-2.0), community, not SAP-verified: every line [check on the system] against the project's `cds version` and its CAP release notes.
Order: one major at a time (8 -> 9 -> 10); upgrade the whole family together - `@sap/cds`, `@sap/cds-dk`, `@sap/cds-mtxs`, `@cap-js/sqlite` / `@cap-js/hana` / `@cap-js/postgres` on their matching majors; a mixed set fails at runtime. Then `cds compile '*'` with zero errors, all tests green, deploy to a non-production space first.
To cds 9:
- `@sap/xssec` 4 is required; remove the xssec compatibility flag (xssec_compat) and other compatibility flags (old OData adapter, old parser) before the upgrade.
- Database services: `@sap/cds-hana` -> `@cap-js/hana`, `@sap/cds-sqlite` -> `@cap-js/sqlite`, `cds-pg` -> `@cap-js/postgres` (also in devDependencies used by tests).
- Old `@sap/cds-mtx` -> `@sap/cds-mtxs` (the old package and its migration command are gone in later majors).
- Stricter compiler: annotation expressions in parentheses, annotations on unknown artifacts or duplicate element extensions are errors.
- Handlers must not assume which column caused a unique-constraint violation; map the database error to an own 409 message.
- Renamed APIs found in projects: `cds.User.tokenInfo` -> `authInfo`; draft protection setting moved under `cds.security.authorization`.
To cds 10:
- Node.js 22 or later (24 recommended); CAP Java 5 with JDK 21+, Spring Boot 4, Spring Security 7, Maven 3.9.14+ (already in `java-services.md`).
- Run `cds upgrade` (beta) for a list of findings; expect false positives.
- Write results changed (see `cds-model-services.md` section 7); `srv.entities` is a property, not a function.
- Direct requests to the active instance of a draft-enabled entity bypass the draft choreography by default; handlers on draft entities must expect both paths, or the old behaviour is configured back explicitly.
- Several third-party libraries were replaced by Node built-ins (fetch, node:sqlite); BTP destination OAuth in production may still need the SAP Cloud SDK HTTP client added explicitly.
- Tests: `@cap-js/cds-test` runs with node --test, Jest or Vitest; new projects lean to Vitest.

## 3. Hybrid testing (cds bind)

- `cds bind db --to <hana-inst>` (creates a service key), `cds bind -2 a,b`, `cds bind -a <app>` (all bindings of a deployed app), Kyma `--on k8s`. Stores pointers only (no secrets) in `.cdsrc-private.json` under profile `hybrid`.
- Run: `cds watch --profile hybrid`; Java or any tool: `cds bind --exec -- <cmd>` (builds VCAP_SERVICES). Inspect: `cds env get requires.db.credentials --profile hybrid --resolve-bindings`.
- Bind `destination` + `connectivity` this way to reach S/4 (on-prem via Cloud Connector) from a laptop. One profile per landscape (`cds bind --profile`). Needs valid `cf login`.

## 4. MTA build and Cloud Foundry

- Prereqs: HANA Cloud running + `hdi-shared` entitlement, CF space, `mbt` (GNU make on Windows), `cf` CLI v8+ with `multiapps` and `html5-plugin`.
- Prepare once: `cds add hana,xsuaa,mta` + UI facet: `portal` (multitenant), `workzone-standard`, `approuter`, `app-frontend` (beta, single tenant). Re-run `cds compile --to xsuaa` after changing auth annotations.
- Deploy: `cf login --sso`, `npm install --package-lock-only`, `cds up` (= `mbt build` + `cf deploy`); landscape values via `cds up --overlay x.mtaext`. Default role collection `admin-<org>-<space>` must be assigned.
- Java: SAP Java Buildpack 2 ("sap_java_buildpack_jakarta"); production profile maps to Spring profile `cloud` (index page and mock users off - never re-enable); Maven profile `production` in mta build command.
- S/4 OData via destinations needs `@sap-cloud-sdk/connectivity`, `http-client`, `resilience`.
- Traps: no index page in cloud (ship a Fiori app); trial HANA stops daily; freeze lock files.

## 5. Kyma / Helm

- Needs cluster, own container registry (BTP has none), Docker, `kubectl`, `pack`, `helm`; HANA Cloud mapped to the namespace.
- `cds add kyma` creates `chart/` (values.yaml etc.); set `domain`, `image.registry`, `imagePullSecret.name`, repository in `containerize.yaml`. Deploy `cds up -2 k8s -n <ns>`.
- BTP services via chart (built-ins, e.g. xsuaa, destination, hana) or a `service-instance` alias; `fromSecret` for CF service keys. Connectivity needs Kyma modules connectivity-proxy, transparent-proxy, istio.
- Customise by copying generated files into `chart/`. Traps: Work Zone single-tenant only; private registry needs a read-only technical user.

## 6. CI/CD, health, observability

- `cds add github-actions`: staging on push to main, production on release. CF vars `CF_API`, `CF_USERNAME`, `CF_ORG`, `CF_SPACE`, secret `CF_PASSWORD`; Kyma secret `KUBE_CONFIG`. Alternatives: SAP Continuous Integration and Delivery, Project Piper. Check entitlements in the target subaccount.
- CI bindings: `export cds_requires="$(cds env get requires --resolve-bindings)"`.
- Health: Node `/health`; Java `/actuator/health/liveness|readiness` (expose only `health`, no details). CF readiness checks: page says not yet supported by CF CLI/MBT (check).
- Logging: Node `cds.log('id')`, `DEBUG=sql,remote`; JSON in production; bind SAP Cloud Logging. CAP forwards `x-correlation-id` on outbound calls (S/4 tracing). OpenTelemetry: `cds add cloud-logging --with-telemetry`.

## 7. Multitenancy (@sap/cds-mtxs)

- `cds add multitenancy`: adds `@sap/cds-mtxs`, `[production]` multitenancy, a `[with-mtx]` profile, sidecar `mtx/sidecar` (Java: `cds-feature-mt`, `cds.multi-tenancy.sidecar.url`). MTX is Node-only, so Java always runs the sidecar.
- Services: `cds.xt.SaasProvisioningService` (`/-/cds/saas-provisioning`), `DeploymentService`, `ModelProviderService`, `ExtensibilityService`, `JobsService`. Presets `in-sidecar` / `from-sidecar`.
- Local loop: `cds watch mtx/sidecar` (4005); `cds watch --with-mtx`; `cds subscribe t1 --to` the local sidecar URL (port 4005); `cds upgrade t1 --at ...`. One SQLite file per tenant; SQLite upgrade drops data, HANA evolves schema without loss.
- Cloud: subscribe in BTP cockpit; on CF map the route yourself: `cf map-route <app> <domain> --hostname <subdomain>-<saasApp>` (63-char DNS label). Kyma needs no route.
- Upgrade all tenants after each deploy: `cds-mtx upgrade '*'` as MTA task hook (before-start phases), CF task, Kubernetes job, or POST `/-/cds/saas-provisioning/upgrade`. `"*"` covers only SUBSCRIBED tenants. Java: `Deploy` main class (exit 0 ok, 1 tenant failed) via `cf run-task`.
- HANA TMS v2: plan `hana-multitenancy` only; `cds.requires.cds.xt.DeploymentService.hdi.create.hana_tenant_prefix` is mandatory and unique per app instance; optional "database_id". Unsubscribe does not delete the HANA tenant.

```json
{ "cds": { "requires": { "cds.xt.DeploymentService": {
  "hdi": { "create": { "hana_tenant_prefix": "myapp-dev" } } } } } }
```

- SaaS dependencies (Destination, Connectivity, Audit Log, Event Mesh, HTML5 Repo, Portal) are switched on in the sidecar `cds.requires`; a multitenant app calling S/4 through destinations needs Destination/Connectivity dependencies. Java: Destination dependency must be enabled explicitly.
- Hooks: Node `mtx/sidecar/server.js` with `cds.on('served')` and before/after on DeploymentService; Java `@Before/@After` on SUBSCRIBE/UPGRADE/UNSUBSCRIBE. Subscribe may be called repeatedly: idempotent handlers. Technical tenant `t0` must exist (`lazyT0` defers it).
- Deprecated: `@sap/cds-mtx` (`/mtx/v1`, `cds.on('mtx')`) and Java classic MTX - recognise old projects only. Migrate: swap packages, saas-registry URLs to `/-/cds/saas-provisioning/...`, role `ExtendCDS` becomes `cds.ExtensionDeveloper`, `cds migrate "*"`; no model changes during migration; upgrade after migration.

## 8. Extensibility and feature toggles

- Tenant extensions: `cds add extensibility` (multitenant app). Restrict in sidecar `cds.requires.cds.xt.ExtensibilityService`: `element-prefix` (e.g. `x_`), `namespace-blocklist`, `extension-allowlist` (`for`, `kind`, `new-fields`, `new-entities`, `annotations`). No allowlist = no extensions. `@restrict`, `@requires`, `@cds.persistence.*`, `@path` and similar are blocked by default.
- Extension flow: `cds login`, `cds pull --from <url>` (base model into `.base`), `extend Entity with {...}` + UI annotations, `cds watch`, `cds push --to <url>` (test tenant, then prod). App router route `^/-/cds/.*` to the MTX API.
- Feature toggles: provider features in `fts/<name>/*.cds` (no subfolders, no cross-feature `using`), `cds.requires.toggles: true`; all features deployed to every tenant, toggled at runtime. Read `cds.context.features` (Java `FeatureTogglesInfo.isEnabled`). No production toggle provider out of the box: write middleware setting `req.features` (`cds.middlewares.add(fn, { before: 'ctx_model' })`).
- Unlike S/4 key-user fields, CAP extensions are tenant CDS pushed via MTX, not transports.

## 9. Plugins

- Node: a package with `cds-plugin.js` is auto-loaded after `npm add`; its package.json `cds` config merges at lower priority than the project. Java: `com.sap.cds:cds-feature-*` Maven deps.
- Common: `@cap-js/attachments`, `@cap-js/audit-logging`, `@cap-js/change-tracking`, `@cap-js/telemetry`. S/4-relevant: `@cap-js/event-broker` (Event Hub events), `@sap/cds-rfc` (ABAP RFC function modules), OData V2 adapter `@cap-js-community/odata-v2-adapter` (community, out of SAP support).
- AI: `@cap-js/mcp` (`@mcp` on a service) and `@cap-js/agents` (`@agent`, A2A). SAP API policy: they must not proxy or expose SAP application APIs (e.g. S/4 APIs); use them only on your own CAP services. `@cap-js/mcp-server` is a separate dev-assist tool.
- Own plugins: `cds.add.register(...)` (facets; merge into mta.yaml in `combine()`), `cds.build.register(...)` (build tasks). Java plugins: plain Maven jar, never groupId `com.sap.cds`.

## 10. Testing and troubleshooting

- `npm add -D @cap-js/cds-test`; `const { GET, POST, expect, data } = cds.test(__dirname + '/..')` first, once per file; `beforeEach(data.reset)`; runner-agnostic (node --test, jest, vitest). Assert error codes, not messages. HANA integration: `cds bind --exec -- node --test`. Jest fake timers / resetModules break the server.
- Debug in cloud: `cds debug <app>`; set `cf set-health-check <app> process` and one instance while paused, or CF kills the container.
- Config issues: `cds env get requires --profile production`, `DEBUG=all`; Java: logger `com.sap.cds.properties` at DEBUG.
- MTX issues: no `cds build --production` after a model change (hybrid), missing subscriber route, wrong HANA plan.

## 11. Closing checklist

- [ ] `cds build --production` output checked; no stray `.cdsrc.json`/`.npmrc` in `srv/`; lock files frozen.
- [ ] Bindings via `cds bind` / profiles; no credentials in committed config.
- [ ] Multitenant: tenant upgrade hook after every deploy, `hana-multitenancy` plan with unique "hana_tenant_prefix", idempotent handlers.
- [ ] Extensibility restricted (prefix + allowlist); feature-toggle provider exists for production.
- [ ] No MCP/agent plugin wraps S/4 or other SAP application APIs.
- [ ] Deprecated `@sap/cds-mtx` / classic Java MTX not used in new code.
