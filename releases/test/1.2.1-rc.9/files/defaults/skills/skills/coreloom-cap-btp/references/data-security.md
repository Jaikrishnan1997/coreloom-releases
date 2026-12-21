# Databases, security and data privacy in CAP (reference of coreloom-cap-btp)

Status: restated from SAP's CAP documentation (cap.cloud.sap, read 29 Nov 2026), own wording, unproven in Coreloom's own projects.

## 1. Which database when

| DB | Use | Node / Java package | Notes |
|---|---|---|---|
| SQLite | local dev, tests | `@cap-js/sqlite` (dev dep) / sqlite-jdbc | in-memory under `cds watch`; never productive |
| H2 | Java local dev only | Java persistence config | no Node; FK constraints unsupported |
| SAP HANA Cloud | production default | `@cap-js/hana` / `cds-feature-hana` | needed for MTX, extensibility, HDI schema evolution |
| PostgreSQL | edge cases | `@cap-js/postgres` / `cds-feature-postgresql` | no multitenancy / extensibility |

- Add with `cds add sqlite|hana|postgres|h2`. `@cap-js/*` plugins auto-wire `cds.requires.db` (`[development]` sqlite in-memory, `[production]` hana). Do not depend on `hdb` / `sqlite3` directly; check with `cds env requires.db`.
- `credentials` in config: URL-like data only, never user/password; use bindings (`cds bind`).
- Only HANA Cloud is validated (not on-prem HANA). HANA Cloud is not the S/4 database: CAP never reads ABAP tables; S/4 data comes by API or events (`s4-integration-events.md`).

## 2. Model to DDL

- Inspect: `cds compile '*' --to sql --dialect hana` or `cds deploy --dry`.
- Names: dots become underscores (`my.app.Books` -> `my_app_Books`); structs flatten with `_`; managed association -> FK `<assoc>_<key>`; stored calculated elements -> generated columns; virtual not persisted. String default length 255 (HANA 5000).
- Prefer `@mandatory` over `not null`, `@cds.on.insert` over `default`, `@assert.target` for user-facing checks; DB FKs via `cds.features.assert_integrity = db`.
- Persistence annotations: `@cds.persistence.skip` (no object, propagated), `@cds.persistence.exists` (object already in DB, not propagated), `@cds.persistence.table` (table instead of view), `@sql.prepend` / `@sql.append` (unvalidated native SQL).
- Portable CQL: lowercase functions (`tolower`, not `toUpper`), prefer null-safe `==` / `!=`; native functions work but tie you to one DB.
- New DB layer traps: no UNION/JOIN in CQN (use path expressions, helper views or native SQL), `SELECT.localized` needed for texts, timestamps as ISO `...fffZ`, UPSERT is native (no UUID generation, no audit log handlers).

## 3. SAP HANA Cloud and HDI

- `cds add hana` updates package.json, mta.yaml and creates `db/undeploy.json`. `cds build --for hana` emits `.hdbtable`, `.hdbview`, `.hdbtabledata` etc.; hand-made native artifacts go in `db/src`.
- Hybrid: `cds deploy --to hana` (creates `hdi-shared`, binding in `.cdsrc-private.json`), then `cds watch --profile hybrid`.
- Native objects / calc views: facade entity with `@cds.persistence.exists` (plus `@cds.persistence.calcview` or `.udf`), names matching DB names; associate via a projection, not the facade.
- Deploy format `hdbcds` is deprecated (cds 8+): recognise old projects only; migrate by removing `deploy-format`, adding `src/gen/**/*.hdbcds` to undeploy.json and redeploying.
- Native HANA associations are off by default since CAP 9 (`cds.sql.native_hana_associations`).

Traps
- HDI never deletes. Removed views/CSV need entries in `db/undeploy.json`; NEVER list `.hdbtable` there (data loss).
- CSV deployed as `.hdbtabledata` is owned by HDI and overwritten on each deploy: never let users edit it.

