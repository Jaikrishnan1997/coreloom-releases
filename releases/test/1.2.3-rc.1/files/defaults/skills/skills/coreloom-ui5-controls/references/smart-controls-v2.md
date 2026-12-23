# Smart controls on OData V2 (reference of coreloom-ui5-controls)

Source: UI5/plugins-coding-agents@2e5f5d6 ui5-best-practices-smart-controls (+ references) (Apache-2.0), adapted for Coreloom. `sap.ui.comp` is SAPUI5-only and OData V2-only. Relevant for Gateway (SEGW) services and CDS views exposed as OData V2 on every on-premise release and ECC.
Annotations come from the backend (CDS annotations, `sap:` attributes, annotation model provider) or a local annotation file in the app; backend first (`coreloom-ui5` section 2).

## 1. Which control
| Control | Use for | Not for |
|---|---|---|
| SmartField | one property, display / edit, control chosen by Edm type and annotations | V4, JSON, composite custom rendering |
| SmartForm | entity editing with several SmartFields, labels from metadata | V4, custom layouts |
| SmartFilterBar | annotation-driven filters feeding a SmartTable / SmartChart | V4 (MDC FilterBar), pure custom filters |
| SmartTable | annotation-driven columns, variants, export | V4, precise column control |
| SmartChart | annotation-driven charts with drill-down | non-analytical data |
| SmartLink | semantic-object navigation with a popover | apps without launchpad targets |
| SmartMultiInput | several values / ranges with value help | single values |
| FilterBar (`sap.ui.comp.filterbar`) | manual filter fields, inside ValueHelpDialog | annotated V2 entity (use SmartFilterBar) |
| ValueHelpDialog | items + conditions tabs, tokens | simple dropdowns |

## 2. Rules
- `entitySet` on the smart control, or a binding context that resolves the entity type.
- Hierarchy: SmartForm > Group > GroupElement > SmartField; never SmartFields directly in the form. Always give a layout (ColumnLayout by default). Call `check()` before saving; it returns the fields in error.
- Before touching inner controls (`getInnerControl`, the chart) wait for the `initialise` event (or the asynchronous getter); never change inner controls directly - use the smart control's API.
- No formatter and no composite (`parts`) binding on SmartField's value: it builds its own (unit, currency, text). Influence it through annotations.
- SmartFilterBar field overrides through ControlConfiguration in XML (control type, filter type, index, visibility); at runtime only visible, label and visibleInAdvancedArea change. Defaults: static in XML or `setFilterData` in the initialise handler.
- `ariaLabelledBy` on SmartFilterBar and SmartChart to a visible title.
- Use OData types in any manual binding next to smart controls.
- `liveMode` only when each search is cheap; value lists load on demand - keep it that way.
- SmartChart needs an explicit height; hide irrelevant chart types with the ignore list.

## 3. Annotations that drive them
| Annotation | Effect |
|---|---|
| `sap:label` / `Common.Label` (from data element text in CDS) | labels |
| `Common.ValueList` (value help view / search help) | value help dialog and type-ahead |
| fixed-values value list | ComboBox instead of Input |
| `Common.FieldControl` (7 mandatory, 3 optional, 1 read-only, 0 hidden) | field state, also dynamic by path |
| `Common.Text` + `UI.TextArrangement` | description beside or instead of the key |
| `Common.SemanticObject` (+ mapping) | SmartLink rendering |
| display format Date on Edm.DateTime | DatePicker instead of DateTimePicker |
| display format UpperCase | upper-case input |
| `UI.MultiLineText` | TextArea in edit |
| `UI.LineItem` (+ Importance) | SmartTable columns and their phone priority |
| `UI.Chart` + dimension / measure roles, analytics dimension / measure | SmartChart |
| `Measures.ISOCurrency` / `Measures.Unit` | amount and quantity formatting |
| `UI.Hidden` | field hidden but in the service |
Edit mode by type: Boolean -> CheckBox; String with fixed values -> ComboBox; String multi-line -> TextArea; String -> Input; DateTime with Date format -> DatePicker; DateTimeOffset -> DateTimePicker; Time -> TimePicker; numbers -> Input. Display mode: Text, or Link / SmartLink by URL semantics or semantic object.

## 4. Errors
| Symptom | Cause |
|---|---|
| SmartField read-only text in edit | no binding context or wrong entity set; field control / updatable false |
| Input instead of DatePicker | display format Date missing on Edm.DateTime |
| labels missing | no label annotation (data element without text) |
| no type-ahead | value list annotation target wrong (namespace.entity type/property) |
| filter defaults ignored | set after initialise through configuration instead of `setFilterData` |
| chart invisible | no height; wrong or missing chart annotation |
| SmartLink plain text | no semantic object, or no launchpad target for the user (role) |
| SmartLink "no content" | target mapping missing or not in the user's catalog |
| tokens not kept (SmartMultiInput) | value list missing or wrong navigation binding |
