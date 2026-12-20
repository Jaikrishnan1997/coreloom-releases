---
name: coreloom-ui5
description: Use when building or changing a Fiori elements or freestyle SAPUI5 app in Coreloom - app type and OData V2 / V4 choice, UI annotations in metadata extensions, manifest, bindings, messages, lint and preview, deployment to the ABAP repository and the launchpad tile. Backend and service come first (coreloom-dependency-build).
---
# UI5 and Fiori: app, annotations, deploy, launchpad

Release scope: every release with a UI5 runtime; the UI5 version, OData V4 and Fiori elements V4 availability come from `coreloom-release-gate` (ECC: UI5 by add-on version, OData V2 through Gateway, no RAP). The "2023" notes are proven on S/4HANA 2023 with UI5 1.120; other versions are unverified.

Order (`coreloom-dependency-build`): backend -> service answers (`test_odata_get`) -> app -> launchpad. The app is found, read and deployed only with `coreloom_ui5_find_app`, `coreloom_ui5_download`, `coreloom_ui5_plan_deploy`; workspace files with the workspace tools; preview with `coreloom_preview_start` and the browser tools.

## 1. Choose the app type (lean: annotations before code)
| Need | Choice |
|---|---|
| list, filter, create / edit / delete on a RAP object | Fiori elements V4 List Report + Object Page |
| worklist without filter bar | Fiori elements worklist |
| analytical list with aggregated charts | Analytical List Page - on 2023 through a read-only OData V2 service |
| scanner flow, wizard, very custom layout | freestyle UI5 with the OData V4 model, or Fiori elements with custom sections (flexible programming model) |
| stand-alone tool with a non-UI5 frontend (last rung) | custom single-page app served as a BSP with a URL target mapping |
| ECC or no RAP | Fiori elements V2 or freestyle on a Gateway service |
Draft editing and hide-by-annotation of create / update / delete need V4. Unbounded or computed DECFLOAT values exposed through V4 broke Fiori elements on 2023: cast to DEC / CURR / QUAN in the view.

## 2. Change of an existing app - before touching it
1. Find and download the deployed app; never edit from memory of a generated template. 2. Read manifest (data sources, models, routing, minimum UI5 version), the annotation sources (backend metadata extension or local annotation file) and the controller extension points. 3.
   Decide where the change belongs: backend annotation (preferred), manifest setting, local annotation, controller code - in that order. 4. Impact: the service's other consumers when an annotation or entity changes (the gate line "Frontend impact" warns; it does not check).

## 3. Rules
Read first, by task:
| Task | Reference |
|---|---|
| any UI annotation, the extension skeleton, basic patterns | `references/annotations-manifest.md` |
| a Fiori elements feature (action button, header, child table, data point, micro chart, quick view, filter bar, page setting), V2 against V4, an annotation error | `references/fe-recipes.md` |
| a new list report + object page, or a freestyle manifest | `references/template-metadata-extension.md` |
| freestyle UI5 code: model, draft, messages, performance, security, tests, deprecated APIs | `references/freestyle-ui5.md` |
| a React / Svelte / Vite app served from the ABAP repository | `references/spa-as-bsp.md` |
| deprecated / legacy code in an existing app, UI5 linter findings, UI5 2.0 readiness, test-page modernisation | skill `coreloom-ui5-fix-review` |
| which control (table, form, filter, value help, message, layout), smart controls on V2, MDC / building blocks on V4, accessibility, Fiori design review | skill `coreloom-ui5-controls` |

- UI annotations live in a metadata extension of the projection view, never in the view: a typo in the view activates silently, the extension is checked. The base view allows extensions; the layer annotation comes first.
- Every visible field is annotated (line item, identification / field group, selection field); positions in steps of 10; technical keys hidden with the UI hidden annotation (the consumption hidden one removes the field from the service).
- An action button needs three things: the action in the behaviour definition, use action in the projection behaviour, the FOR_ACTION record whose data action is the exact action name.
- Side effects come from the behaviour definition (`coreloom-abap-coding` RAP reference); do not duplicate them in a local annotation file.
- Freestyle: manifest first (models, routing, i18n); asynchronous loading everywhere; no deprecated globals; texts only from i18n; bind instead of fetching - no hand-made HTTP calls to the service; saves through the model's batch groups; messages through the message model, no own error parser.
- Every UI5 library used is in the manifest dependencies and the tooling configuration. The minimum UI5 version equals the system's version; no API newer than it (the linter targets newer versions: check the "since" of a suggested replacement).
- Texts: labels from data elements where they exist; nothing hard-coded in views or controllers.
- Phone and tablet: check the widths the users have; scanner fields submit once per complete scan.

## 4. Checks before proposing the deploy
1. Lint and build clean in the workspace (UI5 linter, ESLint of the project) - no gate does this for you. 2. Manifest: data source path equals the published service URL; id and namespace unchanged for an existing app. 3.
   Preview opens against the DEV service without console errors (`coreloom_browser_console`) and the changed flow works: open list, open object, edit, save twice on two different rows, run the action. 4. Deploy in test mode first; then the deploy card. 5. After deploy: app index recalculated when the app does not update; launchpad opens the tile.

## 5. Deploy and launchpad
- Deploy plan (`coreloom_ui5_plan_deploy`): repository name (customer namespace, at most 15 characters), package, transport request; DEV only.
- Tile and target mapping: semantic object + action in the manifest's inbound navigation; catalog entry, target mapping and tile in the launchpad content tools; catalog and page assigned to a role. Roles and catalogs are changed by a person from Coreloom's specification (`coreloom-roles-sod`); `flp_read` shows what exists.
- A new entity set missing in the metadata: activate the service definition and publish the binding again - not a UI problem.

## 6. First look by symptom
| Symptom | Look at |
|---|---|
| all annotations ignored | base view does not allow metadata extensions |
| action button missing | action name, use action in the projection |
| "wrong position (wrong scope)" | entity-level annotation inside the element list or the reverse |
| draft app misbehaves | bound as V2 - needs the V4 UI binding |
| chart section empty | aggregated chart on V4 (2023: V2 read-only service) or measure without default aggregation |
| app unchanged after deploy | app index, browser cache, launchpad cache |
| 403 / 404 on the service | binding not published, service not in the user's role, wrong client |
| save hangs, HTTP 412 | etags changed by a cross-instance write - backend (`coreloom-abap-coding` RAP reference) |
Runtime error in the app: `coreloom-incident-triage` first (network and console evidence), then `coreloom-evidence-first`.
