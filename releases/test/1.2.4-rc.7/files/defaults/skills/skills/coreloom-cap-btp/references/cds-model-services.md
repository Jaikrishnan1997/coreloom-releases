# CDS models and services (reference of coreloom-cap-btp)

Status: restated from SAP's CAP documentation (cap.cloud.sap, read 29 Nov 2026) in own wording; unproven in Coreloom's own projects. Security in `data-security.md`, S/4 calls and events in `s4-integration-events.md`, build/deploy/MTX in `deploy-mtx-tools.md`, Java runtime in `java-services.md`.

## 1. Mental model and key decisions

- CDL source compiles to CSN (canonical JSON model); SQL DDL, EDMX, OpenAPI are lossy outputs. Generic runtimes serve CRUD from the model; custom code goes into before/on/after handlers.
- Everything active is a service (db, messaging, remote proxies), so the same `cds.ql` query runs locally or remotely (CQN is translated to OData for remote S/4).
- Prefer declarative (constraints, `@flow.status`, `@restrict`) before handler code.

| Choice | Use when |
|---|---|
| `as projection on` | default for served views; also works over remote services |
| `as select from` | joins/unions/aggregation, only if the source is surely a database |
| Composition | child shares the parent lifecycle and is never exposed alone |
| Association | independent lifecycle, or thousands of children (draft copies compositions wholesale) |
| OData V4 | default for new apps |
| OData V2 adapter | only existing V2 UIs or controls needing V2 (deprecated) |

## 2. Project layout and dev loop

- `cds init <name>` then `cds watch` (recompile + restart on save, in-memory SQLite; SQLite/H2 are dev only, HANA Cloud or PostgreSQL in production).
- `db/` domain model + `db/data/<namespace>-<Entity>.csv`; `srv/` services + same-named `.js`; `app/<ui>/` Fiori apps with their annotations.
- Useful: `cds add data`, `cds compile srv --to sql|edmx`, `cds repl`, `cds env`.
- Production start script `"start": "cds-serve"` (cds-dk may be absent). Even-numbered Node LTS, `engines` set; `@sap/cds` caret range in dependencies, commit package-lock.json.
- Always `require('@sap/cds')` and use the facade (`cds.entities`, `cds.connect.to`, `cds.error`); never deep-import `@sap/cds/lib/...`.

## 3. Entities, types, common reuse

- Naming: entities capitalised plural, types singular, elements lowerCamelCase, technical key `ID`. No SQL keywords (`Order`), no `$`-prefixed names, no Java keywords if CAP Java may generate code.
- Keys: simple, immutable, `cuid` (UUID filled by runtime). Never parse UUID format (ABAP GUIDs have no hyphens; expose non-hyphen IDs with `@odata.Type:'Edm.String'`).
- Use `@sap/cds/common`: `cuid`, `managed` (created/modified at/by), `temporal`, reuse types `Country`, `Currency`, `Language`, `Timezone` (FK "currency_code"; value helps work).
- Refer to reuse types, not code-list entities; `@sap/cds-common-content` gives initial data.
- Own code lists: `entity Regions : sap.common.CodeList { key code : String(5); }`.
- Always give `String(n)` lengths. `Decimal`/`Int64` arrive in JS as strings: do arithmetic in the DB. Prefer the attachments plugin over `LargeBinary` for user files. `Vector` needs HANA Cloud vector engine (check version).
- `localized String` generates `<Entity>.texts` and fallback views; CSV `<ns>-<Entity>.texts.csv`; never reference texts entities by name, use `texts`.
- Calculated: on-read `fullName = first || ' ' || last` (no indexes); on-write `total : Decimal(15,2) = (qty * price) stored` (same-row only). Prefer UI formatting, then stored, then on-read, then handlers.

```cds
namespace my.sales;
using { cuid, managed, Currency } from '@sap/cds/common';
entity Orders : cuid, managed {
  orderNo  : String(10) @mandatory;
  customer : Association to Customers;
  currency : Currency;
  status   : String(1) enum { open = 'O'; done = 'D' } default 'O';
  items    : Composition of many { key pos : Integer; product : String(40); qty : Decimal(13,3); };
}
entity Customers : cuid { name : String(80); orders : Association to many Orders on orders.customer = $self; }
```

