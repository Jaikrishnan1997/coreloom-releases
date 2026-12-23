# Freestyle SAPUI5: legacy-free code, OData V4 model, draft, performance, security, tests (reference of coreloom-ui5)

Status: rules for SAPUI5 1.120 (S/4HANA 2023) from SAP's UI5 documentation as read by the owner (doc) and his apps (proven where said). The UI5 version of the connected system decides - an API's "since" is checked against it; current online samples describe newer versions. Older UI5 on ECC: unverified.

## 1. Legacy-free rules
- Modules: define with dependencies, require lazily inside code; nothing declared above the define call; no global names (no sap.m.Button without requiring it).
- Component: manifest-first, implements asynchronous content creation; root view and routing asynchronous. Manifest version for 1.120 is 1.60 (the 2.x manifest needs a much newer UI5).
- Libraries used by the first view are manifest dependencies; a lazy library is loaded explicitly before use.
- Standalone page: asynchronous bootstrap, component support module, no inline script or style.
- i18n: list the supported locales and the fallback locale exactly as the files that ship - otherwise 404 requests per language.
- Views are XML. Controls by the view's id lookup, never the core's. Fragments through the controller's load-fragment (asynchronous, cached promise). Event handlers start with a dot. Formatters and helpers are required in the view (core require).
- No hidden-by-visible lazy UI: load the fragment or route when needed. No overriding of standard control methods, no DOM manipulation, no time-out workarounds.
- Accessibility: every input has a label; icon-only buttons a tooltip from i18n; meaning never by colour alone.
- Binding types are required and passed as instances; a list binding template states whether it is shareable; models created in code are destroyed on exit.
- V4 binding of a non-string control property with a formatter needs target type any.

## 2. Deprecated on 1.120 -> use
| Deprecated | Use |
|---|---|
| core id lookup, core message manager, core init hook | view id lookup, the Messaging module, core ready |
| configuration getters for language, time zone, theme, format locale | the Localization, Theming and Formatting modules |
| library resource bundle from the core | the library module's bundle getter |
| synchronous view / fragment / component factories | their asynchronous create functions |
| jQuery.sap utilities, synchronous require | the modular base utilities, asynchronous require |
| synchronous JSON load | asynchronous load with its promise |
| V4 model synchronization mode | omit it |
The whole core object (except ready) and the configuration object are deprecated from 1.120.2: lint findings on them are fixed, not suppressed.

## 3. OData V4 model
- Groups: the automatic group (batched) for reads and immediate saves; an application group for save / cancel forms (submit the batch or reset changes); never the direct mode. The single-request group does not exist on 1.120.
- All changes of a batch go into ONE change set; patches to the same entity are merged. One submit per action call when each must succeed or fail alone, with continue-on-error for the group.
- A submit rejects only when the whole batch fails: check for pending changes afterwards.
- Operations on 1.120: bind the operation (name with the service namespace from the metadata), set parameters, EXECUTE (the newer invoke method does not exist yet). Inherit expand and select and replace the context with the returned entity so list and detail stay in sync.
- Automatic expand and select builds the query from the bindings; with a list factory function name the properties yourself.
- Detail bindings relative to the row context send no own request. List to detail without a second read: keep-alive context.
- Count through the binding parameter. Value lists used by several controls: shared request.
- After an action that changes other data and declares no side effect: request side effects for the paths, or refresh the binding.
- Mass changes and aggregations happen on the server (action, view), never in a client loop.

## 4. Draft in a freestyle app
Edit: execute the Edit action on the active context (replace with the returned draft; keep the active context alive for Cancel). While editing, changes are patched automatically; before Activate submit the update group so nothing is pending. Cancel: replace the draft context with the active one and delete the draft. A draft indicator driven by the binding's patch events.

## 5. Messages
Backend messages arrive in the Messaging model: state messages carry targets (field value states), transition messages are for a popover or toast. Register the view, switch on validation handling in the manifest, show a message popover bound to the model. Severity 1 success, 2 information, 3 warning, 4 error. No own parser for error bodies.

