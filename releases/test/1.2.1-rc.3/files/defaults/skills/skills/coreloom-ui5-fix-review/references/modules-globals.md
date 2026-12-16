# Module system and global access (reference of coreloom-ui5-fix-review)

Source: UI5/plugins-coding-agents@2e5f5d6 fix-js-globals (+ core-api-replacements), fix-xml-globals (+ placement-and-binding), fix-pseudo-modules, fix-linter-blind-spots, fix-cyclic-deps (Apache-2.0), adapted for Coreloom. Release bands: `release-bands.md`. Upstream detection scripts are not used; the method is described here.

## 1. JavaScript: global access
| Case | Fix |
|---|---|
| framework class by global name (new sap.m.Button) | add the module to the define dependencies, use the parameter |
| app module by global name (`my.app.util.Helper`) | add `my/app/util/Helper` as dependency; FIRST read the target's return: class, instance or object as returned; a side-effect module without return is fixed first (local variable + return) |
| file assigns to a global namespace and returns it | local variable (with var/const - without it is again a global) + return it; replace every in-file use |
| `jQuery.sap.declare` / `jQuery.sap.require` legacy module | wrap in define; requires become dependencies; global assignment becomes the return; fix ALL other globals of the file in the same pass |
| `sap.ui.controller("name", {...})` definition (two arguments) | define + `Controller.extend("name", {...})` with return; keep the name even if it differs from the path. One-argument form is an instance lookup: report, do not rewrite. FE V2 extension controllers: `deprecated-apis.md` section 6 |
| `jQuery(...)`, `$(...)`, `jQuery.each/extend/proxy/...` | add the third-party jQuery module as dependency, replace `$` by the parameter; do NOT rewrite standard jQuery calls |
| `jQuery.sap.*` utilities | dedicated base modules (table below) |
| `sap.ui.getCore().*` | section 2; in controllers `this.byId(localId)` (all versions) |
| probing (`if (sap.ui.fl && ...)`) | optional module: synchronous `sap.ui.require("path")` returns the module or undefined; for lazy use the asynchronous array form |
| binding type given as a string in JS | require the type class and pass an instance |
| string formatter in a JS binding | pass the function reference |
| `delete sap.x` | remove; use a local object |
| `sap.ushell.Container` by global | require `sap/ushell/Container`; tests stub the module with sinon, never build global chains |
Insert new dependencies at the BEGINNING of the array and parameters: legacy files often have trailing side-effect imports without parameters, and appending would shift the mapping. Parameter names = the module's short name. A global assignment nobody reads is deleted, not imported. Never use a named first argument for new define calls (anonymous modules only).

## 2. Core facade and jQuery.sap replacements (respect bands)
| Old | New (band) |
|---|---|
| `jQuery.sap.log.*` | `sap/base/Log` (1.58) |
| `jQuery.sap.uid`, `equal`, `getObject` / `setObject`, `assert` | `sap/base/util/uid`, `deepEqual`, `ObjectPath.get/set`, `sap/base/assert` (1.58) |
| `jQuery.sap.extend(true, ...)` / flat | `sap/base/util/merge` (no "deepExtend" module exists) / `Object.assign` |
| `jQuery.sap.encodeHTML` / `encodeURL` / `encodeJS` | `sap/base/security/encodeXML` / `encodeURL` / `encodeJS` |
| `jQuery.sap.delayedCall` / `intervalCall` | `setTimeout` / `setInterval` with a bound function |
| `jQuery.sap.getUriParameters()` | `URLSearchParams` on the location |
| `jQuery.sap.resources` | `sap/base/i18n/ResourceBundle.create` (asynchronous variant preferred) |
| `jQuery.sap.KeyCodes` | `sap/ui/events/KeyCodes` |
| `jQuery.sap.storage` | `sap/ui/util/Storage` |
| `jQuery.sap.registerModulePath` / `getModulePath` | manifest resource roots or `sap.ui.loader.config`; `sap.ui.require.toUrl` |
| `jQuery.sap.byId` / `domById` | `document.getElementById` (escape ':' and '.' when wrapping in jQuery) |
| jQuery `control()` | `Element.closestTo` (1.106) |
| core `attachInit` | `Core.ready()` (1.118); only in boot scripts, never in controllers |
| core `byId` | controllers: `this.byId`; elsewhere `Element.getElementById` (1.119) |
| core `getEventBus` | `EventBus.getInstance` (1.119); a component's own event bus is preferred |
| core `getLibraryResourceBundle(lib)` | `Lib.getResourceBundleFor(lib)` (1.118); no-argument form meant "sap.ui.core" |
| core `loadLibrary(lib, async)` | `Lib.load({name})` (1.118) |
| core `getMessageManager` | `Messaging` (1.118) |
| core `getComponent` / `createComponent` | `Component.getComponentById` / `Component.create` (1.56) |
| core `applyTheme`, theme-changed events | `Theming.setTheme`, `Theming.attachApplied` (1.118) |
| configuration language / time zone / RTL | `Localization` getters (1.118+) |
| configuration format settings, calendar | `Formatting` (1.118+); legacy date/time/number format getters become the ABAP format getters |
| configuration animation / accessibility | `ControlBehavior` (1.120) |
| core `isMobile` | `sap/ui/Device` |
| core models (`setModel` on the core) | model on the component or view |
| core interval timer | `IntervalTrigger.addListener` |
Below a row's band: keep the old call, readiness finding.

