# Tables and lists in freestyle UI5 (reference of coreloom-ui5-controls)

Source: UI5/plugins-coding-agents@2e5f5d6 ui5-best-practices-tables (+ references), ui5-design-advisor/references: component-selection.md (Apache-2.0), adapted for Coreloom. Upstream baseline is UI5 1.136; band notes added. Fiori elements apps configure tables by annotation and manifest (`coreloom-ui5` fe-recipes), not with these controls.

## 1. Choose by data shape
| Need | Control |
|---|---|
| up to about 200 items loaded in the front end, phone and desktop, pop-in, footer totals | `sap.m.Table` (responsive) |
| large data, desktop, virtual scrolling, fixed columns, cell comparison | `sap.ui.table.Table` (grid) |
| multilevel grouping with subtotals (OData V2 analytical service) | `sap.ui.table.AnalyticalTable` |
| deep or large parent-child hierarchy | `sap.ui.table.TreeTable` (V2 / JSON) |
| small simple hierarchy, responsive | `sap.m.Tree` |
| card / tile layout | `sap.f.GridList` |
| simple vertical list | `sap.m.List` |
| OData V2 with annotations, automatic columns, variants | SmartTable (`smart-controls-v2.md`) |
| OData V4 freestyle where Fiori elements is ruled out | MDC Table or grid table with V4 aggregation / hierarchy plugins - availability [check on the system] |
"About 200" counts loaded items, not database rows. Analytical table without aggregation = grid table with extra cost. Grouping is not a hierarchy. Never swap `sap.m.Table` and `sap.ui.table.Table` to fix a finding.

## 2. Rules
- Aggregation names: `items` for `sap.m.Table` / List (binding on the table attribute, template inside `<items>`), `rows` for `sap.ui.table.*`. A path on the `<items>` element does not bind.
- Every table has `ariaLabelledBy` pointing to its visible title (a Title with level in the header toolbar / extension).
- Column alignment by type: numbers, amounts, dates right (`hAlign="End"` on the Column), text and links left.
- Cell templates: Text for display (no wrapping in grid-table cells - it breaks fixed row heights), ObjectNumber for amounts / quantities with unit, ObjectStatus for status with state, Link for navigation, Icon for icons. One interactive element per grid-table cell; no deep nesting.
- Row highlight (`highlight` of ColumnListItem) bound directly to a state value, not through a formatter returning objects.
- Grid table row count: `rowMode` aggregation (UI5 >= 1.119); below, `visibleRowCountMode` / `visibleRowCount`. Threshold 100 as start, raise only after measuring.
- Count: request it only when the UI shows it (V4: `$count` binding parameter; V2: count mode).
- Selection on a grid table with a selection plugin: use the plugin's API, not the table's.
- Growing (`sap.m.Table`): growing threshold 20-50; sticky header toolbar / column headers where the release supports `sticky`.
- Empty state: `noData` with IllustratedMessage (>= 1.98) or an i18n text.
- Model before binding: set models in the component (manifest) before routing starts - "No data" at first display usually means the model came later.

## 3. Container rules
Valid: page content -> table; page content -> panel / IconTabBar filter -> table; dialog content -> table; split / flexible column layout page -> table.
Problems: grid table inside VBox / FlexBox without explicit height (collapses or is invisible), inside ScrollContainer (double scrolling breaks virtual scrolling), VBox outside the page's content aggregation (not rendered). `DynamicPage` with `fitContent` only when the table should stretch (grid table with Auto row mode).

## 4. Hierarchy (TreeTable)
- JSON: rows bound with the array name parameter for children.
- OData V2: tree annotation properties (level, node id, parent node id, drill state) and count mode inline, or navigation-based with root level. The first column cannot be moved. No phone variant. Programmatic expandToLevel / collapseAll.

## 5. Export, drag and drop, personalization
- Export: `sap/ui/export/Spreadsheet` from the `sap.ui.export` library - check the library is available and declared; build columns with types; for large server-side data use the binding's download URL rather than loading everything.
- Drag and drop: configure on the table (DragDropInfo with source and target aggregation and drop position Between, or DragInfo + DropInfo with the same group name); update the model in the drop handler.
- Personalization: `sap.m.p13n.Engine` (register the table, then show the panels) where the band allows (`coreloom-ui5-fix-review/references/release-bands.md`); below, the table's own personalization of that release. No hand-built personalization dialogs.

## 6. Errors
| Symptom | Cause |
|---|---|
| no rows | wrong binding path, model not set before binding, items/rows swapped |
| grid table invisible / zero height | container without height |
| no scroll in grid table with OData | count not requested where needed |
| selection API ignored | selection plugin attached - use plugin API |
| wrong number format | JSON model with OData type or the reverse |
| export fails silently | export library not loaded / declared |
