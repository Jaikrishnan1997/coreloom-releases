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
