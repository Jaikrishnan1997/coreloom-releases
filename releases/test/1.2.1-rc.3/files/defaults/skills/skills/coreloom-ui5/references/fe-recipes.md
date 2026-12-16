# Fiori elements: annotation recipes, V2 against V4, page settings, errors (reference of coreloom-ui5)

Status: recipes follow SAP's Fiori elements feature showcase for ABAP platform 2023 and the owner's apps on S/4HANA 2023 with UI5 1.120 (proven there as patterns). Other UI5 versions and Fiori elements V2 on ECC: unverified - check the annotation in a metadata extension (it is syntax-checked) and the app in preview.
The skeleton and the basic patterns are in `annotations-manifest.md`; a complete extension to copy in `template-metadata-extension.md`.

## 1. Where each annotation array shows up
| Annotation | List report | Object page |
|---|---|---|
| line item | table columns; a FOR_ACTION record is a toolbar button | columns of a child table (through a line-item reference facet) |
| identification | - | the identification form; a FOR_ACTION record is a header button, with "determining" a footer button |
| field group (qualifier) | several fields in one cell | a form group in the body or the header |
| selection field | filter bar | - |
| facet (once, on the first element) | filter groups (purpose filter) | all sections; no facet = empty page |
Scope: header info, chart, presentation / selection variants, create / update / delete hidden are ENTITY annotations and stand before "annotate entity"; everything else is on an element. Always set a position (steps of 10).

## 2. Data field types
| Type | Needs | Shows |
|---|---|---|
| FOR_ACTION | data action = the action's exact name, label | button; greys out when instance feature control disables the action |
| WITH_ACTION | data action + the element value | the value as a link that runs the action - it stays clickable when the action is disabled: use FOR_ACTION for actions that can be disabled |
| WITH_URL | url = the element holding the URL (hidden) | the value as a hyperlink |
| WITH_INTENT_BASED_NAVIGATION / FOR_INTENT_BASED_NAVIGATION | semantic object (also from the consumption annotation on the element) and action | link / button to another launchpad app - does nothing in the preview without a launchpad target |
| AS_DATAPOINT | a data point on the same element with qualifier = element name | rating stars, progress bar, key value |
| AS_CHART | value qualifier = a chart's qualifier | micro chart in a cell |
| AS_FIELDGROUP | value qualifier = field-group qualifier | several fields stacked in a cell |
| AS_CONNECTED_FIELDS | connected-fields template | composite text ("{a} / {b}") |
| AS_CONTACT / AS_ADDRESS | value or target = an association to an entity with contact / address semantics | contact card |
Useful properties: importance (which columns survive on a phone), criticality + its representation, "inline" (button in the row), "invocation grouping" change set (one request for all selected rows), "requires context", "hidden" (constant or bound to a Boolean element), "exclude" (drop an inherited record), column width.
A copy button: the copy-action flag on a FOR_ACTION record of a factory action (7.58). An action of the PARENT in a child table's toolbar: data action written as entity name dot action.

## 3. Object page
- Header: header info (type name, plural = list title, title, description, image); header facets with purpose header - data point reference (key value, rating, progress), field group reference, chart reference (micro chart), address / contact reference; several stacked in a collection facet.
- Body: collection facets hold reference facets through the parent id; "is part of preview" false puts a group under "Show more"; a facet, field-group record or line-item record can be hidden by a Boolean element - the active-entity flag shows something only while editing.
- Child table: line-item reference facet with the target association; sorted or top-n through a presentation-variant reference; the child has its own line item, header info and facets (its own object page); grandchild tables go on the child's page.
- Long text: multi-line text. E-mail and phone links: semantics annotations in the view. Stream field (upload / download): large-object semantics in the view, mime type and file name hidden.
- Quick view on a foreign key: the target entity has header info and a quick-view facet with a field group; the source field has the foreign-key association annotation; a target with a non-UUID key needs the null-value-indicator element (7.58).
- Semantic key (bold id and draft indicator in the list): the semantic-key annotation in the base AND the projection view.

