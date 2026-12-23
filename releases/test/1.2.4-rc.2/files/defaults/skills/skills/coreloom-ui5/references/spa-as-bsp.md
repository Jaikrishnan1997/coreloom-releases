# Custom single-page app (React, Svelte, Vite) served as a BSP with a launchpad tile (reference of coreloom-ui5)

Status: proven on S/4HANA 2023 on-premise (SAP_UI 758) in the owner's own app; other releases unverified (the repository upload service and the launchpad tools differ by release - `coreloom-release-gate`). Not for Public Cloud. Coreloom deploys through its own deploy plan; the command-line and report routes below are what a person can use.

## 1. When, and which launch type
A non-UI5 frontend built to static files, stored in the ABAP UI5 repository, calling ICF handlers and OData services of the SAME system - the user's SAP session is the only logon (no second login, no CORS).
| | A. plain app + URL target mapping (default) | B. app inside a minimal UI5 component |
|---|---|---|
| target mapping type | URL, relative, no system alias | SAPUI5 app (component id) |
| launchpad services (title, back, navigation with parameters) | none | available |
| use for | stand-alone tools, dashboards, chat-style apps | navigation to and from other Fiori apps |
Never the SAPUI5 type for a plain app: it requires a component id. Prefer Fiori elements or UI5 when the app is a list / object / form over a service - a custom app is the last rung (`coreloom-lean-change`).

## 2. Project rules
1. Relative base path in the bundler: the app is served from the repository path of the BSP and must not use absolute asset URLs.
2. Hash or in-memory routing only: the repository serves files, a deep link without hash returns 404.
3. Same-origin, relative API paths; never host, port or client in the bundle.
4. Every request sends credentials, accepts JSON and carries the "requested with" header; appends the client when known; treats an HTML answer with status 200, or 401, as "session expired" (show a reload prompt, never loop into the logon page).
5. CSRF: modifying OData requests fetch the token on a GET, cache it and refetch once on 403 with "token required". An own ICF handler has no framework token, so the backend rejects non-GET requests without the custom header, or implements its own token.
6. No secrets in the bundle: keys for external services stay in ABAP (secure store, destination).
7. Texts through i18n; language and theme from the launch URL when the target mapping passes them.
8. Large data: server paging, virtual tables, hard caps, aggregation in views - not in the browser.
9. Long backend work becomes a job with polling; a dialog work process is never held for minutes.

## 3. Deploy and transport
- Prerequisites once per system (a basis task, named in the plan): the repository upload service active, the ICF nodes of the UI5 repository and of the app's handler active, a deploy user with development and transport authorization, package and workbench request.
- BSP name: customer namespace, at most 15 characters. Test the direct repository URL with the client parameter before any launchpad work.
- Routes: Coreloom's deploy plan for the built folder; or the UI5 repository deployer command line; or the repository upload report in the system.
| Object | Request |
|---|---|
| the BSP with all built files | workbench |
| catalog, target mapping, tile, space, page | customizing (launchpad content tools) |
| role | own request or rebuilt per system |
| ICF node, handler class, service registration | workbench |

## 4. Launchpad
Catalog -> target mapping (semantic object at most 30 characters, action; type URL; the RELATIVE repository URL of index.html; system alias empty; all devices; additional parameters allowed;
optional parameters that pass the user's language and theme) -> static tile with the same object and action -> space / page -> role with the catalog AND the authorization for the ICF node and services -> launchpad caches invalidated. Content and roles are changed by a person from Coreloom's specification (`coreloom-roles-sod`).

## 5. Security
- Authorization is enforced in ABAP (ICF authorization, authority checks, access control); hiding a button is not security.
- Content security policy: self for scripts, styles, fonts and connections; data URLs for images; no external CDNs (bundle the fonts); an inline start script needs a nonce or the unsafe-inline source.
- Text from users or a model is rendered escaped or through an allow-listed markdown subset - never as raw HTML.
- Local storage for comfort settings only.

## 6. First look by symptom
| Symptom | Look at |
|---|---|
| blank page, 404 on assets | absolute base path in the build |
| 404 on reload of a sub-page | path routing instead of hash routing |
| second logon or logon page inside the app | absolute host or other origin in an API path; expired session not handled |
| 403 on save | CSRF token missing or stale; handler rejects the request without the custom header |
| tile opens nothing | target mapping type or URL not relative; role lacks the catalog; caches |
| old version after deploy | browser and launchpad caches; file names without content hash |
| works in preview, fails in the system | development proxy rewrote cookies or paths that the system does not |

## 7. Closing checklist
- [ ] type check and build pass; the built index uses relative asset paths; no host or client in the bundle
- [ ] request helper: credentials, custom header, session-expiry handling, token retry
- [ ] direct repository URL works; then target mapping (URL, relative, no alias), tile, role, caches
- [ ] tile opens without a second logon; backend calls answer; no secret in the built files
