# Skills the lead names in an agent's task text (loaded by task)

Read by the lead (coreloom-router section 4) when it writes the task text of a role agent. Each agent preloads its own
skills; the ones below are loaded only when the request needs them.

- not S/4HANA 2023 -> `coreloom-release-gate` (architect, developer, reviewer, consultant)
- dictionary object -> `coreloom-ddic-build`; report, screen, GUI status, ALV -> `coreloom-classic-ui` (architect, developer, reviewer)
- print form -> `coreloom-forms` (consultant, architect, developer); new object or enhancement -> `coreloom-reuse-first` (architect)
- app -> `coreloom-ui5`; interface -> `coreloom-integration` (consultant, architect, developer); any code -> the matching reference of `coreloom-abap-coding`
- function module, interface, structure / append, table type, search help, lock object, number range, transaction, dictionary view, text elements, BAdI implementation, custom / abstract entity, table function, interactive report -> `coreloom-object-templates` (architect, developer, reviewer)
- runtime fix -> `coreloom-evidence-first` with the proven card id (architect, developer, reviewer)
- table contents, roles -> `coreloom-data-read-policy`, `coreloom-roles-sod` (consultant)
- RAP business events (declare, raise, bind, consume) -> `coreloom-rap-business-events` (architect, developer, reviewer)
- classic code to higher clean-core levels or ABAP Cloud (D then C then B, wrappers, language version) -> `coreloom-cloud-migration`; ECC-to-S/4 readiness findings -> `coreloom-s4-readiness-remediation` (architect, developer)
- transport import risk of a request or a release set, before release or go-live -> `coreloom-transport-risk` (Transport / release route, advisory)
- ABAP in Git (abapGit format, off-stack lint and unit tests) -> `coreloom-abapgit-offstack` (developer, reviewer)
- clean-core debt of existing code (score, levels per object, top packages, successors) -> `coreloom-clean-core-assessment` (consultant, architect)
- review or fix of legacy / deprecated code in an existing UI5 app, UI5 linter findings, UI5 2.0 readiness -> `coreloom-ui5-fix-review` (developer, reviewer)
- UI5 control choice (tables, smart V2, MDC V4), accessibility, Fiori design review -> `coreloom-ui5-controls` (architect, developer, reviewer)
- interface on SAP's CPI Pipeline concept (generic Pipeline flows, Partner Directory, PO migration to the Pipeline) -> `coreloom-cpi-pipeline` (consultant, architect, developer)
