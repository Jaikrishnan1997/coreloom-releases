# Dynamic programming on S/4HANA 2023: lessons (reference of coreloom-abap-onprem)

Read before writing RTTI, a dynamic IMPORT / EXPORT or a dynamic CALL FUNCTION. Activation does not catch these; they dump at runtime.

## Rules
- RTTI: `CREATE DATA ... TYPE HANDLE` and `CL_ABAP_TABLEDESCR=>CREATE( )` need `REF TO CL_ABAP_DATADESCR`; `DESCRIBE_BY_NAME( )` returns `CL_ABAP_TYPEDESCR` - check `kind` (elem / struct / table), then `LO_DATA ?= LO_TYPE`. Activation catches it, abaplint does not.
- Dynamic `IMPORT (ptab)` / `EXPORT (ptab)`: both ptab columns character-like (object name, NAME of the target data object, e.g. `'<LV_TARGET>'` after `ASSIGN lr->* TO <lv_target>`); a `REF TO data` column activates and dumps TCHK_TYPELINE_LOAD. One object per IMPORT in TRY ... CATCH `CX_SY_IMPORT_MISMATCH_ERROR`.
- Dynamic `CALL FUNCTION ... PARAMETER-TABLE ... EXCEPTION-TABLE` from RFC: bind `ERROR_MESSAGE` too, or a MESSAGE E of the called module ends the RFC session.