Native HDI artifacts (hand-written, in `db/src`)
- HDI deploys design-time files transactionally into a container (schema + technical users); never run `CREATE` / `ALTER` against the runtime schema or edit objects there - the next deploy reverts them. `.hdiconfig` maps file suffixes to build plugins; `.hdinamespace` sets the naming rule of the folder.
- Tables `.hdbtable` as COLUMN tables (HANA default); ROW only for a proven single-row, write-heavy case. Data-losing changes are blocked by HDI; use `.hdbmigrationtable` for controlled migrations (see section 4).
- Procedures `.hdbprocedure` / functions `.hdbfunction` in SQLScript: set-based table variables instead of cursor loops, explicit column lists (no `SELECT *`), `SQL SECURITY INVOKER` unless a definer right is needed and reviewed, parameters bound (`:param`), never concatenated SQL. Same rules as AMDP on the ABAP side.
- Calculation views `.hdbcalculationview`: dimension views for master data, cube views with measures for facts; join on key columns and filter early. Exposed to CAP through a facade entity (above).
- Privileges: `.hdbrole` bundles object privileges; `.hdbgrants` gives the container's object owner / application user privileges on objects outside the container; nothing is granted to named users at design time.
- Other schemas or containers only through `.hdbsynonym` (target resolved at deploy, schema name from configuration), never a hard-coded schema in SQL.
- Vector engine: `REAL_VECTOR(<dim>)` column type with `COSINE_SIMILARITY` / `L2DISTANCE`; `VECTOR_EMBEDDING(text, 'QUERY' | 'DOCUMENT', '<model id>')` computes embeddings in the database for supported models [check on the system: model ids and availability per HANA Cloud release]. Masking rule: only data cleared for AI use is embedded.

## 4. Schema evolution

| DB | Mechanism |
|---|---|
| SQLite (dev) | drop-create on every `cds watch` / deploy |
| HANA | HDI: add column / longer length automatic; rename, drop, type change need manual work. Big tables: `@cds.persistence.journal` -> `.hdbmigrationtable` (commit it and `last-dev/csn.json`; first version without steps; stay on hdbtable early; no tenant extensibility on journal entities) |
| PostgreSQL | last CSN in table "cds_model"; only non-lossy changes; offline: `cds deploy --dry --model-only -o former.csn`, then `cds deploy --script --delta-from former.csn -o migration.sql` and review |
| Java | Liquibase / Flyway, not `spring.sql.init` |

- Rule: no renames, removals, narrowing; add new field, migrate data, deprecate old. A rename is drop + add.
- `cds.hana.journal` options (`enable-drop`, `change-mode`) are marked not final: check.

## 5. Initial and test data

- `cds add data` creates CSV templates `db/data/<namespace>-<Entity>.csv` (texts: `<Entity>.texts.csv`). `db/data` = all profiles; `test/data` = dev only. Headers are physical columns (`author_ID`).
- `srv/external/data` holds mock data for imported remote (S/4) services.

## 6. Authentication

| Option | When | Setup |
|---|---|---|
| mocked | dev / tests, automatic outside production | Node `cds.requires.auth.kind: mocked` users alice, bob...; Java `cds.security.mock.users` |
| IAS | preferred for new projects (OIDC, mTLS) | `cds add ias`; service `identity`, `credential-type: X509_GENERATED`; extra route `*.cert.*`; one IAS binding per app |
| XSUAA | supported, existing landscapes | `cds add xsuaa`; plan `application` (UI) or `broker` (technical APIs), cannot upgrade later; `tenant-mode` dedicated / shared |

- Every served endpoint is authenticated by default; make public only with `@requires: 'any'`. Node prod default is `jwt` (needs `@sap/xssec`).
- `xs-security.json` comes from the model: `cds compile srv --to xsuaa > xs-security.json`; scope names = CDS role names; assign role collections in the BTP cockpit.
- IAS roles come from AMS: `cds add ams`, attributes via `@ams.attributes`, policies in `ams/dcl`; assign in the IAS admin console; technical users cannot get AMS policies yet.
- Java needs a starter (`cds-starter-cloudfoundry` / `cds-starter-k8s`) plus a binding; `cds.security.authentication.mode` never | model-relaxed (default) | model-strict | always.
- IAS + XSUAA hybrid is announced, IAS multitenancy restricted: check current status.
- The approuter is not a security boundary (needs `forwardAuthToken` set to true); the backend must authenticate itself.

## 7. CAP users and identities

- Use the abstraction: Node `req.user` (`id`, `is(role)`, `attr(name)`), `req.tenant`; Java `UserInfo`. Never code against raw JWT claims.
- Pseudo-roles: `authenticated-user`, `any`, `system-user`, `internal-user` (anyone with your service instance credentials; never share keys).
- Switch user: Node `srv.tx({ user, tenant }, ...)`, `cds.User.privileged`; Java `requestContext().systemUser()` / `privilegedUser()`. Async / outbox work runs technical; never propagate a named user into it.
- Remote calls: Java `cds.remote.services.<Name>.binding.onBehalfOf` = `currentUser` (default) | `systemUser` | `systemUserProvider`.

## 8. Authorization

