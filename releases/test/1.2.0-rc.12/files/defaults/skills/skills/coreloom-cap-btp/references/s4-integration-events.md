# S/4HANA and remote integration, events and messaging (reference of coreloom-cap-btp)

Status: restated from SAP's CAP documentation (cap.cloud.sap, read 29 Nov 2026), own wording, unproven in Coreloom's own projects.

## 1. Pick the integration style

| Need | Use |
|---|---|
| Show or update S/4 data live, low volume | Remote service proxy (`cds import` + `cds.connect.to`), delegate in handlers |
| Join, filter or sort local and S/4 data together | Federate: replicate a consumption view into a local table |
| Write to S/4 reliably after local commit | Queue the remote service (`cds.queued`) |
| React to S/4 changes | Business events via Event Mesh / Event Hub |
| Classic ABAP function module | `@sap/cds-rfc` (section 9) |
| Another CAP app | `cds export` package + `npm add`, HCQL or OData V4 |

- Principle (the docs call it Calesi): a remote API becomes a CAP service you query as if local, mocked out of the box and extended with handlers. `cds.connect.to('X')` returns either the local service or a `cds.RemoteService` proxy.
- The older "consuming services" guide is marked deprecated; mechanics still hold, but prefer the CAP-level Service Integration guide.
- SAP API policy: the CAP MCP / agent plugins (`@mcp`, `@agent`) must not expose or proxy SAP application APIs such as S/4 OData. Wrap your own side-by-side service instead.

## 2. Import the API

- S/4 OData: download the EDMX from api.sap.com (API Specification) or the service `$metadata`, then `cds import <file> --as cds`. Output goes to `srv/external/` and a `cds.requires.<API>` entry is added.
- Kind on import: OData V2 -> `odata-v2`, V4 -> `odata`, OpenAPI -> `rest`. Other flags: `--openapi`, `--asyncapi`, `--rfc`; `--data-product` (check).
- Never copy another CAP app's `.cds` files; import its EDMX or use its exported package.
- `cds import` and `cds.import()` live in `@sap/cds-dk`: design time only, never load at runtime.
- Imported associations have empty keys; mocks return nothing until you add an `on` condition. Never add keys or make them managed (404 on non-existent FK fields). On remote 404, re-import.

## 3. Configure the remote service

Node (`package.json` / `.cdsrc.json`):

```json
"cds": { "requires": { "API_BUSINESS_PARTNER": {
  "kind": "odata-v2", "model": "srv/external/API_BUSINESS_PARTNER",
  "csrf": true, "csrfInBatch": true,
  "[production]": { "credentials": {
    "destination": "S4HANA", "path": "/sap/opu/odata/sap/API_BUSINESS_PARTNER" } } } } }
```

- HTTP client: if `@sap-cloud-sdk/http-client` is installed CAP uses it (full Destination service, on-premise via Cloud Connector). Otherwise the native fetch client (beta): proxy type Internet only, auth NoAuthentication / Basic / OAuth2ClientCredentials. On-premise S/4 (via Cloud Connector) therefore needs the Cloud SDK. Force with `cds.remote.native_fetch`.
- `csrf` / `csrfInBatch` are needed for S/4 OData V2 writes. Timeout: `credentials.requestTimeout` (ms, default 60000).
- `destinationOptions`: `selectionStrategy` (`alwaysProvider` stops a subscriber overriding your destination; default looks in the JWT tenant first), `useCache`.
- Credentials never in `package.json`. Sources: `VCAP_SERVICES`, Kubernetes `SERVICE_BINDING_ROOT`, env `cds_requires_<srv>_credentials_url` (service name without underscores), `.cdsrc-private.json` / `.env` (never commit or deploy). Inspect with `cds env requires -b`.
- Hybrid test: `cds bind -2 <xsuaa>,<destination>`, `cds watch --profile hybrid`.
- Deploy: `cds add xsuaa,destination,connectivity` (connectivity only for Cloud Connector), build and `cf deploy` the mtar.

- Java: `cds-feature-remote-odata`; `cds.remote.services.<Name>` with `type` (`odata-v2` / `odata-v4`), `destination.name` or `binding.name`, `http.suffix` (e.g. `/sap/opu/odata/sap`). URL = destination + suffix + service name.
- Java destinations need the Cloud SDK `scp-cf` dependency; multitenant adds `cds.multiTenancy.dependencies.destination=true`; `retrievalStrategy: AlwaysProvider`. Inject a typed `CqnService` with `@Qualifier`. No `rest` kind.

## 4. Consumption views and delegation

