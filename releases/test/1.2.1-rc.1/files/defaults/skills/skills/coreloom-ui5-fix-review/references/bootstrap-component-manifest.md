# Bootstrap, Component, manifest and CSP fixes (reference of coreloom-ui5-fix-review)

Source: UI5/plugins-coding-agents@2e5f5d6 fix-bootstrap-params, fix-component-async, fix-manifest-json, fix-csp-compliance (Apache-2.0), adapted for Coreloom. Release bands: `release-bands.md`.
Note: an app started from the launchpad does not use its own index.html bootstrap - the launchpad's bootstrap applies. Bootstrap fixes matter for standalone pages, test pages and local preview.

## 1. Bootstrap script tag (standalone HTML)
Only the bootstrap tag (id sap-ui-bootstrap, or the source ending in the UI5 core file) is edited. Every other script tag stays as it is; inline ones are handled in section 4.
| Finding | Fix |
|---|---|
| missing async parameter | add async = true (all releases) |
| missing compat-version | add compat-version = edge |
| async = false | true |
| abandoned parameters (no-duplicate-ids, auto-aria-body-role, manifest-first, origin-info, areas, trace, xx-no-less) | remove |
| binding-syntax = simple / complex | remove (complex syntax follows from compat-version edge) |
| animation = true / false | animation-mode = full / minimal (check the parameter exists on the system's version) |
| camel-case attribute names (compatVersion, resourceroots, preload=async) | kebab-case (compat-version, resource-roots), async = true |
| deprecated theme (bluecrystal, belize family, hcb, ux, platinum, goldreflection) | SAP Horizon theme family on UI5 >= 1.102; SAP Quartz (Fiori 3) family below |
| deprecated library in libs (commons, ux3, makit, me, ca.ui, suite, zen.*, sac.grid) | remove ONLY after the code no longer uses it (family 4); otherwise readiness finding |
Preserve indentation; no empty lines left behind.

## 2. Component: asynchronous content creation
- Add the marker interface: `interfaces: ["sap.ui.core.IAsyncContentCreation"]` INSIDE the `metadata` object, next to `manifest: "json"`. Placed beside `metadata` it is silently ignored. Check the indentation after the edit.
- The interface is a string. It is never added to the define dependency list (no such loadable module - runtime error). Remove it from the dependencies if found there.
- Add `manifest: "json"` when missing.
- UI5 >= 1.89 only. Below: keep `async: true` on rootView and routing config, and say so.
- With the interface present, `async` on rootView and routing config is redundant: remove only these two; `async: false` anywhere on them is removed in every case.
- A component inheriting from a base component that already implements the interface needs nothing.
- Inline manifest in Component.js: same edits on the inline object; the interface still sits in `metadata`.
- Fiori elements apps: the framework's component handles this; do not touch the generated Component.js beyond what the linter reports.

## 3. manifest.json
| Finding | Coreloom rule |
|---|---|
| `_version` below 2 | readiness only below UI5 1.136. On >= 1.136: change ONLY the root `_version`, and in the same pass rename routing `viewPath`->`path`, `viewName`->`name`, `viewId`->`id`, `viewLevel`->`level`, keep `viewType`, add `type: "View"` (config, or per target when targets mix views and components) |
| `_version` below 2 (cont.) | on >= 1.136, same pass: remove `async` from rootView and routing config only, remove `sap.ui/supportedThemes` and synchronization mode |
| minUI5Version below 1.136 | never raised beyond the system's version: readiness only |
| deprecated library or component in dependencies | remove after the code no longer uses it |
| view type JS / JSON / HTML / Template | the view file must be rewritten as XML first (plan item); then change the type |
| empty `sap.ui5/resources/js` | remove (and an empty `resources`) |
| non-empty `resources/js` | move the scripts into modules required by the code (plan item) |
| deprecated model class in models | manual plan item (e.g. the old OData model to the v2 OData model) |
Never touch `async` on models, data sources, component usages or custom sections - only rootView and routing config. Nested `_version` values stay. Manifest v2 also turns silent view / fragment syntax errors into exceptions: preview every view after the switch.

## 4. Content security policy (inline scripts)
Rule: never delete inline script content - move it to a file and reference it with a source attribute.
| Inline pattern | CSP-safe form |
|---|---|
| inline code after the bootstrap that starts the app | module-based on-init attribute pointing to an init module, or ComponentSupport with a component div |
| inline configuration object | a module that returns the object, required by its consumers; or an external script file |
| onclick / onload / onerror attributes | external script adding event listeners |
| server-rendered values in script | meta tags or data attributes read by the external script |
| test page with inline QUnit start | test starter (`tests-modernization.md`) |
| inline style blocks / style attributes | CSS file and classes |
Not to copy from upstream: loading configuration with a synchronous request (deprecated and blocked by policy in many setups) - use a module or an asynchronous load. JSON or XML data islands with a non-script MIME type are not findings.
On the ABAP repository the policy itself is set by the server / launchpad (`coreloom-ui5` freestyle reference, security table); the app must simply not need unsafe-inline or unsafe-eval.

## 5. Checks
- [ ] bootstrap: only the bootstrap tag changed; other scripts intact
- [ ] interface inside metadata, as a string, UI5 >= 1.89 confirmed
- [ ] manifest: version and minUI5Version within the system's band; async removed only where allowed
- [ ] every inline script externalised, none deleted; preview console clean
