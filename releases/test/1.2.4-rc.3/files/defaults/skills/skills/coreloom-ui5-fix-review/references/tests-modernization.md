# UI5 tests: test starter, QUnit 2, OPA5 (reference of coreloom-ui5-fix-review)

Source: UI5/plugins-coding-agents@2e5f5d6 modernize-test-starter, ui5-best-practices-qunit, ui5-best-practices-opa5, fix-linter-blind-spots (QUnit patterns) (Apache-2.0); DanKromp/skillOverflow@bfea988 skills/ui5-testing (Apache-2.0, community, not SAP-verified); adapted for Coreloom. Tests run in the local preview of the workspace, never against production data (`coreloom-test-run`).

## 1. What a freestyle app's test folder should hold
- One generic test page plus a declarative suite module (`testsuite.qunit.js`) - the test starter concept - instead of one hand-bootstrapped HTML page per test. Its availability on old UI5 lines is [check on the system]; if the system's UI5 cannot serve it, keep the existing pages and only apply sections 3 and 4.
- Suite defaults: QUnit version 2, Sinon version 4 (loader map of the old sinon and the sinon-QUnit bridge to the new ones), loader paths for the app namespace (relative to the generic page), coverage limited to the app namespace and excluding its test folder, theme of the system's band. The page pattern uses the `ui5://` prefix with the suite and test placeholders.
- Entries: unit tests through one aggregating entry; each OPA journey as its own entry (selective runs). Every resource-root mapping found in old test pages becomes a loader path (recompute relative paths from the new page's folder).
- Legacy pages: test drivers (per-test qunit pages) are converted; test hosts (the page the OPA iframe loads), the old suite page (replaced by the suite module) and launchpad sandbox pages used for manual preview are not test drivers. Pages that override the loader (redefining define / require) are reported, not rewritten.
- The local launchpad "new sandbox" of current tooling needs a UI5 far newer than on-premise releases: not adopted.

## 2. Unit tests (QUnit 2)
- Each test file is a define module; no `Core.attachInit` / `Core.ready` wrappers, no QUnit 1 globals (`test`, `asyncTest`, `ok`, `start`, `stop`). `assert` is the test function's parameter.
- `const` / `let`, one declaration per line; arrow functions instead of bind for callbacks that need no own this.
- Async: `async` test functions awaiting promises instead of `assert.async()` callbacks; every async test states `assert.expect(n)` so a callback that never fires fails the test. Event waits: a small helper that resolves on `attachEventOnce`.
- Rendering waits: the next-UI-update helper where the system's UI5 has it (module path and band [check on the system]; the `sap/ui/test/utils` path is the current one); with fake timers pass the clock. Where only `Core.applyChanges()` exists, keep it with a one-line comment saying why.
- Sinon: `sinon.createSandbox()` (restore in afterEach) or the bridge's `this.stub/spy/mock` - not both in one module. Fake timers restored in afterEach.
- Every module has beforeEach / afterEach creating and destroying its controls; helpers that create controls destroy them in `finally`. No state shared between tests.
- Titles describe the behaviour as a sentence; unique per module. ASCII only in test sources.
- What to unit test: formatters, custom types, filter / sorter builders, pure helpers, controller logic with stubbed view and model access. Never the backend.

## 3. OPA5 integration tests
- Layout: one entry module for integration tests, `pages/` with one page object per view (plus one for cross-view actions such as navigation), one journey per feature.
- Global `Opa5.extendConfig` in the entry: `autoWait: true`, the view namespace, the app's start parameters, and the teardown at the end of each journey (`iTeardownMyApp` / the matching teardown of the start method).
- Start the component (`iStartMyUIComponent`) where the app does not depend on the launchpad shell; apps that need the shell run in a frame against a test host page. Do not switch an app between the two without a plan.
- Page objects: `waitFor` with id + viewName, matchers (aggregation length, properties, binding path), actions (Press, EnterText), a clear errorMessage; assertions through `Opa5.assert`. Select controls by id and view, never by generated DOM ids.
- OData V4 has no built-in mock server: use the tooling's mock-server middleware with recorded metadata and data, or a mock service; V2 apps can use the UI5 mock server. Mock data are invented stand-ins, never copied client data (`coreloom-safety-rules`).
- Fiori elements apps: the generated test-library journeys (V2: the Fiori elements test library; V4: `sap.fe.test`) kept green; add a journey when a critical flow changes.
- End-to-end browser tests outside the app (WebdriverIO-based wdi5, successor of the deprecated UIVeri5) are a project decision; Coreloom's own preview and browser tools cover the change check.

## 4. Migration findings to fix in tests
| Finding | Fix |
|---|---|
| QUnit 1 globals | QUnit 2 API with `assert` parameter |
| `QUnit.ok(...)` or bare `ok(...)` in OPA callbacks | `Opa5.assert.ok(...)` with Opa5 required |
| mocks overwriting the app's global namespace | sinon stub on the required module, restored after the test |
| test files reading app modules by global path | define dependencies with the test-resources prefix for test modules |
| inline bootstrap / inline QUnit start in test pages | test starter (section 1) - also fixes the CSP finding |

## 5. Checks
- [ ] suite module and generic page, or a stated reason to keep old pages on this UI5 line
- [ ] no QUnit 1 globals; async tests with expect counts; sandboxes restored
- [ ] OPA: autoWait, page objects, teardown, mock data invented
- [ ] journeys of Fiori elements apps green in preview