- Always define your own projection in your namespace, e.g. `entity Customers as projection on S4.A_BusinessPartner { key BusinessPartner as ID, ... }`. The runtime maps queries and results through it.
- Expose it in your service with an `on READ` that delegates, or CAP looks for a non-existent table:

```js
const s4 = await cds.connect.to('API_BUSINESS_PARTNER')
this.on('READ', 'Customers', req => s4.run(req.query))
```

- Clone before changing a query (`cds.ql.clone(q)`); always `limit` remote reads. Prefer `srv.run`, then `srv.emit`, `srv.send` last.
- Limits: no `where` / `orderby` / infix filters or flattened associations in projections sent remote; no `$apply`; no filter on local and remote fields in one request. Expand across local and remote is hand-coded (fetch IDs, then `IN`); reject expands on lists.
- Extending remote entities: only virtual, calculated or unmanaged elements (`extend ... with columns`).
- CAP never forwards queries automatically and has no resilience library in Node; Java offers `ResilienceDecorator` with fallback.

## 5. Mocking and the inner loop

- `cds watch` mocks every imported service in-process (same in-memory DB, CSV data next to the `.cds`, e.g. `srv/external/data`). `cds mock <model>` runs one in its own process (registered in `~/.cds-services.json`). Java: `cds deploy --with-mocks`.
- npm workspaces link local providers; `cds repl` with `cds.User.default = cds.User.privileged` avoids 401 on mocked secured services.

## 6. Federation and replication

- Per-row live calls are a performance trap: replicate what you must join, filter or sort on.
- Pattern (sample code, not a shipped library): tag consumption views `@federated`, turn them into tables (`@cds.persistence.table`), schedule `srv.schedule('replicate', ...).every('10 minutes')`, read `max(modifiedAt)`, fetch newer rows, UPSERT.
- Needs a reliable change timestamp on the remote; deletions are not detected (design for it). HANA virtual tables, synonyms and data products are announced only: do not rely.

## 7. Outbound authentication and principal propagation

- Separate protocol from connectivity; never write token fetch or exchange code yourself.
- Co-located CAP apps (same IAS instance): Node `kind: "hcql"`, `credentials.url` ending `/hcql/data`, `forwardAuthToken` set to true; Java `binding.name` + `binding.onBehalfOf`. Provider guards with `@requires: 'internal-user'`.
- Java `onBehalfOf`: `currentUser` (default), `systemUser`, `systemUserProvider`; with destinations only for IAS App-2-App.
- IAS App-2-App: provider lists `provided-apis`, the API name arrives as a CAP role (`@requires: '<api>'`). Node consumer uses a manually created destination (OAuth2ClientCredentials technical, OAuth2JWTBearer for user propagation); MTA cannot wire IAS credentials. Create the IAS dependency in the admin console; 401 until it exists.
- S/4 behind destinations: business-user propagation (SAML / Cloud Connector) vs technical user is a per-scenario choice; check the auth type. CAP does not evaluate S/4 authorization objects. See `data-security.md`.
- Queued and messaging work runs privileged: never expect end-user propagation there.
- Destination authentication types (BTP Destination service):
| Type | Use |
|---|---|
| NoAuthentication | public endpoints only |
| BasicAuthentication | development / test only, or where the target accepts nothing else (stated as a risk) |
| OAuth2ClientCredentials | technical system-to-system call |
| OAuth2JWTBearer | user propagation cloud-to-cloud (preferred) |
| OAuth2SAMLBearerAssertion | user propagation to S/4HANA Cloud or other SAML-trusting targets |
| OAuth2UserTokenExchange | user propagation only where JWT bearer is not available |
| PrincipalPropagation (proxy type OnPremise) | business user to on-premise S/4 through the Cloud Connector |
- An on-premise destination needs both the Destination and the Connectivity service bindings and a Cloud Connector that exposes the exact service paths; with several connectors, the destination names the Location ID.
- Remote-service traps: connect once in `init()` (not per request), push filters and column lists to the remote side instead of filtering locally, commit the imported API model (`srv/external`), never put API keys or credentials in `package.json` (sandbox keys only through environment variables in local development).

## 8. Event queues (outbox, inbox, schedules)

