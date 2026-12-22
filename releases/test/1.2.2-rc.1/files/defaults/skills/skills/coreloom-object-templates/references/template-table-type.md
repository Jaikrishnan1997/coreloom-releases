# Template: table type (reference of coreloom-object-templates)

Kind: `table_type`. Release: all; a form object (no DDL source) - the plan's definition step where `chg_capabilities` lists the kind, else an SE11 build sheet (`coreloom-ddic-build` section 4).
minRelease: r700 | maxRelease: r816 | cloud: yes - form object.
Checked: the ABAP usage block with abaplint 2.120.135 at v758 - 0 findings (pack rule set, see SKILL.md); the definition has no offline check. NOT yet activated on a live system - live proof pending (real-SAP matrix).
A dictionary table type is needed for RFC / BAPI-style parameters, TABLES-free module signatures, structures with table components and types shared across programs; inside one class use a local TYPES.

## 1. Objects and order
Name: at most 30. (Coreloom's name table; a /NS/ prefix counts.)
1. The row type (structure, data element or table) - active first.
2. The table type `ZXX_T_REQUEST` (at most 30 characters). Activate.
3. Its users (function modules, classes, structures) after it.

## 2. Definition
| Field | Value | Rule |
|---|---|---|
| Name / description | `ZXX_T_REQUEST` / 'Requests' | Z / Y, at most 30 |
| Row type | structure `ZXX_S_REQUEST` | dictionary type, active |
| Access | standard / sorted / hashed | sorted or hashed when callers read by key |
| Primary key | explicit key fields (for example REQ_ID), or empty key (standard tables only) | never "standard key" (all character fields - slow and surprising) |
| Key category | unique (sorted / hashed) or non-unique | hashed is always unique |
| Initial row count | 0 | let the runtime size it |

Usage in ABAP:
```abap
DATA lt_requests TYPE zxx_t_request.
DATA ls_request  TYPE zxx_s_request.

ls_request-req_id = lv_req_id.
INSERT ls_request INTO TABLE lt_requests.
```

## 3. Pitfalls
- "Standard key" (the default) makes every character-like field a key: slow sorts, wrong duplicates. State the key.
- A sorted / hashed table is read by its key; a WHERE on non-key columns is a sequential read (ATC priority 2).
- Changing the row type or the key changes every signature using the type: where-used first.
- RFC parameters need this dictionary type; a local type in the signature does not compile for remote calls.

## 4. Closing checklist
- [ ] name at most 30; description set
- [ ] row type active; access and primary key stated, never the standard key
- [ ] users planned after the type
