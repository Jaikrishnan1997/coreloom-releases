# Template: elementary search help (reference of coreloom-object-templates)

Kind: `search_help`. Release: all on-premise; a form object (no DDL source) - the plan's definition step where `chg_capabilities` lists the kind, else an SE11 build sheet.
minRelease: r700 | maxRelease: r816 | cloud: no (CDS value help only) - the CDS value-help block needs r755 (view entity).
Checked: the CDS value-help block with abaplint 2.120.135 at v758 - 0 findings (pack rule set, see SKILL.md); the search help definition has no offline check. NOT yet activated on a live system - live proof pending (real-SAP matrix).
A search help serves SAP GUI (dynpros, selection screens, SM30). Fiori / RAP use a CDS value-help view instead (section 3) - build the search help only when a GUI screen needs it.

## 1. Objects and order
Name: at most 30. (Coreloom's name table; a /NS/ prefix counts.)
1. Reuse first: the SAP data element of the field often has a search help already (read it).
2. Selection method: a table, database / help view or CDS view entity holding the values (and texts) - active first.
3. The search help `ZXX_SH_REQUEST` (at most 30 characters). Activate.
4. Attach it: on the data element (every field typed with it), on a table field, or on the check table. Then the screens that use it.

## 2. Definition
| Field | Value | Rule |
|---|---|---|
| Name / description | `ZXX_SH_REQUEST` / 'Request' | Z / Y, at most 30 |
| Selection method | `ZXX_REQ` (table or view) | a text table is named when texts exist |
| Dialog type | D (display values immediately) for short lists; C (with value restriction) for long ones | A = by number of hits |
| Parameter REQ_ID | IMP x, EXP x, LPos 1, SPos 1 | the returned field is EXP |
| Parameter WERKS | IMP x, EXP -, LPos 2, SPos 2 | IMP takes the screen value as a filter |
| Parameter STATUS | IMP -, EXP -, LPos 3, SPos 0 | shown in the hit list only |
Each parameter is a field of the selection method with its data element.

## 3. Fiori / RAP alternative (CDS value help)
<!-- file: zi_xxrequestvh.ddls -->
```cds
@EndUserText.label: 'Request value help'
@AccessControl.authorizationCheck: #NOT_REQUIRED
@ObjectModel.dataCategory: #VALUE_HELP
@ObjectModel.usageType: { serviceQuality: #A, sizeCategory: #M, dataClass: #TRANSACTIONAL }
@Search.searchable: true
define view entity ZI_XxRequestVH
  as select from zxx_req
{
      @Search.defaultSearchElement: true
  key req_id as RequestId,
      werks  as Plant,
      status as Status
}
```
Used through `@Consumption.valueHelpDefinition: [ { entity: { name: 'ZI_XxRequestVH', element: 'RequestId' } } ]` on the consuming element; the value-help view is exposed in the same service definition.

## 4. Pitfalls
- Every EXP parameter must be a field of the selection method; a missing IMP / EXP flag returns nothing or does not filter.
- Attachment priority: a search help on the table field beats the check table, which beats the data element.
- A collective search help needs a parameter assignment for every included help, or that tab stays empty; add tabs to SAP collective helps with a search help append, never a modification.
- Not used by OData / Fiori: without the CDS value help a Fiori field shows no help.
- Access control on the CDS value help: `#NOT_REQUIRED` only when the values are not sensitive; otherwise a role.

## 5. Closing checklist
- [ ] reuse checked (SAP data element's help); name at most 30
- [ ] selection method active; EXP parameter returns the field; dialog type fits the list size
- [ ] attached where the screens use it; Fiori consumers get a CDS value help
- [ ] no line over 255 characters
