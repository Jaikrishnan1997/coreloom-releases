# Integration technologies: what to get right (reference of coreloom-integration)

Status: general SAP practice, release-dependent details marked; verify object and transaction availability on the connected system. Coding rules for calls, commits, JSON and XML: `coreloom-abap-coding` (api-luw and json-xml references).

## OData
| Topic | Rule |
|---|---|
| V4 from RAP (7.54+) | Web API binding for partners: no UI annotations, no value helps; stable entity and field names; actions for commands; published per client; the technical user needs the service authorization |
| V2 from Gateway (ECC and S/4HANA) | service built in the Gateway service builder, data provider extension class holds the code; register and activate the service per system; errors through the Gateway business exception with messages |
| consuming | read the metadata first; filter, select and page on the server; fetch the CSRF header value with a GET before a change request and send it with the session cookie; handle 401 / 403 / 404 / 412 / 428 / 5xx distinctly |
| batch | one change set = one unit of work; a failing request fails its change set |
| etag | change requests carry If-Match; 412 means the data changed - re-read, never retry blindly |
URL forms on 2023 (proven): V4 UI binding under the odata4 path with srvd, Web API with the a2x variant.

## REST / HTTP from ABAP
Destination or communication arrangement for host, auth and proxy; an HTTP client per call, closed afterwards; timeouts; status and content type checked before parsing; an on-premise system behind a cloud connector or without direct internet route needs the proxy of its destination.