## 6. Performance, in this order
1. Support Assistant without high findings. 2. Asynchronous bootstrap, component and routing. 3. Dependencies in the manifest only. 4. Locales declared. 5. Library preloads active (no debug mode). 6. Component preload built and deployed - no single controller requests in the network tab. 7. Model preload with early requests. 8.
  The launchpad's metadata cache token on the metadata request (else recalculate the app index). 9. More than about 100 rows: the grid table, server paging, no heavy control per cell. 10. Render first, show busy, never block on data.

## 7. Security
| Topic | Rule |
|---|---|
| content security policy | no inline script or handler, no eval, no string time-outs (silently ignored under a policy) |
| HTML in text | sanitise untrusted HTML; every other control encodes itself; own encoding only through the base security modules; URLs validated |
| barcode scanning | the scanner control needs the WebAssembly-eval source in the policy |
| framing | a frame-ancestors header on the server |
| local storage | layout only - never business data or credentials |
| validation | always on the server; client types are comfort |

## 8. Tests
- Test starter layout (suite page, test page, suite module) with QUnit 2 and Sinon 4 pinned.
- QUnit: formatters, custom types, filter builders, pure helpers; controllers with stubbed view access; never the backend.
- OPA5: start the component (not an iframe), automatic waiting on, page objects, teardown. OData V4 has no built-in mock server: the Fiori tools mock-server middleware or a recorded mock service.
- Fiori elements apps use the Fiori elements test library with its generated journeys.

## 9. Not on 1.120 although current samples show it
invoke on an operation binding (use execute); the single-request group; manifest version 2; reading only side-effect targets after an action (1.127 - declare side effects anyway); event-driven side effects. The UI5 linter targets newer versions: before taking a suggested replacement, check its "since".

## 9a. Types, i18n, dates, navigation (adopted)
Source: UI5/plugins-coding-agents@2e5f5d6; DanKromp/skillOverflow@bfea988 (community, not SAP-verified); Apache-2.0.
- Types by model: OData types (`sap.ui.model.odata.type.*`) for OData V2 AND V4 models (there is no separate V4 type namespace), simple types (`sap.ui.model.type.*`) for JSON models; never mixed.
  Prefer a type with format options (grouping, decimals, currency style) over a formatter; a custom type (format, parse, validate - throwing the model's validate / parse exceptions, required in the define) when two-way input needs validation; formatters only for one-way logic no type covers.
- Types and formatters used in XML are required with `core:require` (UI5 >= 1.69) or are controller members; never named by global path.
- V4 data access in code: read only after `requestContexts` / `requestObject` resolved (`getObject` before that returns undefined); create through the list binding's `create` and wait for `created()`; delete through the context's `delete` with the group; property changes with `setProperty` on the context. The automatic group submits by itself - call `submitBatch` only for an application group.
- i18n texts with parameters use placeholders ({0}, {1}) and the bundle's getText with an array; never concatenate translated fragments. Only the base i18n file is edited by developers; translations come from the translation process of the repository [check on the system for how the client translates UI5 apps in the ABAP repository].
- Dates: store and send ISO / model values, format only for display through types or DateFormat; from UI5 1.111 create dates with `UI5Date.getInstance` (time-zone aware), below with care for the user's time zone. Numbers and amounts through NumberFormat or types (locale separators, currency code).
- Navigation: in-app through the router (manifest routes and targets, route patterns with all key fields - for draft entities including the active-entity flag);
  cross-app only by semantic object and action through the shell navigation service obtained asynchronously from the required `sap/ushell/Container` module (CrossApplicationNavigation on older releases, the Navigation service where the system's version has it [check on the system]); never `window.location` or hard-coded app URLs;
  the inbound is declared in the manifest and the target mapping exists in the launchpad content (`coreloom-ui5` section 5).
- Controls, tables, smart / MDC controls, accessibility and design review: `coreloom-ui5-controls`. Deprecated API fixes with release bands: `coreloom-ui5-fix-review`.

## 10. Closing checklist
- [ ] no deprecated API, no synchronous loading, no global names; lint clean for the system's version
- [ ] manifest: version, dependencies, locales, model settings, routing asynchronous
- [ ] V4: groups chosen, operations executed with context replacement, messages through the model
- [ ] component preload in the build; network tab checked
- [ ] policy-safe code; nothing sensitive in storage
- [ ] tests for formatters and the main journey
