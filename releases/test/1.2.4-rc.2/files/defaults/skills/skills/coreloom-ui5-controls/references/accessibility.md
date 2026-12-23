# Accessibility of views, fragments and controllers (reference of coreloom-ui5-controls)

Source: UI5/plugins-coding-agents@2e5f5d6 ui5-best-practices-accessibility (+ references: landmark, labeling, heading, keyboard, shortcut, invisible-message, reading-order, target-size) (Apache-2.0), adapted for Coreloom. UI5 controls bring keyboard and screen-reader support; the app must still supply names, structure and announcements. Bands: check each API's "since" on the system.

## 1. Review method
Scope: the views, fragments and controllers of the change (an audit: all app sources except tests and libraries; more than about 15 files - agree the scope first). Check the eight topics below; report per gap: issue (control + missing property), impact (critical / serious / moderate / minor), why (one sentence on the user), fix (only the changed part).
Critical and serious first; summary count at the end. Nothing found: say so.

## 2. Topics
| # | Topic | Detect | Fix |
|---|---|---|---|
| 1 | Landmarks | main containers (DynamicPage, Page, ObjectPage, Panel, FlexibleColumnLayout) without landmark info / accessible role where the area deserves a unique name; a role without its label | landmark info with role AND i18n label per area (DynamicPage landmark info: root, content, header, footer roles and labels); only for areas with a meaningful unique name; not on nested pages |
| 2 | Labeling | input without Label `labelFor` (not needed inside SimpleForm / Form elements, which connect by structure); table without `ariaLabelledBy`; icon-only button without tooltip | add the association / property with i18n text |
| 2 | Labeling (images, dialogs) | standalone Icon without alt and not decorative; meaningful Image without `decorative="false"` + alt (alt alone is ignored, decorative defaults to true); dialog without title and without `ariaLabelledBy` | add the association / property with i18n text |
| 3 | Headings | Title without explicit `level`; skipped levels | one H1 per page, sections H2, subsections H3; dialog with custom header: Title level H1; Panel with controlled level: header toolbar with a Title |
| 4 | Focus and keyboard | dialog / popover opening on the wrong first field; larger logical regions not reachable by F6; tabindex > 0 in custom rendering | `initialFocus`; F6 group through the fast-nav custom data (written to DOM) on the region; tabindex only 0 or -1 |
| 5 | Shortcuts | frequent actions (save, delete) without shortcut | commands in the manifest (`sap.ui5/commands` with shortcut), CommandExecution in the view's dependents, buttons pressing `cmd:<Name>`; tooltip names the shortcut; band: CommandExecution from 1.70 [check on the system] |
| 6 | Announcements | dynamic results only visible (save done, n rows found, error count) | `InvisibleMessage.getInstance().announce(text, mode)` with i18n text (band [check on the system], introduced around 1.78); never content only for screen readers |
| 7 | Reading order | visual order by CSS (order, row-reverse) differs from XML order; `ariaDescribedBy` / `ariaLabelledBy` to elements rendered later | XML in reading order; an InvisibleText placed before the control for forward references |
| 8 | Target size | Link, ObjectIdentifier, ObjectStatus, ObjectNumber, ObjectMarker, ObjectAttribute as click targets in dense layouts | spacing classes (tiny margin begin/end) in toolbars; the reactive-area overlay mode where the release has it [check on the system]; inline links in running text need nothing |

## 3. General rules
- All texts and labels from i18n; never meaning by colour alone (status also as text or icon).
- Form validation through the control's value state and value state text, not CSS colours.
- Focus returns to the trigger when a dialog closes; keyboard-only run of the main flow in preview before the deploy card.
- Busy indicator for waits of a second or more; announce the end of long operations.
