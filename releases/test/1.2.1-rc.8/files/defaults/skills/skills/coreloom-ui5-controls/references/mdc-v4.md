# MDC controls and Fiori elements building blocks on OData V4 (reference of coreloom-ui5-controls)

Source: UI5/plugins-coding-agents@2e5f5d6 ui5-best-practices-mdc (+ references) (Apache-2.0); DanKromp/skillOverflow@bfea988 skills/fiori-flexible-programming (Apache-2.0, community, not SAP-verified); adapted for Coreloom.
Band warning: upstream targets UI5 1.136. The MDC library was long restricted to SAP-internal use and its delegate APIs changed between releases (e.g. `key` replaced `name` in property info) - before using MDC freestyle on UI5 1.120 or lower read the API reference of that exact version and confirm the controls are public there [check on the system].
On those releases prefer Fiori elements V4 with building blocks; on V2 services use smart controls.

## 1. Order of preference on OData V4
1. Fiori elements floorplan configured by annotations and manifest (`coreloom-ui5` fe-recipes).
2. Building blocks (`sap.fe.macros`: Table, FilterBar, Chart, Field, ...) inside a custom section or custom page of a Fiori elements app - they keep draft, navigation and personalization behaviour. They need V4 metadata and run inside the Fiori elements app context.
3. MDC controls with own delegates in a freestyle app.
4. Plain `sap.m` / `sap.ui.table` controls with V4 bindings.

## 2. Building blocks in a Fiori elements V4 app
- Table / Chart / FilterBar: `metaPath` points to the annotation (`/Entity/@com.sap.vocabularies.UI.v1.LineItem`, `.../SelectionFields`, `.../Chart`) or a navigation path; ids are mandatory and stable.
- Field: `metaPath` to the property; it renders by metadata like an object page field.
- Building block attribute names and availability changed across releases (`contextPath`, `metaPath`, personalization, export settings): check the system's version.

## 3. MDC delegate pattern
- Each control names a delegate module with a payload (`delegate="{name: 'my/app/delegate/TableDelegate', payload: {...}}"`) - the path must resolve to a real module.
- OData V4 base delegates: table and filter bar from the `odata/v4` delegate modules, chart from the V4 viz-chart delegate, value help, link and multi-value field from their generic delegates. JSON models extend the generic (non-OData) delegates.
- `fetchProperties` returns property info: `key` (formerly `name`), `label` (from i18n), `dataType` = the full OData type name for V4 (`sap.ui.model.odata.type.String`, `...Decimal`) or a simple type for JSON, plus sortable / filterable / groupable / aggregatable as needed. Return only what the control needs.
- `updateBindingInfo` applies filter-bar conditions and search to the binding - without it conditions do nothing.
- All delegate methods return promises; keep delegates small, helpers loaded on demand.
- Conditions are created with the condition factory (`Condition.createCondition(operator, values)`), never as hand-made JSON.
- Personalization only through `p13nMode` (table: Column, Sort, Filter, Group; chart: Item, Sort, Filter, Type; filter bar: Item).
- Never reach into the inner table or chart; use the MDC API.
- `ariaLabelledBy` on FilterBar and Chart; labels in property info.

## 4. Errors
| Symptom | Cause |
|---|---|
| delegate could not be loaded | wrong module path in the delegate attribute |
| chart empty | dimensions without groupable, measures without aggregatable |
| filter field missing | property not returned, or hidden filter |
| wrong inner control | data type name not fully qualified or wrong namespace |
| personalization empty | no p13nMode, or properties without sortable / filterable |
| value help does not open | not connected to the field, or no popover / dialog container |
| conditions ignored | updateBindingInfo missing |
| link only text | link type resolved to text in the link delegate |

## 5. Controller extensions in Fiori elements V4 (flexible programming)
- Extension points in the manifest of the page target: custom sections (fragment, position relative to an anchor facet id, title), custom columns in the control configuration of the line item, custom actions (handler module and method, enabled / visible), custom pages as last resort.
- Controller extension: `ControllerExtension.extend` registered under `sap.ui.controllerExtensions` for the floorplan controller (List Report or Object Page controller name). Framework hooks are overridden inside `override` (e.g. edit-flow hooks such as before-save, routing hooks) - only the hooks needed; custom handlers outside `override`.
  Controls by `this.base.byId` / the extension API, never the core lookup. Hook names and availability per release [check on the system].
- Navigation from an extension: the extension API's routing for in-app routes; cross-app through the shell navigation service (`coreloom-ui5` freestyle reference) - never `window.location`.