## 4. Associations, compositions, aspects

- Managed to-one (`Association to X`) creates FK `<name>_<key>`; to-many needs canonical `on <assoc>.<backlink> = $self`; many-to-many via link entity (UUID key + `@assert.unique` for Fiori).
- Managed composition of an inline aspect generates `Orders.items` with backlink `up_`; deep insert/update, cascade delete, auto-exposure.
- Traps: avoid composition of one (poor draft support); infix `[1: cond]` does not change cardinality; publishing a filtered managed association makes it unmanaged (publish needed FKs yourself); view keys are not checked for uniqueness.
- Aspects are mixins (no diamond problem); compose several small ones, no "fat base class" (`abstract entity` is deprecated). Inheritance is not mapped: prefer one table with a discriminator element.
- `extend X with {...}` adds elements; `annotate X with @...` adds annotations only. Keep core models clean: UI annotations in `app/`, auth in a separate `.cds`.
- Temporal (`temporal` aspect): reads as-of-now, `sap-valid-at` time travel (not SQLite); writes need handlers.

## 5. Annotations and declarative constraints

- Validation: `@readonly` (silently drops input; never on keys), `@mandatory`, `@assert.format` (regex), `@assert.range` (`[(0),100]` open bound, `_` infinity; enums), `@assert.target` (target exists; CREATE/UPDATE only), `@assert.integrity` (DB-level).
- Others: `@title`, `@Core.Computed`, `@Core.Immutable`, `@cds.search`, `@cds.persistence.exists|skip`, `@impl`.
- Expression constraint, runs as one DB query after the write, rolls back with 400 and `target` set for Fiori:

```cds
annotate AdminService.Orders with {
  qty @assert: (case when qty <= 0 then 'QTY_POSITIVE' end);
};
```

- Messages may be i18n keys (`'{i18n>key}'`), e.g. `@assert.range.message`.
- Put constraints on base entities only if they reference no other elements (else views omitting them fail to compile).
- `@flow.status: status actions { accept @from:[#open] @to:#done }` gives a state machine (409 on wrong state, Fiori side effects); only bound actions, active entities only.

## 6. Services and projections

- Services are facades per use case (catalog read-only, admin, per role); anti-pattern: one service exposing every entity 1:1.
- `entity Books as projection on my.Books { *, author.name as authorName } excluding { createdBy };` prefer `excluding` over listing columns.
- Path from service name (kebab-case, "Service" dropped) or `@path`; associations are auto-redirected (fix ambiguity with `@cds.redirection.target` or `redirected to`).
- Actions modify, functions read; unbound in the service, bound in `actions { }`, collection-bound with `in: many $self`. Custom operations always need an `on` handler.
- Protocols: `@odata` (default `/odata/v4/...`), `@rest`, `@graphql` (plugin `@cap-js/graphql`), `@protocol:'none'` for internal services.
- Paging cap 1000 by default (`cds.query.limit.default/max`); optimistic locking with `@odata.etag` on `modifiedAt`.
- SAP API policy: CAP MCP / agent plugins (`@mcp`, `@agent`) may expose your own CAP services, but must not proxy SAP application APIs such as S/4HANA.

## 7. Node.js implementation

```js
const cds = require('@sap/cds')
module.exports = class AdminService extends cds.ApplicationService { init() {
  const { Orders } = this.entities
  this.before('CREATE', Orders, req => { if (!req.data.items?.length) req.error(400, 'NO_ITEMS', 'items') })
  this.on('close', Orders, async req => {
    const n = await UPDATE(req.subject).set({ status: 'D' }).where({ status: 'O' })
    if (!n) return req.reject(409, 'ALREADY_CLOSED')
  })
  return super.init()
}}
```

