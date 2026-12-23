---
name: coreloom-ui5-controls
description: Use when choosing, building or reviewing the controls of a freestyle SAPUI5 app or a Fiori elements custom section - which table, form, filter bar, value help, message or layout control; smart controls on OData V2, MDC controls on OData V4; accessibility and SAP Fiori design-guideline checks of views and fragments.
---
# UI5 controls: selection, smart / MDC controls, accessibility, Fiori design review

Source: UI5/plugins-coding-agents@2e5f5d6 plugins/ui5/skills (ui5-best-practices, -tables, -smart-controls, -mdc, -accessibility, ui5-design-advisor) (Apache-2.0); DanKromp/skillOverflow@bfea988 skills/ui5-custom-controls, ui5-data-binding, ui5-i18n (Apache-2.0, community, not SAP-verified); adapted for Coreloom.

Release scope: SAPUI5 1.71-1.120+ on S/4HANA on-premise and ECC with a UI add-on. Upstream assumes 1.136+: every control and property is checked against the system's UI5 version (`coreloom-release-gate`, band table in `coreloom-ui5-fix-review/references/release-bands.md`).
Lean order stays: Fiori elements by annotation first, then building blocks / extension points, then freestyle (`coreloom-ui5` section 1).

## 1. Rules
1. Choose the control by data shape and model, not by looks: table by rows loaded and hierarchy; smart controls (`sap.ui.comp`) only with OData V2; MDC (`sap.ui.mdc`) only with OData V4 or JSON and only where the system's UI5 offers it for applications [check on the system]; never smart controls on V4 or MDC on V2.
2. Bind, do not format by hand: OData types (`sap.ui.model.odata.type.*`) with OData V2 and V4 models, simple types (`sap.ui.model.type.*`) with JSON models; never mix. A custom type (format, parse, validate) when two-way input needs validation; a formatter only for one-way display logic no type covers. Formatters return primitives.
3. Labels: from the service metadata (data element labels, `Common.Label`) or i18n - never literals. Every user-visible text from i18n; parameters through placeholders, never string concatenation.
4. Forms: `sap.ui.layout.form.Form` (or SmartForm on V2) with ColumnLayout (recommended setting: M 2, L 3, XL 4 columns; the control defaults are 1/2/2); SimpleForm only when asked for or for very small display forms.
5. Accessibility is part of done: every input labelled, every table and filter bar labelled by its visible title, icon-only buttons with an i18n tooltip, explicit title levels, meaning never by colour alone (`references/accessibility.md`).
6. Fiori design: one emphasized button per page / dialog; messages by pattern (toast for one-time success, strip for persistent page state, message popover for many field errors, message box for blocking confirmation); empty states with IllustratedMessage where the UI5 band allows (`references/fiori-design-review.md`).
7. Personalization and variants come from the framework (smart controls, `sap.m.p13n` where available), never hand-built dialogs.
8. Custom controls only when no standard control, fragment or building block fits; renderer rules in `coreloom-ui5-fix-review/references/deprecated-apis.md` section 4.
9. Every library a control comes from is in the manifest dependencies (`coreloom-ui5` section 3).

## 2. Read first, by task
| You are about to | Read |
|---|---|
| put a table or list on a page, size it, bind it, add export, drag and drop or personalization | `references/tables.md` |
| use SmartField, SmartForm, SmartFilterBar, SmartTable, SmartChart, SmartLink, SmartMultiInput, ValueHelpDialog, FilterBar (OData V2) | `references/smart-controls-v2.md` |
| use MDC Table / FilterBar / Field / ValueHelp / Chart / Link, or Fiori elements building blocks in a custom view (OData V4) | `references/mdc-v4.md` |
| make a view or fragment accessible, or audit it | `references/accessibility.md` |
| pick a layout / input / action / message control, or review an app against the Fiori guidelines | `references/fiori-design-review.md` |
| model binding code, OData V4 groups, draft, messages, security | `coreloom-ui5/references/freestyle-ui5.md` |
| fix deprecated controls or APIs | `coreloom-ui5-fix-review` |

## 3. Review output
Findings use the `coreloom-ui5-fix-review` format with family "controls", "a11y" or "design": file, control id, what, why, change, and the impact (critical = blocks keyboard or screen-reader users or loses data; serious; moderate; minor). Only failing items are reported.

## 4. Closing checklist
- [ ] control choice matches data shape, model version and the system's UI5 band
- [ ] types match the model; no hand formatting of numbers, dates, amounts
- [ ] labels and texts from metadata / i18n; titles with levels; tables labelled
- [ ] one emphasized action; message pattern correct; empty state defined
- [ ] preview checked with keyboard only (tab order, dialogs focus, F6 groups)
