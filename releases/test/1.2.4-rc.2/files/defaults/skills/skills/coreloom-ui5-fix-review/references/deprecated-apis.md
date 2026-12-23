# Deprecated controls, APIs, renderers, tables, native HTML, Fiori elements V2 extensions (reference of coreloom-ui5-fix-review)

Source: UI5/plugins-coding-agents@2e5f5d6 fix-deprecated-controls (+ control-modernization-details), fix-partially-deprecated-apis, fix-table-row-mode, fix-control-renderer (+ renderer-api-mapping), fix-library-init, fix-xml-native-html, fix-fiori-elements-extensions (Apache-2.0), adapted for Coreloom.
Every replacement is subject to its band (`release-bands.md`); the API reference of the system's UI5 gives the exact replacement.

## 1. Deprecated controls and classes
| Deprecated | Replacement | Note |
|---|---|---|
| `sap.ui.commons.*`, `sap.ui.ux3.*` | `sap.m` / `sap.f` equivalents (TextField -> Input, DropdownBox -> Select or ComboBox) | APIs differ: re-check properties and events |
| old OData model class | `sap.ui.model.odata.v2.ODataModel` | plan item: request behaviour differs |
| `sap.m.MessagePage` | `sap.m.IllustratedMessage` (1.98) | title stays; text + description -> description; icon -> illustration type (NoData, NoEntries, PageNotFound, UnableToLoad, NoSearchResults); nav button and buttons -> additional content; title level dropped |
| `sap.f.Avatar`, `sap.f.IllustratedMessage`, `sap.f.Illustration` | the `sap.m` classes | namespace move |
| `sap.m.UploadCollection` | `sap.m.upload.UploadSet` (or the table-based upload plugin, [check on the system]) | plan item |
| `sap.m.DateTimeInput` | DatePicker / TimePicker / DateTimePicker | binding of the split value is a design decision |
| `sap.m.P13nDialog` and panels, table personalization dialog / controller / provider | `sap.m.p13n` (Engine, Popup, panels) | NEVER auto-converted: different state persistence - report for a plan |
| `sap.ui.table` column menus | `sap.m.table.columnmenu.Menu` [check on the system] | |
| `sap.ui.layout.form.GridLayout` | ColumnLayout or ResponsiveGridLayout | |
| `sap.ui.unified.Shell*`, `ContentSwitcher` | no replacement: redesign (ShellBar, ToolPage, NavContainer) | plan item |
| `sap.ui.comp.variants.VariantManagement` | `sap.m.VariantManagement` [check on the system] | aggregation variantItems -> items; item text -> title; showExecuteOnSelection -> supportApplyAutomatically; showShare -> supportPublic; showSetAsDefault -> supportDefault; showFavorites -> supportFavorites |
| `sap.ui.comp.variants.VariantManagement` (cont.) | `sap.m.VariantManagement` | lifecycle / industry / vendor properties dropped; create the standard variant yourself (key, rename and remove off, first item; selected and default key set) |
| core message manager | `sap/ui/core/Messaging` (1.118) | registerObject, getMessageModel on the module |
| core export classes (Export, ExportType CSV) | `sap/ui/export/Spreadsheet` | asynchronous, promise |
| local busy indicator | control `setBusy` | |
| search providers, core scroll bar | no replacement | remove / ScrollContainer |
Do not trust upstream property mappings blindly: `blocked` is a deprecated Control property (busy-like blocking layer), not an inverted `enabled`; check the API's deprecation text.

## 2. Partially deprecated calls
| Call | Fix |
|---|---|
| theming Parameters.get without object | object with name(s) and callback (band [check on the system]) |
| JSON model loadData with synchronous flag false | asynchronous load (default) and the returned promise; cache flag dropped |
| Mobile.init home icon options | remove; icons belong to the launchpad / web manifest |
| v2 OData createEntry with batchGroupId / properties as array | groupId; properties as object with initial values |
| View.create / Fragment.load with JS, JSON, HTML or Template type | XML (the view file is rewritten first) |
| Router constructed without async true | async true (component routers via manifest are covered by the component fix) |
| string formatter in a JS binding | function reference |

## 3. sap.ui.table row modes (UI5 >= 1.119)
| Old table property | Row mode | New property |
|---|---|---|
| visibleRowCountMode Fixed (default) / Interactive / Auto | Fixed / Interactive / Auto | (class choice) |
| visibleRowCount | Fixed, Interactive | rowCount |
| minAutoRowCount | Auto | minRowCount |
| rowHeight | all | rowContentHeight |
| fixedRowCount | Fixed, Auto | fixedTopRowCount |
| fixedBottomRowCount | Fixed, Auto | fixedBottomRowCount |
XML: declare the row-mode namespace (`sap.ui.table.rowmodes`) on the view root and add `<table:rowMode><rowmodes:Fixed rowCount="5"/></table:rowMode>`. JS: require the row-mode class and pass an instance (constructor or setRowMode). A property that does not exist on the chosen mode (e.g. minAutoRowCount on a Fixed table) hints at switching modes at runtime: do not convert that table, report it.
Never replace `sap.ui.table.Table` by `sap.m.Table` to silence this. Below 1.119: readiness only.

