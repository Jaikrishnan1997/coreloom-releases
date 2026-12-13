# Control selection and SAP Fiori design review (reference of coreloom-ui5-controls)

Source: UI5/plugins-coding-agents@2e5f5d6 ui5-design-advisor (SKILL, component-selection, implementation-checklist, ui-* references) (Apache-2.0), adapted for Coreloom. Upstream's AI / Joule design rules (AI notice, explanation levels) are kept as a short note in section 4 for apps that show generated content. Control availability by UI5 band: `coreloom-ui5-fix-review/references/release-bands.md`.

## 1. Wrong -> right
| Need | Wrong | Right |
|---|---|---|
| app header | `sap.m.Bar` | `sap.f.ShellBar` (standalone apps; inside the launchpad the shell provides it) |
| side navigation | List | `sap.tnt.SideNavigation` in `sap.tnt.ToolPage` |
| sections / facets of one object | TabContainer | IconTabBar, or ObjectPageLayout |
| object details with header and sections | Page | `sap.uxap.ObjectPageLayout` |
| title + collapsible header + footer | Page with own header | `sap.f.DynamicPage` |
| list and details side by side | custom columns, nested SplitApp | `sap.f.FlexibleColumnLayout` driven by the router (layout route parameter, semantic helper) |
| blocking error / confirmation | own Dialog | MessageBox |
| persistent page message | Dialog / MessageBox | MessageStrip |
| one-time success | strip or dialog | MessageToast (short, about 80 characters) |
| many field errors | stacked strips | MessagePopover bound to the message model |
| large / desktop table | responsive table | grid table (`tables.md`) |
| subtotals | responsive table | AnalyticalTable (V2) |
| on/off with immediate effect | CheckBox | Switch (CheckBox = confirmed on save) |
| one of a long list | Select | ComboBox or value help (Select for about 2-12 fixed entries) |
| date | Input | DatePicker |
| 2-3 view switch | Select / radio | SegmentedButton |
| step sequence | chain of dialogs | Wizard |
| empty / error state | plain text | IllustratedMessage (>= 1.98) |
| contextual details | modal Dialog | Popover / ResponsivePopover (non-modal) |
| menu on a button | own markup | MenuButton (split mode for a default action) |

## 2. Review checklist (report only failing items, with file, control, fix)
- Shell / navigation: one root container (App, FCL, SplitApp or ToolPage), no nested App; in-app navigation through the router, not `to()` calls; cross-app by semantic object and action, inbounds declared in the manifest; browser back and shell back work.
- Layout: object pages as ObjectPageLayout; DynamicPage footer only for finalizing actions (save, cancel, submit); fitContent only for stretching content.
- Actions: one emphasized button per page or dialog; destructive actions never emphasized; header / footer toolbars - secondary Ghost, cancel Transparent; content toolbars without Accept / Reject types; button texts are imperative verbs; page actions in toolbar or footer, not in the content; overflow instead of truncated labels; links navigate, buttons act.
  Button type Ghost needs a release that has it [check on the system].
- Forms and inputs: visible label for every field (placeholder is not a label); required marking explained once; value state for validation; error messages tied to their field.
- Tables: choice per `tables.md`; empty state defined.
- Messages: pattern per section 1; draft saving shown by the draft indicator, not a toast per save.
- Theming: no hard-coded colours - theme parameters / CSS variables of the theme; semantic colours by meaning (negative, critical, positive); density set once at the root (compact on desktop, cozy on touch; condensed only for tables inside compact).
- Loading: busy indicator from about 1 second; empty states with an action when the user can create or reset.
- Fiori elements parts: columns, visibility, criticality and actions by annotation, not controller code; custom actions through manifest extensions.
- Data formatting: dates, numbers, amounts and units through UI5 types / formatters (locale-aware), currency with code, values trimmed before saving.

## 3. Freestyle defaults that avoid most findings
Component with manifest models; XML views; Form with ColumnLayout; types instead of formatters; message model with MessagePopover; i18n for every text; ObjectPageLayout or DynamicPage per page type; FlexibleColumnLayout for list-detail.

## 4. Apps that show AI-generated content
Mark generated content as such (notice next to it), let users verify, edit or reject it, and require a human confirmation before any irreversible action proposed by an agent. Use the regular theme colours for embedded AI elements. These follow SAP's published AI design guidance; legal requirements (e.g. labelling duties) are confirmed by the customer, not assumed.