## 4. Status, data points, micro charts
- Criticality values: 0 neutral, 1 negative (red), 2 critical (orange), 3 positive (green); computed in the view, hidden with UI hidden. A header action button renders only 0, 1 and 3.
- Row colour in a list: an entity-level line-item record that carries only the criticality.
- Data point: qualifier = element name; visualization rating (target value = stars) or progress (target value = 100 %); without visualization it is a key value.
- Micro chart (bullet, radial, harvey, area, line, column, stacked bar, comparison): a chart annotation whose measure attribute is flagged "as data point" plus a data point on the measure with qualifier = measure name. Works on a V4 draft service in a header facet or a table cell with no aggregation annotation.
  Charts with a dimension read a to-many child entity (facet with the target association; chart and data points in the child's extension).
- A chart SECTION, an analytical list page and a chart inside a presentation variant are aggregated charts: on 2023 they need default-aggregation measures on a non-transactional view and an OData V2 UI service.

## 5. Filter bar and list
- Selection fields in position order; default filter value by the consumption filter annotation (simple values; ignored after a variant switch - use a selection variant for more); hide a field from "Adapt filters" with filter hidden; search field from the search annotations in the view.
- Default sort and top-n: presentation variant. Tabs in the list: selection-presentation variants plus the "views" paths in the manifest.
- Action parameters: an abstract entity; value help on its element; default with the UI default-value annotation (a constant, or on 7.58 the bound instance's element); a mandatory parameter needs an abstract behaviour definition with mandatory-on-execute and "deep parameter"; hide a parameter with UI hidden.

## 6. What the behaviour definition gives the UI
| Declared | UI effect |
|---|---|
| readonly + managed numbering | never editable |
| mandatory on create + readonly on update | editable only while creating |
| mandatory | asterisk; activation fails when empty ONLY if a validation exists |
| features instance on a field / operation / action | per-row readonly, hidden button, disabled button |
| side effect field -> field / entity / parent field | values refresh while typing |
| side effect action -> fields, permissions | result and button state refresh (from UI5 1.127 ONLY what is declared is re-read: declare it now) |
| determine action executed on a field, affects messages | validation message right after the field change |
Hiding the standard buttons dynamically is separate from disabling: update-hidden / delete-hidden bound to Boolean elements (V4 only).

## 7. OData V2 against V4 for the UI
| Topic | V2 UI binding | V4 UI binding |
|---|---|---|
| draft object | not in full scope | yes - required |
| micro charts | yes | yes |
| aggregated charts, analytical list page | yes (read-only service) | not on 2023 |
| create / update / delete hidden | no | yes |
| decimal floating point elements | fine | unbounded or computed ones can stop the app: cast to packed, amount or quantity |
| deep action parameters | binding error | bound, but not rendered - EML or Web API |
So: transactional app = V4 (micro charts included); analytical app with aggregated charts = a separate read-only V2 service.

## 8. Page settings in the manifest (Fiori elements V4, 1.120)
Under the page target's settings; for a table under the control configuration of its line-item path.
| Need | Setting |
|---|---|
| many rows or columns | table type grid table (responsive is the default) |
| select several rows for actions | selection mode multi |
| create rows inside the object page table | creation mode inline / inline creation rows |
| change one field on many rows | enable mass edit |
| list tabs | views with annotation paths |
| no automatic first load | initial load disabled |
| variants | variant management page / control / none |
A setting is changed in the manifest of the downloaded app, never from memory of a template; a newer UI5 patch may have more - read the system's UI5 version first.

## 8a. Extending a Fiori elements app (adopted)
Source: DanKromp/skillOverflow@bfea988 (community, not SAP-verified); UI5/plugins-coding-agents@2e5f5d6 (Apache-2.0).
Order: annotation -> manifest setting -> building block / extension point -> controller extension -> custom page. Each step only when the previous cannot do it.
| Need | V4 (sap.fe) | V2 (sap.suite.ui.generic.template) |
|---|---|---|
| extra section on the object page | custom section in the page target's content body sections: fragment, title (i18n), position (placement before / after an anchor facet id) | section extension point in the manifest extensions |
| extra column | custom column under the control configuration of the line-item path: header (i18n), fragment, position relative to an anchor data field | column extension fragments in the manifest extensions |
| extra button | custom action (handler module + method, enabled / visible) under the control configuration or header actions | action in the manifest extensions with a press handler of the extension controller |
| own table / chart / filter bar inside a custom section | building block (`sap.fe.macros`) with `metaPath` to the annotation and a stable id | smart controls in the fragment |
| change save / edit / navigation behaviour | controller extension (`ControllerExtension.extend`) registered for the floorplan controller; framework hooks inside `override` (e.g. the edit-flow hooks), custom handlers outside; `this.base` for the API and `byId` | extension controller registered by controller name (see below) |
| worklist | list report with the filter bar hidden (page setting) | worklist template / setting |
| list and object side by side | flexible column layout in the routing config (default two / three column layout types) | flexible column layout setting |
- Hook names, building-block attributes and setting names differ between UI5 releases: read the system's version and the Fiori elements documentation of it before writing them [check on the system]. The flexible programming model exists only for V4.
- V2 extension controllers registered in the manifest by controller name are left in their pattern (only globals inside methods are fixed); the move from `registerControllerExtensions` in code to manifest registration is a plan item (`coreloom-ui5-fix-review` deprecated-APIs reference, section 6).
- Every collection facet has a unique id; a child table facet needs the child's own line item; technical helper fields such as criticality are hidden in the UI (UI hidden, not consumption hidden).
- Draft routes carry the active-entity flag in the key; deep links work only when all parent routes exist.
- Overview page: card types and V4 support vary by release [check on the system].

## 9. Errors
| Symptom | Cause |
|---|---|
| list has no columns / object page empty | no line item / no facet |
| action button missing | data action differs from the action name (case); not used in the projection behaviour; record sits on an element removed by consumption hidden |
| status colour missing | criticality element removed by consumption hidden - use UI hidden |
| only the id, no text | text-element annotation missing in the view |
| header data point missing | facet's target qualifier differs from the data point's qualifier; purpose not header |
| child table empty | line-item reference without target association, or child without line item |
| micro chart missing | chart without qualifier; data point qualifier differs from the measure name; "as data point" missing; dimension chart not on a to-many child |
| extension fields land at the end | positions missing |
| value help missing / dialog instead of dropdown | help view not exposed / result-set size missing on the help view |
| value help opens empty | the help view's source has no rows in this client: count it before choosing it (below) |
| create or delete button still visible | hidden annotations on V2, or no feature control in the behaviour |
| app stops after a model change | decimal floating point element exposed in V4 |
| masked field readable in the network trace | masking only hides the display - never expose secrets |

## 10. Closing checklist
- [ ] every visible field has its record with a position; technical fields UI-hidden
- [ ] each action: behaviour, use action, FOR_ACTION with the exact name, side effect
- [ ] qualifiers match between facet, data point, chart and field group
- [ ] view-only annotations are in the view; UI annotations only in the extension
- [ ] aggregated chart asked for on a V4 service: said so, V2 read-only service proposed
- [ ] checked in preview: list, object, edit, two saves on two rows, each action

## Value help source: data check (live 5 Dec A7)
- A generated value help read a released view with 0 rows in the test client: the dropdown was empty.
- Before the assessment names a help's source view, count its rows in the test client with the read-only data preview: test_sql_select `SELECT COUNT(*) FROM <view>`. Put the count in the assessment's evidence.
- 0 rows: use the source that holds the values the field takes (check table or text table of its domain, domain fixed values, the customizing table), or say in the assessment that the help stays empty until that data exists.
- A released view is no proof that this client has data.
