# Template: function group + function module (reference of coreloom-object-templates)

Kind: `function_group`, `function_module`. Release: 7.58 (S/4HANA 2023); the ADT signature header needs ADT, below it SE37 holds the same parameters.
minRelease: r740a | maxRelease: r816 | cloud: no (released modules only) - inline declarations (7.40 SP02); the ADT signature header needs ADT, below it SE37.
Checked: the module body and the call with abaplint 2.120.135 at v758 - 0 findings (pack rule set, see SKILL.md); abaplint does not parse the ADT signature header, SAP's syntax check does. NOT yet activated on a live system - live proof pending (real-SAP matrix).
Use a function module only where a module is required: RFC or BAPI-style entry, update task, a framework that calls a module by name (TMG events, exits). Logic lives in a class; the module is a thin shell.

## 1. Objects and order
Name (function group): at most 26. Derived from it: SAPL<name> at most 40, L<name>TOP at most 30. Base name therefore at most 26. (Coreloom's name table; a /NS/ prefix counts.)
Name (function module): at most 30. (Coreloom's name table; a /NS/ prefix counts.)
1. Message class, if the group's TOP names one (`MESSAGE-ID`) or the body raises with MESSAGE.
2. Dictionary types of every parameter (data elements, structures, table types) - active first.
3. Function group `ZXX_REQ` (at most 26 characters: SAP adds `SAPL` for the main program); description. Activate.
4. TOP include `LZXX_REQTOP`: the FUNCTION-POOL statement, nothing else unless the group really shares state.
5. Function module `ZXX_REQ_GET` (at most 30) in that group; processing type (normal / remote-enabled / update) is an attribute, not source.
6. The class the module calls, then activate the module and the group together.

## 2. Skeleton
<!-- file: lzxx_reqtop -->
```abap
FUNCTION-POOL zxx_req MESSAGE-ID zxx_req.
```
<!-- file: zxx_req_get (ADT source of the module; remote-enabled) -->
```abap
FUNCTION zxx_req_get
  IMPORTING
    VALUE(iv_req_id) TYPE zxx_req_id
  EXPORTING
    VALUE(es_request) TYPE zxx_s_request
  EXCEPTIONS
    not_found.

  TRY.
      es_request = zcl_xx_request_api=>create( )->read( iv_req_id ).
    CATCH zcx_xx_request INTO DATA(lx_request).
      MESSAGE lx_request TYPE 'E' RAISING not_found.
  ENDTRY.
ENDFUNCTION.
```
The caller (classic exceptions: sy-subrc is always evaluated; an RFC call adds the two RFC exceptions):
```abap
CALL FUNCTION 'ZXX_REQ_GET'
  EXPORTING
    iv_req_id  = lv_req_id
  IMPORTING
    es_request = ls_request
  EXCEPTIONS
    not_found  = 1
    OTHERS     = 2.
IF sy-subrc <> 0.
  MESSAGE ID sy-msgid TYPE 'S' NUMBER sy-msgno WITH sy-msgv1 sy-msgv2 sy-msgv3 sy-msgv4 DISPLAY LIKE 'E'.
ENDIF.
```
RFC call: add `DESTINATION lv_dest` and `system_failure = 2 MESSAGE lv_msg` / `communication_failure = 3 MESSAGE lv_msg` before OTHERS.

## 3. Pitfalls
- ADT: the signature lives only in the `FUNCTION ... .` header; no `*"` comment block, no second parameter list. A parameter list after the period is a syntax error.
- Remote-enabled: every parameter passed by VALUE, typed with a dictionary type (no generic, no REF TO, no local type); no class-based RAISING (RFC transports classic exceptions only). One module uses either EXCEPTIONS or RAISING, never both.
- MESSAGE in a module only with RAISING (it sets sy-msg and raises the classic exception); a plain MESSAGE, popup or screen in a remote call ends in a system failure. BAPI-style alternative: no EXCEPTIONS, a `bapiret2_t` RETURN table, no COMMIT (the caller commits).
- Authorization: S_RFC only lets the caller in; the module (or its class) runs its own AUTHORITY-CHECK on the data.
- Update module (processing type update): IMPORTING and TABLES only, no EXPORTING; called `IN UPDATE TASK`; never COMMIT, MESSAGE type E or a screen inside; the caller's COMMIT WORK starts it.
- Global data of the TOP include lives as long as the session and is shared by every module of the group: no hidden state between calls unless the design says so.
- No inline `DATA( )` as an actual parameter of CALL FUNCTION: declare it with the module's parameter type.
- Do not put new modules into an SAP or another team's group, or into a TMG-generated group (regeneration rewrites it).
- Clean core: a new RFC module is classic (level B-C); a released API or an OData / SOAP service is preferred for integration - say which and why.

## 4. Closing checklist
- [ ] group name at most 26, module name at most 30, both Z / Y; description set
- [ ] parameter types active before the module; RFC: all VALUE, dictionary-typed
- [ ] body only calls a class (logic tested there); no COMMIT unless the module is the outermost caller by design
- [ ] every caller evaluates sy-subrc after EXCEPTIONS; RFC callers handle system and communication failure
- [ ] no `*"` comment lines; no line over 255 characters