- Default is NO access control beyond authentication. Layers: static (`@readonly`, `@insertonly`, `@protocol: 'none'`), roles (`@requires`, `@restrict`), instances (`where`).
- `@requires` roles are OR-ed. In `@restrict`, privileges are OR-ed, `grant`/`to`/`where` inside one are AND-ed; service, entity and action levels are AND-ed. Once restricted, every event not granted is denied.
- `grant`: READ, CREATE, UPDATE, DELETE, UPSERT, `WRITE`, `*` or an action name; only `'*'` on services and actions. Keys only `grant`, `to`, `where` (typos fail silently; run `cds lint`).
- Instance `where`: READ filter, UPDATE/DELETE reject. `$user.attr` matches if any value matches; empty attribute = no access. READ of a hidden row gives 404, write gives 403.

```cds
annotate AdminService.Orders with @(restrict: [
  { grant: 'READ', to: 'Auditor' },
  { grant: ['READ','WRITE'], to: 'Buyer', where: (plant = $user.plant) },
  { grant: 'approve', to: 'Manager' }
]);
```

Traps
- Node checks only the request target: expanded and deep-inserted children are NOT checked. Java checks associations on READ but not composition children. Add handlers for child rules.
- An explicit restriction on a service entity replaces the inherited DB one. `$metadata` ignores `@restrict`.
- Mixed restricted / unrestricted XSUAA attributes (`valueRequired: false`) combine badly; give admins a separate grant.
- Custom handlers that rewrite CQN must keep the auth filters.
- Practice: business roles (Buyer, Auditor), one service per role, actions with `@requires` instead of UPDATE grants, hide associations with `excluding`, auth annotations in a separate file.

## 9. Data privacy and audit logging

- Tag in a separate file: entity `@PersonalData.EntitySemantics` (DataSubject | DataSubjectDetails | Other) and `DataSubjectRole`; fields `@PersonalData.FieldSemantics: 'DataSubjectID'` (required, `not null`), `IsPotentiallyPersonal` (change-logged), `IsPotentiallySensitive` (read-logged). Same vocabulary as ABAP CDS.
- Node: `npm add @cap-js/audit-logging` -> console in dev, Audit Log Service (`auditlog`, plan `premium`, existing-service in mta.yaml) in production; sent through the transactional outbox (no logs for rolled-back work). Custom events: `audit.log('SecurityEvent', {...})`. Java has its own audit log guide.
- SAP Personal Data Manager: dedicated `@requires: 'PersonalDataManagerUser'` service with flat views; enterprise account only. Data Retention Manager page is under construction: build nothing from it.
- CAP itself keeps personal data in logs, drafts, `managed` fields and outbox rows. No legal advice from SAP.

## 10. Hardening

- Production profile turns off mock users, `/index.html`, Java dev dashboard: never re-enable.
- Keep technical roles (`cds.Subscriber`, `mtcallback`, `emcallback`, `cds.ExtensionDeveloper`) out of business role collections.
- No mutable module-level (Node) or static (Java) state: leaks across tenants. Never build entity or column names from input without an allow-list.
- Limits: `@cds.query.limit`, batch limits, `@Capabilities.ExpandRestrictions`; ETags for concurrency. Hybrid secrets via `cds bind`, never `default-env.json`; auth debug logs never in production.

## 11. S/4HANA specifics

- S/4 authorization objects are not evaluated by CAP. Either propagate the business user (principal propagation via destination / Cloud Connector, IAS) so S/4 checks, or replicate org attributes (plant, company code) as `$user` attributes.
- Replica tables of S/4 data: `@cds.persistence.table` on a projection of the imported API entity, filled with UPSERT; tag personal fields for audit logging.
- Agent and MCP plugins (`@cap-js/mcp`, `@cap-js/agents`) must not proxy SAP application APIs such as S/4 (SAP API Policy); expose only your own side-by-side services.

## 12. Closing checklist

- [ ] Profiles: SQLite for dev, HANA Cloud (`@cap-js/hana`, hdbtable) for production, no credentials in config.
- [ ] `db/undeploy.json` covers removed artifacts and contains no `.hdbtable`; no user-edited CSV data.
- [ ] Model changes reviewed as non-lossy; journal tables for big HANA tables.
- [ ] IAS or XSUAA bound; no `@requires: 'any'` by accident; a production-profile test proves 401 without token.
- [ ] Every exposed entity and action has `@requires` / `@restrict`; child and expand paths covered; `cds lint` clean.
- [ ] Personal data annotated with a DataSubjectID; audit logging on.
