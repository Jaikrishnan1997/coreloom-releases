# Clean-core and S/4HANA readiness findings in the repair loop (reference of coreloom-atc-repair-loop)

Read when ATC reports a clean-core level finding (Usage of APIs, Allowed Enhancement Technologies, Critical Statements) or a finding of an S/4HANA readiness variant. Moved from SKILL.md (rc.11 adoption), rules unchanged.

Clean-core findings ("Usage of APIs"): info = classic API (B), warning = internal object or SAP table read (C), error = no-API object or SAP table write (D). A message code ending in _SUC names a successor: take it from the finding and confirm it in `clean_core_repository` for this release before using it.
A _SUC on a table WRITE whose successor is only a CDS view is not fixed by that view (read-only): the fix is the released business object interface (EML) or a classic BAPI behind one wrapper - else a gap for `coreloom-clean-core-verdict`, never a forced rewrite.
S/4HANA readiness variant findings (simplification items, field length extension) follow `coreloom-s4-readiness-remediation`: the SAP note decides the fix;
the documented exemption there is the note's pseudo comment (`"#EC CI_USAGE_OK[<note>]`, `"#EC CI_FLDEXT_OK[<note>]`), one per statement, only with evidence and a person's yes - the one case where a pseudo comment, not a pragma, is SAP's form. Done = 0 priority 1-2 findings of the readiness variant on the whole object set, not per program.
Clean-core level findings (Usage of APIs, Allowed Enhancement Technologies, Critical Statements) on legacy code are a migration backlog, not a repair-loop item: `coreloom-cloud-migration` orders them (D, then C, then B).
