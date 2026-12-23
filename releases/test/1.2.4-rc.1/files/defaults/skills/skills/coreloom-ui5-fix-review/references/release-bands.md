# UI5 release bands: which replacement exists from which version (reference of coreloom-ui5-fix-review)

Source: UI5/plugins-coding-agents@2e5f5d6 (Apache-2.0) "since" notes, checked against SAP's UI5 API reference as remembered; adapted for Coreloom. Every row marked [check on the system] must be confirmed in the API reference of the system's own UI5 version (the "since" line of the API) before a fix relies on it.

## 1. Which UI5 a system runs
Read it, do not assume it: the SAP_UI component version of the system, the version shown by the UI5 bootstrap of the system (version info of the core library), and the app's minUI5Version. Typical pairs (front-end server / embedded) - [check on the system], patch levels and separate front-end servers differ:
| Product | SAPUI5 line |
|---|---|
| S/4HANA 1909 | 1.71 |
| S/4HANA 2020 | 1.84 |
| S/4HANA 2021 | 1.96 |
| S/4HANA 2022 | 1.108 |
| S/4HANA 2023 | 1.120 |
| S/4HANA 2025 | 1.136 [check on the system] |
| ECC / NetWeaver 7.5x with UI add-on | by SAP_UI release (7.50 to 7.54 cover roughly 1.38 to 1.71) [check on the system] |
| S/4HANA Cloud Public Edition | current SAP-managed release; custom apps follow SAP's deployment rules |

## 2. Replacement availability
| Replacement | Available from | Before that, keep |
|---|---|---|
| `sap/base/Log`, `sap/base/util/*` (uid, merge, deepEqual, ObjectPath), `sap/base/security/encodeXML`, `encodeURL` | 1.58 | - (all on-premise releases have it) |
| `Component.create`, `XMLView.create` / `View.create` | 1.56 | - |
| `Fragment.load` | 1.58 | - |
| controller `loadFragment` | 1.93 | `Fragment.load` with the view id as id prefix |
| `core:require` in XML views and fragments | 1.69 | handlers on the controller (dot prefix), formatters as controller members |
| `.bind($control)` on a required formatter | [check on the system] | formatter as controller member |
| `sap/ui/core/ComponentSupport` and module-based on-init in the bootstrap | 1.58 [check on the system] | external init module started by `attachInit` |
| renderer `apiVersion: 2` (semantic rendering) | 1.67 | apiVersion 1 renderer (works; readiness finding only) |
| renderer `apiVersion: 4` | [check on the system] | apiVersion 2 |
| `IAsyncContentCreation` marker interface on the Component | 1.89 | `async: true` on rootView and routing config in the manifest |
| `Element.closestTo` (instead of jQuery `control()`) | 1.106 | jQuery `control()` |
| `sap/ui/core/Messaging` (instead of the core message manager) | 1.118 | `sap.ui.getCore().getMessageManager()` |
| `Core.ready()` (instead of `attachInit`) | 1.118 | `attachInit` |
| `sap/ui/core/Lib` (`Lib.getResourceBundleFor`, `Lib.load`, `Lib.init`) | 1.118 [check on the system] | core library calls |
| `Element.getElementById`, `EventBus.getInstance`, `StaticArea` | 1.119 [check on the system] | core facade calls; in controllers always `this.byId` (all versions) |
| `sap/base/i18n/Localization`, `sap/base/i18n/Formatting`, `sap/ui/core/Theming` | 1.118-1.120 [check on the system] | configuration getters |
| `sap/ui/core/ControlBehavior`, `sap/ui/security/Security` | 1.120 [check on the system] | configuration getters |
| `sap.ui.table` row modes (`rowMode` aggregation with Fixed / Auto / Interactive) | 1.119 | `visibleRowCountMode`, `visibleRowCount` |
| `sap.m.Avatar` (instead of `sap.f.Avatar`) | 1.73 | `sap.f.Avatar` |
| `sap.m.IllustratedMessage` (instead of `MessagePage`) | 1.98 | `sap.m.MessagePage` |
| `sap.m.p13n` (Engine, Popup, panels) | 1.96-1.104 [check on the system] | `P13nDialog` / table personalization controller |
| `sap.m.VariantManagement` | [check on the system] | `sap.ui.comp.variants.VariantManagement` |
| `sap/ui/export/Spreadsheet` | 1.50 | - |
| Parameters.get with object and callback | [check on the system] | string form |
| `sap/ui/core/date/UI5Date` | 1.111 | `Date` with care for time zones |
| TypeScript control event types (`Button$PressEvent`) | 1.115 | generic `sap/ui/base/Event` |
| theme SAP Horizon | 1.102 | SAP Quartz / Fiori 3 theme (1.65+) |
| shell Navigation service (instead of CrossApplicationNavigation) | 1.120 [check on the system] | CrossApplicationNavigation, obtained with `getServiceAsync` |
| manifest `_version` 2.0.0, implicit async, routing `path`/`name`/`id`/`level` | 1.136 | manifest 1.x with explicit async flags |
| UI5 2.0 (removal of all deprecated APIs) | not on any on-premise release covered here | - |

## 3. How to use the table
- Finding with replacement "available now": fix in the current plan.
- Finding without replacement on this system: list as readiness, band = the "available from" version.
- The linter often suggests the newest API. Its suggestion is accepted only after the band check.
- A system upgrade project re-runs the review with the new version; deferred items become fixes then.
