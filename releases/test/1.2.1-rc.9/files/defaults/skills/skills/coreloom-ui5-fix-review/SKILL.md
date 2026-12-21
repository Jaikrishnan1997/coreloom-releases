---
name: coreloom-ui5-fix-review
description: Use when reviewing, auditing or fixing legacy or deprecated code in an existing SAPUI5 app (freestyle or Fiori elements extensions) - UI5 linter findings, globals, synchronous loading, deprecated controls and APIs, bootstrap, Component and manifest flags, CSP, renderers, tests - or judging an app's readiness for UI5 2.0 without breaking it on the system's own UI5 version.
---
# UI5 legacy-code review and fix (UI5 2.0 readiness)

Source: UI5/plugins-coding-agents@2e5f5d6 plugins/ui5-modernization/skills/fix-* (16), modernize-ui5-app, modernize-test-starter, plugins/ui5-typescript-conversion (Apache-2.0), adapted for Coreloom. Community content, not SAP-verified where marked.

Release scope: every system with a UI5 runtime. The system's UI5 version decides every fix (`coreloom-release-gate`): read it from the system and the app's manifest first, never from memory. Upstream targets UI5 1.136+ and UI5 2.0; Coreloom's systems run 1.71 to 1.120+ (S/4HANA 1909-2023 on-premise, ECC with a UI add-on). A replacement whose "since" is newer than the system's UI5 is NOT applied.

## 1. Rules that always hold
1. **Version gate per fix:** apply a replacement only when its "since" <= the system's UI5 version (`references/release-bands.md`). Otherwise keep the old call, mark it "deferred until UI5 >= x.y" in the review, and move on. A deferred item is a note, never a FIX blocker.
2. **minUI5Version = the system's version.** Never raise it to silence the linter; never set manifest `_version` 2.0.0 on a system below UI5 1.136.
3. **Behaviour first:** a fix that changes return type or timing (synchronous factory to promise, `sap.ui.view`, `sap.ui.xmlfragment`, `sap.ui.component`, instance lookup `sap.ui.controller("name")`) is a design change, not a lint fix - report it, plan it separately.
4. **One family at a time, in this order** (the later families depend on the earlier): 1 tests infrastructure, 2 manifest + Component, 3 module system and globals (JS, XML, pseudo modules, blind spots, then cycles), 4 deprecated APIs and controls, 5 CSP. Lint after each family; a family that adds new findings of an earlier family is not done.
5. **Never delete behaviour to make a finding go away:** inline scripts are externalised, not removed; a dead import is removed only when no code reads it.
6. **Fiori elements V2 extension controllers registered by controller name in the manifest are reported, not restructured** (see `references/deprecated-apis.md` section 6).
7. All edits are workspace edits inside a change plan; the deploy goes through the deploy card (`coreloom-ui5` sections 4-5). No linter autofix run without the plan; no package installs, no scripts from upstream.
8. Lint findings for the system's version are fixed, not suppressed; findings that exist only because the linter targets a newer UI5 are "readiness" items with their band.

## 2. Linter rule -> family -> reference
| Linter rule / symptom | Family | Read |
|---|---|---|
| bootstrap parameter, deprecated theme, deprecated library in HTML | 2 | `references/bootstrap-component-manifest.md` |
| async-component-flags, no-outdated-manifest-version, no-legacy-ui5-version-in-manifest, no-removed-manifest-property, deprecated view type | 2 | `references/bootstrap-component-manifest.md` |
| csp-unsafe-inline-script, inline handlers | 5 | `references/bootstrap-component-manifest.md` |
| no-globals (JS), jQuery.sap.*, sap.ui.getCore(), sap.ui.controller definition, jQuery.sap.declare | 3 | `references/modules-globals.md` |
| no-globals / no-ambiguous-event-handler in XML, template:require | 3 | `references/modules-globals.md` |
| no-pseudo-modules, no-implicit-globals, odata.* in expressions | 3 | `references/modules-globals.md` |
| runtime "undefined module" / "X is not defined" with lint clean; import cycles | 3 | `references/modules-globals.md` |
| deprecated class / property / interface, MessagePage, VariantManagement, p13n | 4 | `references/deprecated-apis.md` |
| partially deprecated calls (Parameters.get, loadData sync, createEntry, View.create type, Router async, string formatter in JS) | 4 | `references/deprecated-apis.md` |
| visibleRowCount / visibleRowCountMode on sap.ui.table | 4 | `references/deprecated-apis.md` |
| renderer declaration, apiVersion, IconPool, rerender override, Lib.init | 4 | `references/deprecated-apis.md` |
| native HTML / SVG in XML views | 4 | `references/deprecated-apis.md` |
| registerControllerExtensions, FE V2 extension controllers | 4 | `references/deprecated-apis.md` |
| prefer-test-starter, QUnit 1 globals, OPA start in window | 1 | `references/tests-modernization.md` |
| converting an app to TypeScript (future; only on owner request) | - | `references/typescript-conversion.md` |
| which API exists from which UI5 version | all | `references/release-bands.md` |

## 3. Review output
Per finding: `FIX <file> <line> | family | severity | what | why | change | band` where band is "now" (replacement exists on this system) or "deferred >= 1.xyz".
Severity: **blocker** = breaks at runtime on the system's version today (cycle returning undefined, missing renderer import, sync XHR under CSP); **major** = synchronous loading, global access, deprecated API with a replacement available now; **minor** = readiness only.
Code audits of existing apps (`coreloom-code-audit`) use the families as rule groups; plan reviews (`coreloom-reviewer`) check the diff against section 1.

## 4. Closing checklist
- [ ] system UI5 version read and quoted; every fix checked against its "since"
- [ ] minUI5Version and manifest `_version` unchanged unless the system allows
- [ ] families done in order; lint re-run after each; no new findings of an earlier family
- [ ] no deleted behaviour; inline code externalised; FE V2 controller-name extensions untouched
- [ ] preview: app starts, no console errors, main flow works (`coreloom-ui5` section 4)
- [ ] deferred items listed with their band for the upgrade project