- Events are case-sensitive (`'READ'`, `'CREATE'`). `before`/`after` run in parallel, `on` runs sequentially with `next()`. Use `this.entities`, never cross-service imports.
- No module-level mutable state read in handlers (leaks across tenants and users).
- `req.data`, `req.params`, `req.query` (CQN), `req.subject` (single-row ref for SELECT/UPDATE, not INSERT), `req.user`, `req.tenant`, `req.locale`; prefer `req` over `cds.context`.
- Errors: `req.reject(status, code, target)` throws; `req.error()` collects and aborts after the phase; `req.warn/info` go to `sap-messages`. 5xx texts are sanitised in production. Let programming errors crash.
- cds.ql: `SELECT.from(Orders).where({status:'O'})` or tagged `` .where`ID = ${id}` `` (parameterised). Never `.where(`...${x}`)` or `SELECT(`...`)` from input: SQL injection.
- `INSERT.entries()` fills managed fields and UUIDs, `.columns().values()` does not; `UPDATE(...).with({ stock: {'-=': n} })`.
- cds 10: generic write results are arrays with `.affected`; CREATE result is lazy (iterate before `[0]`); no-match single-key write returns 404 (`cds.features.legacy_srv_results` restores old shape). Custom READ must honour `$count`.
- Transactions: automatic per request, nested ones commit with the root, no atomicity across services. Manual `cds.tx(async tx => ...)` must finish; `cds.tx(req)` is deprecated. `cds.spawn` jobs are in-memory only (use event queues for durability). Always `await srv.emit(...)`.
- Custom `server.js`: `cds.on('bootstrap', app => ...)` (e.g. helmet); never `await` inside those listeners.

## 8. OData serving

- Supported: `$filter $select $expand $orderby $top $skip $count $search $apply`, lambdas; Node supports only part of `$compute`; delta/collection PATCH are Java-only (beta).
- Types: UUID Edm.Guid, Timestamp DateTimeOffset, Time TimeOfDay; `Vector` not allowed; V2 maps Date to Edm.DateTime.
- Write vocabulary terms as `@UI.LineItem`, `@Common.Text`; nested `@Common.Text.@UI.TextArrangement: #TextOnly`; abstract records need `$Type`; dynamic `@UI.Hidden: (status <> 'O')` (Fiori must support the expression); `$edmJson` only as fallback.
- Aggregation: `@Aggregation.default: #SUM` on measures, `@Semantics.amount.currencyCode`.
- V2: `npm add @cap-js-community/odata-v2-adapter`; serves V2 under `/odata/v2/...` beside V4. Deprecated; check current config keys before use.

## 9. Fiori elements and drafts

- Fiori apps in `app/<x>/` with annotations in `app/<x>/fiori-service.cds`, imported by `app/services.cds`; i18n bundles `_i18n/i18n_<locale>.properties` with underscores.
- Prefer `@title`, `@readonly`, `@mandatory` over raw vocabulary.
- Drafts: `annotate AdminService.Orders with @odata.draft.enabled;` adds `Orders.drafts` and `IsActiveEntity`.
- Node: NEW/PATCH/SAVE/DISCARD handlers on `Orders.drafts`, EDIT on the active entity; bound actions are inherited (register both). Lock 15 min (`cds.fiori.draft_lock_timeout`), cleanup 30 days (`cds.fiori.draft_deletion_timeout`).
- Validate on active entities too (direct PATCH bypasses draft UI). No draft-enabled entities in JOIN views; no manual filters on draft fields. Localized + draft: `@fiori.draft.enabled` on the base entity.

## 10. S/4 and ABAP porting notes

- Do not rebuild VDM I_/C_ layers: persistence entities plus service projections only. Convert 'X'/' ' flags to Boolean, emulated decimals to Decimal, repeated column groups to compositions.
- Map types: CHAR/NUMC to String(n), DATS to Date, CURR/QUAN to Decimal(p,s) plus currency/unit; ISO code lists differ from SAP keys (T005): plan a mapping.
- Model imported S/4 entities with `as projection on` so OData delegation still works (see `s4-integration-events.md`). Concept parallels: drafts like RAP drafts, handlers like determinations/validations, actions like RAP actions, commit per request instead of COMMIT WORK.

## 11. Closing checklist

- [ ] `cuid`/`managed`/reuse types used, String lengths set, no reserved or `$` names
- [ ] One service per use case, projections with `excluding`, UI and auth annotations in separate files
- [ ] Declarative constraints first; handlers use `req.reject/error`, cds.ql tagged templates, no shared module state
- [ ] cds 10 result shapes, `$count` in custom READ, all `emit` and manual `cds.tx` awaited/finished
- [ ] Drafts: handlers on `.drafts` and active entity, validation also for active writes
- [ ] No CAP MCP/agent service proxies SAP application (S/4) APIs
