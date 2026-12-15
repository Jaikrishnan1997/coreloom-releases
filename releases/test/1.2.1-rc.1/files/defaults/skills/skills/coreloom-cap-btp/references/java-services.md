# CAP Java services (reference of coreloom-cap-btp)

Status: restated from SAP's CAP documentation (cap.cloud.sap, read 29 Nov 2026), own wording, unproven in Coreloom's own projects.

## 1. Setup and versions
- Spring Boot only (classic Spring not supported; a plain servlet WAR loses features). Dependencies: spring-boot-starter-web, -jdbc, optional -security, plus `cds-starter-spring-boot-odata` (runtime + OData V4) or bare `cds-framework-spring-boot`.
- CAP Java 5.0 baseline: JDK 21, Spring Boot 4.x, Spring Security 7, BTP security lib 4.0+, Maven 3.9.14+. New projects default to JDK 25; `cds init --java` breaks on JDK 26.
- Since 3.0: profile `cloud` is the production default (index page off; use `/actuator/health` for Kyma probes), only `@sap/cds-mtxs`, `cds-feature-identity` (XSUAA + IAS) replaces `cds-feature-xsuaa`.
- Upgrades: OpenRewrite once per upgrade, recipe artifact `com.sap.cds:cds-services-recipes:<ver>`, active recipe `com.sap.cds.services.migrations.Cap_<major>.<minor>` (target umbrella covers earlier ones; repo must be in `~/.m2/settings.xml`).
- 5.0 flipped defaults, check on upgrade: `cds.errors.preferServiceException=true`, outbox ordered=false, `cds.security.authentication.mode=model-relaxed`, `cds.query.restrictions.enabled=true`, `cds.sql.toOnePath.mode=optimize`, HANA fuzzy search on.

## 2. Services
| Service | Use |
|---|---|
| Application Service | CDS service API; generic auth / validation / paging; business logic here |
| Persistence Service (`PersistenceService.DEFAULT_NAME`) | DB client with transactions; technical logic; validation reads without auth checks |
| Remote Service | client for remote OData APIs; never auto-created; no Application Service for it |
| DraftService | draft-enabled services; use for draft state |
- Inject services (or use `ServiceCatalog`); generic `ApplicationService` needs `@Qualifier("AdminService")`, typed interfaces do not.
- Serving: `@path`, `@protocol` ('odata-v4', 'odata-v2', 'none'), `@endpoints`; base paths `cds.odataV4.endpoint.path` (/odata/v4), `cds.odataV2.endpoint.path`. Set `cds.protocols.defaults: []` to avoid accidental exposure. OData V2 needs `cds-adapter-odata-v2` (for Fiori V2 UIs).

## 3. Event handlers
```java
@Component
@ServiceName(CatalogService_.CDS_NAME)
public class BooksHandler implements EventHandler {
  @Before(event = CqnService.EVENT_CREATE, entity = Books_.CDS_NAME)
  public void check(List<Books> books) { /* validate */ }
}
```
- Phases: Before (validate), On (core; first to complete wins), After (has result). No order guarantee except `@HandlerOrder(EARLY|LATE)` / Spring `@Order`.
- OData mapping: POST=CREATE, GET=READ, PATCH/PUT=UPDATE (falls back to CREATE), DELETE=DELETE.
- Events fire on the target entity only, NOT on composition children of a deep document: validate children yourself.
- Own On handlers for READ/UPDATE/DELETE must set a result; none on UPDATE/DELETE means count 0, HTTP 404. `$count`: return a map with key `count` (`CqnAnalyzer.isCountQuery`).
- Actions/functions have no default On: `@On(event = "name")` with the generated context and `setResult`. `context.proceed()` lets an On wrap others; asynchronous messaging handlers must not complete.

## 4. CQL / CQN in Java
- Builders `Select`, `Insert`, `Upsert`, `Update`, `Delete`; prefer the static model (generated `Books_` from cds-maven-plugin). Lambdas: `.where(b -> b.year().lt(2000))`, paths `b.author().name()` (LEFT OUTER JOIN).
- `CQL.val` for runtime values; `CQL.constant` is rendered into SQL - never external input (same for `.hints(...)`).
- `byId` single key only; `expand(...)` / `inline(...)`, not with `distinct`; `.search(...)` scoped by `@cds.search`.
- Upsert = PATCH: no UUID generation, no `@cds.on.insert`, no defaults, no generic handlers. Deep update: full set vs delta (`CdsList.delta()`, `forRemoval()`).
- Update without key or filter = searched update of ALL rows.
- `Select...lock()` (EXCLUSIVE / SHARED, NOWAIT, SKIP_LOCKED for queues) on a single table or simple view only.
- Run with `service.run(stmt)`; named params need a `Map<String,Object>`; batch size `cds.sql.max-batch-size` (1000). Results: `single()`, `first()`, `listOf(Type.class)`, `rowCount()`. Row `containsKey` is unreliable: test `get(..) == null`.
- No native SQL API: use Spring `JdbcTemplate`.
- Beta: association aggregation, `cds.Map` filter/sort, `@cds.java.version`.