## SOAP
Consumer or provider proxy generated from the WSDL; logical port per system in SOA management (a person's configuration); a SOAP fault mapped to the proxy's exception class; asynchronous reliable messaging only where the partner supports it.

## IDoc
| Topic | Rule |
|---|---|
| choice | standard message type and basic type first; extension segment instead of a copy; custom type only for own objects |
| inbound | process code and function module; status 51 (application error) is reprocessed after the data is fixed, 53 posted, 64 waiting; never re-send what is in 53 |
| outbound | partner profile and port (configuration by a person); output determination or change pointers as trigger; status 03 sent, 12 dispatched |
| errors | one IDoc = one unit of work; application errors as status records with message; monitoring in the IDoc monitor transactions |
| mass | packet size, parallel processing by serialization group only when order does not matter |

## RFC / BAPI
Remote-enabled module with dictionary-typed interface; destination maintained by a person; communication and system failure handled with a message; transactional / queued RFC (or the background RFC units) when exactly-once or order is needed; BAPI commit by the caller; a called system's lock and unit of work are its own.

## Cloud Integration (CPI)
- Read the flow before changing it: sender and receiver adapters, mappings, scripts, externalised parameters, error sub-process.
- Credentials and certificates only as named security artefacts - never in a script, a parameter value or a log; payload logging off in production.
- Message mapping or a script for structure; business rules stay in SAP. A script is tested with real sample payloads (`coreloom_cpi_groovy_run`), including an empty and an oversized one.
- Exception sub-process on every flow: the error answer has a defined format and status code - not an HTML page.
- Idempotent receiver or an id-based duplicate check for at-least-once delivery; retries with delay on the sender side or a queue (JMS where licensed).
- Deploy to development / quality through `coreloom_cpi_propose` and its card; production by the client's team. Monitoring: `coreloom_cpi_messages`, `coreloom_cpi_message`.
- Exchange properties hold in-flow state; headers only what the receiver or a later flow must see (headers go out with the message on most receiver adapters). Neither crosses a JMS queue or a ProcessDirect call unless the flow's allowed-header list or the queue filter passes it.
- Environment values (addresses, credential names, queue names, timeouts) are externalised parameters (`{{name}}`) so one flow moves unchanged from development to production; the production values are set by the client's team.
- Logic used by several flows goes into one flow called through ProcessDirect, not copied; the ProcessDirect address is part of the interface documentation.
- Exception subprocess: read the cause from `${exception.message}` (the exception object is the exchange property `CamelExceptionCaught`); build the defined error answer from it, never return the raw stack or the payload. Set a custom MPL status or custom header (business key, e.g. `SAP_ApplicationID`) so a failed message is found by its key.
- Large payloads: split (splitter, then gather only when the answer needs it) and use streaming-capable script reads; never load a very large body fully into a script variable.
- Delivery is at least once on JMS, retries and event brokers: the receiver or a CPI idempotent process call must drop a repeated message id.
- Script and mapping changes are proven with `coreloom_cpi_groovy_run` / a test message on a non-production tenant; the MPL of that run is the evidence.

## Cloud to on-premise connectivity (CPI, BTP apps)
Source: DanKromp/skillOverflow@bfea988 (Apache-2.0), community, not SAP-verified.
- Path: cloud runtime -> Cloud Connector (installed in the client network, outbound-only connection to the BTP subaccount) -> on-premise S/4HANA / ECC. The Cloud Connector maps a virtual host and port to the real host and exposes only the listed resources: HTTP path prefixes (e.g. the OData service paths) or RFC function names - nothing else is reachable.
  Several connectors on one subaccount are told apart by a Location ID that the adapter or destination must name.
- On the cloud side the target uses proxy type OnPremise (CPI adapter setting or BTP destination); a BTP app also needs the Connectivity service binding besides the Destination service.
- Authentication choice for the S/4 call:
| Need | Option |
|---|---|
| technical system-to-system call | technical user (basic only where the client accepts it, preferably client certificate) or OAuth client credentials |
| the business user's own authorizations in S/4 | principal propagation through the Cloud Connector (short-lived X.509 user certificate, mapped to the S/4 user by certificate rules) |
| cloud-to-cloud user propagation | OAuth2 SAML bearer or JWT bearer destinations; user-token exchange only when JWT bearer is not available [check on the system] |
- Queued, scheduled and event-driven work runs without an end user: never design principal propagation for it.
- Cloud Connector setup, certificates, trust and destination creation are a person's configuration task; Coreloom only states the needed virtual host, paths or RFC names and the auth type in the hand-over.

## Events
Business events of released objects (or own RAP events, 7.57+ unverified below 7.58) for decoupled notification; the consumer reads the data back through the API - an event is not the data contract.

## Files
Only when nothing else works: one directory per interface and direction, an archive and an error folder, a control total or checksum, code page fixed (UTF-8), locking by rename, restart from the archive. Not available on Public Cloud.

## Clean-core rating of the technology (note 3690029 v8)
Integration levels rate public-cloud readiness and modern standards (API-managed, event-driven); upgrade stability is NOT part of them - it comes from the release state of the object behind the interface. Full rows: `coreloom-clean-core-verdict/references/levels-from-sap-notes.md` and `levels-more-rows.md`.
| Level | Technologies |
|---|---|
| A | events via RAP (AMQP / MQTT); OData (V4 before V2); OData via RAP service binding; CDS views via service binding; web services via SOA Manager; HTTP(S); OData on released CDS views (analytical V4 services for analytics); Delta Share; data products; Data Replication Framework |
| B | event enablement add-on; OData via the Gateway service builder; IDoc via HTTPS; BAPI via RFC; BAPI via SOAP wrapper; ABAP proxy via SOA Manager; RFC (CPI-C); WebSocket RFC; BW extractors |
| C | business events via AIF; IDoc via RFC; ABAP proxy via the XI engine; plain AMQP / MQTT / PCP (use RAP eventing); SLT |
| D | flat file; SFTP; FTP; JDBC / ODBC |
| forbidden | ODP via RFC (API policy, note 3255746) - replace by ODP via OData, released analytical CDS views or data products |
- A scenario that is integration AND extension (IDoc plus an IDoc extension): choose the technology by this note, build the extension by note 3578329.
- Rule of thumb from the note: a released API or event, or an SAP standard integration scenario, first; only when none is sufficient, an extension or an own interface built by the extensibility rules.
- SAP's API policy is a separate dimension: own APIs in the customer namespace are not restricted by it, but they must not wrap a prohibited SAP interface to get around it; whatever they call inside SAP follows the policy.
- Mass or systematic data extraction goes only through SAP's endorsed routes (data products / Delta Share, SLT, analytical CDS views), never through database access or ODP via RFC.

## Not verified here
Transaction names and monitors per release; Gateway component levels on ECC; event enablement per release; anything in SAP notes behind login.
