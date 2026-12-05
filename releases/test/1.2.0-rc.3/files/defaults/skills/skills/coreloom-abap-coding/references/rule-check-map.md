# Which check enforces which rule (reference of coreloom-abap-coding)

Status: abaplint keys checked in @abaplint/core 2.120.90 (Coreloom's, 230 rules); ATC facts proven live where marked; code pal, ABAP Cleaner: doc.
Read when: reviewing a diff, choosing an ATC variant, or asked which tool checks Clean ABAP.

## 1. Rule -> check (section 2 of the SKILL)
| Rule | abaplint key(s) | SAP check | Human review |
|---|---|---|---|
| 1-3 names, types | unknown_types, check_ddic, strict_sql | syntax, activation | right field? |
| 4 release level | downport, inline_data_old_versions | syntax | - |
| 5 line length | line_length | syntax | - |
| 6 obsolete | obsolete_statement, form_tables_obsolete, use_new, prefer_inline | SLIN | - |
| 7 pragmas, texts | prefer_pragmas, check_text_elements, use_message_class | SLIN | user-facing? |
| 8 field list, WHERE | select_performance, select_add_order_by | ATC performance | index at volume |
| 9 FAE | unsecure_fae | ATC | full key in list |
| 10 SELECT SINGLE | select_single_full_key | ATC | - |
| 11 no DB in loops | db_operation_in_loop | ATC | via called methods |
| 13 sy-subrc | check_subrc, subrc_after_assign | SLIN | - |
| 14 errors | try_cast_empty_catch, uncaught_exception, use_class_based_exceptions | ATC | BAPI return E/A/X |
| 15 COMMIT owner, 19 one change | - | - | always |
| 16 authority | call_transaction_authority_check | CVA if licensed | org level |
| 18 tests | add_test_attributes, local_testclass_consistency | ABAP Unit | branch proven? |
| 21 no new FORM | reduce_procedural_code, no_external_form_calls | - | old-FORM edits |
| 22 read once | - | - | same WHERE twice |
| 23 Clean ABAP items | prefer_insert_into_table, change_if_to_case, nesting, method_length | - | - |
"-" in both check columns = review there.

## 2. Deviations from the public guide
Kept on purpose (reasons: `DESIGN.md` section 17): the system's prefix style; READ TABLE allowed; formatting of changed lines only in foreign objects.

## 3. ATC variants (existence first)
Proven live 29 Nov 2026: R3TR CHKV exists for ABAP_CLOUD_DEVELOPMENT_DEFAULT and ABAP_CLOUD_READINESS, not for ABAP_CLEAN_CORE_* (2025 FPS01 / BTP, doc).
`test_atc` gave "0 findings" for a missing variant: **0 is not clean until the variant is proven** (`test_sql_select` TADIR R3TR CHKV).
| Purpose | Variant | Note |
|---|---|---|
| plan gate | system default (`test_atc` without variant) | - |
| readiness of classic code | ABAP_CLOUD_READINESS | 758: 18 findings on a classic report |
| objects in ABAP for Cloud Development | ABAP_CLOUD_DEVELOPMENT_DEFAULT | classic objects return 0 (proven) |
| clean-core readiness, 2025 FPS01+ / BTP | ABAP_CLEAN_CORE_DEVELOPMENT / _READINESS | after the existence check |
| Clean ABAP style | code pal, only if installed | not standard |
Other variants inform a verdict or estimate; they block only by client policy.
Note 3565942 (ATC "Usage of APIs", "Allowed Enhancement Technologies") rates levels with SAP's classic-API file in a client variant: probe note and check first (doc).

## 4. Mechanical fixes and formatting
abaplint quick fixes first, then SAP quick fixes, then model edits. ABAP Cleaner (SAP, Apache-2.0; CLI abap-cleanerc --linerange --release --profile; no backend calls; leaves most EML untouched), only when the developer turned it on:
whole file for a new object, changed line ranges in an existing one, --release = the system's.