- Enabled by default; table `cds.outbox.Messages`. Work is stored in the business transaction and dispatched after commit with retries, then parked as dead letter.
- Node: `const q = cds.queued(s4); await q.send(...)` (always `await`); `cds.unqueued(q)`. Legacy `cds.outboxed` / `cds.unboxed`: recognise only. Config `outboxed: true` per required service; messaging and audit log are queued by default. Java: `OutboxService.outboxed(svc)` or `AsyncCqnService.of(remote, outbox)`.
- Queued calls return nothing. Callbacks (alpha, Node only): `srv.after('evt/#succeeded')` / `'evt/#failed'`; wildcards do not receive them.
- Permanent 4xx: Node `e.unrecoverable = true`; Java `context.setCompleted()`. Handlers must be idempotent.
- `cds.requires.queue`: `maxAttempts` (10), `timeout` ('1h'). Stored headers are forwarded: no secrets there. Raising `maxAttempts` revives old dead letters. Rolling upgrade from `@sap/cds` 8 to 10 can double-process: drain or go via 9.
- Schedules: `srv.schedule(evt, data).every('10m') | .after('1h') | cron` (Node 5 fields, Java 6), `.as(name)`, `srv.unschedule(name)`.
- Inbox: `cds.requires.messaging.inboxed: true` (beta). DLQ: project `cds.outbox.Messages` (`using from '@sap/cds/srv/outbox'`) with `revive` / `delete`, `@requires: 'internal-user'`.

## 9. RFC

- `@sap/cds-rfc` imports RFC-enabled function modules from ABAP systems (`cds import --rfc`) and calls them from handlers. The notes give no config details: check the plugin docs before use. Prefer released OData APIs where they exist (clean core).

## 10. Messaging and S/4 business events

- Every service is an event emitter: declare `event X : {...}` in CDS, `this.emit()` in after-handlers, `srv.on('X', msg => ...)` in consumers. Same code in-process or over a broker; only `cds.requires.messaging` changes. Topic = fully qualified name unless `@topic`.

| `kind` | Use |
|---|---|
| `event-broker` | SAP Cloud Application Event Hub (new default; `@cap-js/event-broker`, Java `event-hub`) |
| `enterprise-messaging` / `-shared` | SAP Event Mesh (webhook / AMQP; `-shared` for hybrid) |
| `event-mesh` / `-shared` | Event Mesh in Integration Suite (Java beta) |
| `advanced-event-mesh` | Integration Suite AEM (`@cap-js/advanced-event-mesh`) |
| `file-based-messaging` / `local-messaging` | Dev between processes / tests |
| `composite-messaging` | Route event globs to several brokers |

- Consumers run as privileged user: authorize in handlers. Throwing causes redelivery (catch to avoid loops). CAP creates queues and subscriptions; it never deletes removed queues. Trial Event Mesh unsupported; `dev` plan lacks webhook auth.
- S/4 events: import the API EDMX, then declare the event yourself:

```cds
extend service API_BUSINESS_PARTNER with {
  event BusinessPartner.Changed @(topic: 'sap.s4.beh.businesspartner.v1.BusinessPartner.Changed.v1') {
    BusinessPartner : String; }
}
```

  Consume with `bupa.on('BusinessPartner.Changed', ...)`. Config: `format: 'cloudevents'`; Event Mesh prefixes `$namespace/ce/` / `+/+/+/ce/`, and the instance subscribe filter must allow `+/+/+/ce/*`.
- Event Hub: MTA resource `event-broker`, plan `event-connectivity`, `systemNamespace` (max 15 chars), `webhookUrl` (Node `/-/cds/event-broker/webhook`, Java `/messaging/v1.0/eb`) with IAS mTLS; paid account; resource order matters.
- S/4 must itself be configured to publish to that broker. The docs target S/4HANA Cloud; for on-premise S/4HANA 2023 under RISE, check event enablement and routing before promising events.

## 11. Exporting contracts

- OpenAPI: `cds compile srv --service all -o docs --to openapi` (`--openapi:servers` overrides `--openapi:url`); tune via OData Capabilities / Core annotations. Swagger UI (Node): `cds-swagger-ui-express`.
- AsyncAPI: `npm add -D @cap-js/asyncapi`, `cds compile srv --service all -o docs --to asyncapi` (`--asyncapi:merged` needs merged title / version). `@AsyncAPI.Title` and `@AsyncAPI.SchemaVersion` are mandatory.
- CAP-to-CAP: `cds export srv/x.cds` writes an interface-only npm / Maven package (`--plugin` for auto-config).

## 12. Closing checklist

- [ ] Integration style chosen per need (live, replicated, queued, event, RFC); released S/4 API confirmed first.
- [ ] EDMX imported, own consumption view defined, delegation handler and `limit` in place, mocks work in `cds watch`.
- [ ] Destination, Cloud SDK (for Cloud Connector), CSRF flags and user-vs-technical propagation decided; no secrets committed.
- [ ] Writes to S/4 queued with idempotent handlers and unrecoverable-error marking; DLQ monitored.
- [ ] Events: topic, CloudEvents format, prefixes and S/4-side publication verified; no MCP / agent proxy of S/4 APIs.
