# Converting a UI5 app to TypeScript (reference of coreloom-ui5-fix-review) - future use

Source: UI5/plugins-coding-agents@2e5f5d6 plugins/ui5-typescript-conversion/skills/ui5-typescript-conversion (+ its conversion test folder) (Apache-2.0), adapted for Coreloom.
Status: not part of any standard Coreloom flow today. Use only when the owner asks for a TypeScript app. The deployed result is still JavaScript built by the UI5 tooling; the ABAP repository holds the build output. Package and tooling changes need the owner's approval and must work offline in the client's build setup; Coreloom does not install packages on its own.

## 1. Preconditions
- Legacy-free JavaScript first: families 2-4 of `coreloom-ui5-fix-review` done (no globals, define modules, asynchronous loading). Converting legacy code to TypeScript multiplies the work.
- Type definitions of the SAPUI5 version the system runs (types package matching that version), TypeScript, the UI5 tooling transpile task and middleware, and the TypeScript ESLint plugin only if ESLint already exists. No major version bumps of existing tools.
- A tsconfig: strict on, strictNullChecks and strictPropertyInitialization may stay off at first, allowJs on (mixed project during conversion), root = webapp, path mapping app namespace -> webapp, the UI5 types plus jQuery and QUnit types. A type-check script (compiler without emit).

## 2. Order and rules
1. Central modules first (base controller, component, formatters, models), then their consumers.
2. Keep ALL comments and JSDoc; add `@namespace <namespace>` in the JSDoc directly above each class (the namespace = the full class name without the last segment). Without it the transpiler cannot generate the UI5 class name.
3. `X.extend("name", {...})` -> `export default class Name extends X`; config members become class members; `export default` directly on the class (a separate export breaks the interface generator).
4. `sap.ui.define` -> ES imports + default export; `sap.ui.require` array form inside methods -> dynamic import.
5. Types: no `any`, no `unknown` casts; use the specific control classes for `byId` results, `getBinding`, `getModel`, `getSource`, `getOwnerComponent` (cast to the app's component class), and the specific event types (`Button$PressEvent`, `Route$PatternMatchedEvent`) from UI5 1.115; below, the generic UI5 Event. Browser events: KeyboardEvent / MouseEvent, not Event.
   Do not cast when the type is unclear - leave it and report.
6. `fn.bind(this)` -> arrow functions (bind loses the this type).
7. Members created on the fly in JavaScript are declared with types at the top of the class.
8. Shared types in one folder (e.g. `types/`).
9. Remaining compiler errors that are not clearly recognisable are reported, not hidden.

## 3. Custom controls
- UI5 generates getters, setters, aggregation, association and event methods at runtime; TypeScript cannot see them. The UI5 TypeScript interface generator produces `*.gen.d.ts` files for them (generated, committed, never edited by hand).
- Copy the constructor signatures the generator prints into the start of the class body.
- `static readonly metadata` typed as the MetadataOptions type of the closest base class (type-only import; available from UI5 1.110, plain object type before). Do not repeat inherited properties.
- `static renderer` (inline object with apiVersion 2, or an imported renderer module).

## 4. Tests
- QUnit is imported explicitly in TypeScript tests; the suite module becomes `testsuite.qunit.ts`; tsconfig maps the test namespaces and includes QUnit types.
- OPA page objects become classes extending Opa5 (no createPageObjects; actions and assertions are plain methods; start and teardown are inherited); journeys call them directly; the arrangements object disappears.

## 5. Checks
- [ ] type definitions match the system's UI5 version; no API newer than it
- [ ] every class has @namespace and a direct default export
- [ ] type-check script clean, or remaining errors listed
- [ ] build output (JavaScript) previewed and deployed through the normal deploy card