## 5. Persistence rules
- Cascades follow compositions; `@cascade` on associations: discouraged.
- Write only through simple projections; mark others `@readonly`. Runtime views: `cds.sql.runtimeView.mode` `cte` (default) or `resolve`.
- Optimistic locking: `@odata.etag` + `@cds.on.update: $now`; a programmatic ETag predicate does NOT throw - check `rowCount() == 0`.
- Drafts: query via Draft / Application service, not Persistence; `cds.drafts.persistence: split` for runtime views on drafts.

## 6. Request contexts and change sets
- `RequestContext` (thread-local): UserInfo, ParameterInfo (locale, headers, correlation id), AuthenticationInfo (JWT), FeatureTogglesInfo, tenant model.
- Switch user / tenant: `runtime.requestContext().modifyUser(...).run(...)`; a tenant change needs a new change set. For new threads create the runner in the parent, call `run()` in the child.
- Outermost event opens a ChangeSetContext = one transaction; nest with `runtime.changeSetContext().run(...)`; `ChangeSetListener` beforeClose / afterClose; `markForCancel()` rolls back silently. Spring `@Transactional` works (REQUIRES_NEW suspends the outer).
- Transactions start lazily; plain SELECTs run outside unless `cds.persistence.changeSet.enforceTransactional=true`.

## 7. Errors and messages
- Abort + roll back: `throw new ServiceException(ErrorStatuses.BAD_REQUEST, "...", args)` (default 500).
- Collect with `Messages` (`context.getMessages()`); errors throw at the end of Before. Texts: SLF4J `{}` or `messages.properties` keys.
- Fiori targets: `.target(Books_.class, b -> b.title())`; draft messages persist unless `.transition(true)`.
- Global response: `@After` on ApplicationLifecycleService `ErrorResponseEventContext`. Validate input used in texts.

## 8. Remote services, messaging, outbox (S/4)
- S/4 consumption: `cds import` the EDMX, dependency `cds-feature-remote-odata`, configure `cds.remote.services.<NAME>` (`type` odata-v2 / odata-v4, `destination.name` or `binding.name`, `http.suffix` e.g. `/sap/opu/odata/sap`); URL = destination + suffix + service name. Inject `CqnService` with `@Qualifier(<Service>_.CDS_NAME)`; limit reads.
- `onBehalfOf`: currentUser (default, principal propagation), systemUser, systemUserProvider. Destination lookup needs the scp-cf dependency; retrieval strategies in PascalCase (`AlwaysProvider`).
- CAP never forwards queries to remote: write the delegation handler; mixing local and remote data is custom code. Resilience: `ResilienceDecorator.executeSupplier` with fallback.
- Messaging: Event Hub via `cds-feature-event-hub` (separate plugin since 4.0); locally `file-based-messaging`. Outbox: `OutboxService.outboxed(service)`; skip retries by `context.setCompleted()`. Details: `s4-integration-events.md`.
- Coreloom's CAP MCP / agent plugins must not proxy SAP application APIs such as S/4.

## 9. Built-in features
- Audit log: `AuditLogService` (logDataAccess, logDataModification, logConfigChange, logSecurityEvent); non-security events go through the outbox in the request transaction; Audit Log v2 via `cds-feature-auditlog-v2`. The persistent outbox holds personal data.
- Change tracking: `cds-feature-change-tracking`, `extend <root> with changelog.changeTracked`, `@changelog`; extend the composition ROOT, change children via deltas; log grows (no delete). Alternative `@cap-js/change-tracking` v2 (DB triggers) - compare first.
- AI agent (`@agent`, `cds-adapter-agent`, A2A at `/a2a/<path>`): alpha, not for production; unbound actions only; agent memory has no cleanup.

## 10. Testing
- Layers: Mockito unit test of a handler; `@SpringBootTest` service test; OData via MockMvc (or RestTestClient on Boot 4). Boot 4 renamed test packages.
- H2 (up to 2.3.x) is the test DB; `jdbc:h2:file:` survives Devtools restarts; SQL log `logging.level.com.sap.cds.persistence.sql=DEBUG`. MTXS and HANA features: hybrid via `cds bind` (no local MTXS on H2).
- Remote mocks: CSV in db/data, `cds deploy --with-mocks`.

## 11. Closing checklist
- [ ] JDK 21/25, Spring Boot 4, correct starter; 5.0 defaults reviewed after upgrade.
- [ ] Logic on Application Service; children of deep writes validated manually; own On handlers set results.
- [ ] No `CQL.constant` / hints with user input; no searched update without filter; Upsert semantics understood.
- [ ] Errors via ServiceException / Messages with Fiori targets; transactions and tenant switches explicit.
- [ ] Remote S/4 calls: destination, `onBehalfOf`, limits, explicit delegation; no S/4 proxying through MCP / agent plugins.
- [ ] Tests on H2 plus hybrid `cds bind` for HANA / MTXS.