## 4. Custom control renderers
- Every control declares its renderer. Missing: if a `<Control>Renderer.js` sits next to the control (old implicit lookup), require it and assign it; if the control renders nothing itself, `renderer: null`; else write an inline renderer object. Views, XML composites, web-component wrappers and object page block bases need none.
- Renderer named by a string (synchronous load): require the module and assign it.
- Renderer without apiVersion: `apiVersion: 2` (1.67) and semantic calls - `write("<tag")` -> `openStart(tag, control)` (void elements `voidStart`/`voidEnd`), `write(">")` -> `openEnd()`, closing tag -> `close(tag)`, `writeEscaped` -> `text` (escapes), `writeControlData` -> control as second argument of openStart, `addClass`/`writeClasses` -> `class` (written by openEnd),
  `addStyle`/`writeStyles` -> `style`, `writeAttribute` -> `attr`, accessibility state -> `accessibilityState`, `writeIcon` -> `icon`. A raw `write(html)` that really is markup must be rebuilt from elements - never passed through as unescaped HTML.
- Using `icon()` in a renderer: require `sap/ui/core/IconPool` (side-effect import, even if the parameter is unused).
- Overriding `rerender` (stops working in newer UI5): move logic to `onBeforeRendering` / `onAfterRendering`.
- ES classes: the renderer is a static property.
- Lifecycle: `init` creates internal aggregations (classes required in the define, not looked up synchronously), `onBeforeRendering` syncs state (no DOM), `onAfterRendering` is the only DOM access, `exit` detaches listeners and destroys what init created. Do not redeclare properties the base class has (e.g. visible).
- Create a custom control only when no standard control, fragment or Fiori elements building block fits.

## 5. Control libraries (library.js)
`Lib.init` (or the older core initLibrary) gets `apiVersion: 2` as a number (not 4, not a string); capture its return as the library object, define enums on it, register each listed type with `DataType.registerEnum("<exact type name>", enum)` (require `sap/ui/base/DataType`), keep enums in library.js and return the library object. Without registration type checks are skipped.
Band: `Lib` from 1.118 - below, the older call stays and only the enum registration is applied [check on the system].

## 6. Fiori elements V2 extensions (sap.suite.ui.generic.template)
- **Case B (common):** extension controllers registered in the manifest under `sap.ui.controllerExtensions` with a plain floorplan key (no '#') and written with `sap.ui.controller(...)` or `Controller.extend(...)`: report them, do NOT restructure the controller pattern or the manifest entry. Other families may still fix globals inside their method bodies.
- **Case A (old apps):** `registerControllerExtensions` called in code: move the registration to the manifest (key = floorplan controller + '#' + stable view id, e.g.
  app id :: floorplan view :: entity set - read it from the running app), write the extension as `ControllerExtension.extend` with lifecycle and framework hooks (onInit, onBeforeRebindTable, ...) inside `override` and custom handlers outside, `this.extensionAPI` for the API, and handler references `.extension.<dotted controller name>.<method>` in manifest and annotations.
  Treat as a plan item with preview of every touched action [check on the system].
- Fiori elements V4 (sap.fe) uses its own extension model: `coreloom-ui5` fe-recipes reference.

## 7. Native HTML and SVG in XML views
Replace `html:` elements by controls: div -> VBox / HBox / FlexBox; span / p -> Text (Label for form labels); a -> Link; img -> Image; input / textarea / select / button -> Input / TextArea / Select or ComboBox / Button; ul / ol -> List; table -> sap.m.Table or sap.ui.table; h1-h6 -> Title with level; br -> separate controls; hr -> a toolbar separator or styling;
iframe -> core HTML control (only if unavoidable, sanitised). SVG -> Icon from the icon font, an Image with an SVG file, or a custom control. Keep CSS classes; remove the html namespace when unused. Check layout in preview.

## 8. Checks
- [ ] each replacement's band confirmed; p13n and VariantManagement conversions are plan items
- [ ] no table type swap; row-mode conversion only on >= 1.119 and without mode switching
- [ ] renderers: declared, imported, apiVersion 2, IconPool required where icon() is used
- [ ] FE V2 controller-name extensions untouched; Case A only with preview of every action
- [ ] native HTML gone; layout checked in preview