## 3. XML views and fragments
- Formatter, type, factory or handler named by a global path: add `core:require="{Alias: 'path/to/module'}"` and use the alias. Place it on the control that uses it, or on the nearest common ancestor of all users (scope is the element and its descendants, not siblings). In fragments place it on the real root control, not on the fragment definition, unless several root children share it.
  Name clashes: descriptive aliases. Needs UI5 >= 1.69.
- Event handler without a dot and not a required alias: prefix a dot when it is a controller method. Edit only the reported attribute - the same text elsewhere (ids, keys, plain text) is not a handler.
- Required formatter that uses `this`: append `.bind($control)` ([check on the system] for availability). Decide by reading the function body for every form of `this` (member access, `this` passed as argument, aliases such as `var that = this`, arrow functions); names prove nothing. Factories and event handlers never get a bind.
- Types in binding info (`type: 'sap.ui.model.type.Currency'`): require the type and use the alias.
- Legacy space-separated `template:require` lists become object notation.
- App-namespace globals in XML ARE reported by the linter and fixed here; app-namespace globals in JS are not reported (section 5).

## 4. Pseudo modules and implicit globals
- Enums and data types are taken from the library module: require `sap/ui/core/library` / `sap/m/library` and read `coreLibrary.ValueState`, `mLibrary.ListMode`, `coreLibrary.CSSSize`. Never require `sap/ui/core/ValueState` as if it were a module.
- Classes are required directly (e.g. `sap/ui/unified/DateRange`), never read from a library object.
- `odata.compare`, `odata.fillUriTemplate`, `odata.uriEncode` in expression bindings: require `sap/ui/model/odata/ODataExpressionAddons` (JS dependency, or `core:require` in XML).
- Formatters return primitives or enum string values, never enum objects.

## 5. Blind spots (lint clean, runtime broken)
The linter checks only framework globals in JS. Search the app's own namespace (from `sap.app/id`, dotted form) in code - not in strings or comments (fragment names, extend names, log texts are fine):
1. global assignment inside a define file (`my.app.util.X = {...}; return my.app.util.X;`) -> local variable + return; fix these first.
2. cross-module reads by global path -> dependency (read the target's return first); test files use the `test-resources/` prefix.
3. parameter name not matching the module -> rename the parameter and its uses, then replace; delete `var X = X;` leftovers.
4. never rename a global to a local name without adding the import - a ReferenceError is worse than the global.
5. QUnit 2: tests take `assert` as parameter; `QUnit.ok(...)` / bare `ok(...)` become `assert.ok` (unit) or `Opa5.assert.ok` (OPA, with `sap/ui/test/Opa5` required).
6. tests mocking by overwriting global namespace chains -> sinon stubs on the imported module, restored in the module's afterEach.

## 6. Import cycles
Converting globals to dependencies can create cycles (A requires B, B requires A): the loader hands one side `undefined`. Two-node cycles always break; longer chains depend on load order.
Method: build the graph from the define arrays of all app and test files (strip comments first; the define call may be split over lines), keep only the app's own modules, find pairs and strongly connected groups.
Fix: in one module, drop the back-edge dependency and read the other module lazily with the synchronous `sap.ui.require("path")` inside each function that uses it (one per function). Safe only when the target is certainly loaded before the call from every entry point (Component and controllers that load the module).
Choose the side by reachability first, then fewer call sites, then the module with more dependencies keeps its static import. Longer chains: pick the hub (most edges inside the group), make its in-group dependencies lazy, re-check. A use at module top level (outside any function) cannot be made lazy: report it for a manual restructure. Never use the deprecated synchronous-loading `requireSync`.

## 7. Checks
- [ ] every global replaced has a dependency (grep the new names: parameter, local or lazy require)
- [ ] no standard jQuery call rewritten; no "deepExtend"; no named define
- [ ] XML requires placed at the narrowest common ancestor; binds only on formatters that use `this`
- [ ] blind-spot search done for the app namespace in JS and tests
- [ ] cycle check after the whole family; top-level cycle uses reported
