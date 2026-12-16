# Template: managed RAP business object with draft - dictionary, tables, views, roles, projection, service (reference of coreloom-abap-coding)

Status: 7.58 syntax; pattern of SAP's 2023 reference scenario and the owner's objects. abaplint 2.120.90 at v758: the 5 CDS sources parse clean; tables and roles are not checked by it (walk `selfcheck-bdef-dcl.md`). NOT yet activated as written: live proof pending. The draft-table form is unverified when typed by hand (section 2).
One object, five files: this one, `template-rap-bdef.md`, `template-rap-messages.md`, `template-rap-pool.md`, `template-rap-test.md`. The rule references (`rap-eml.md`, `rap-behaviour-rules.md`, `rap-services-errors.md`) only when you leave the template's shape.
Replace Xx / xx. Every block is one object; the comment above it is its name and kind.

## 1. Before the plan: what must exist and what the plan creates
| Object | Kind | Who creates it |
|---|---|---|
| ZXX_REQ_STATUS | domain CHAR 1, fixed values N "New", R "Released" | the plan (domain) |
| ZXX_REQ_ID (CHAR 10), ZXX_REQ_STATUS (on the domain), ZXX_REQ_TEXT (CHAR 60) | data elements with all four labels | the plan (data_element) |
| ZXX_REQ | message class, texts in `template-rap-messages.md` | the developer (SE91 / ADT message class), in an EARLIER plan or layer than the carrier class ZCM_XX_REQUEST - otherwise ATC: "message class does not exist" (live 5 Dec) |
| ZXX_REQ | auth. object, fields WERKS, ACTVT (01, 02, 03, 06) | the plan: authorization_object (SU21 if ADT lacks it) |
All other field types below are SAP data elements read from the system (never a built-in type in a field). Without the message class and the authorization object the classes still activate, but ATC and the runtime do not pass: state both as prerequisites on the plan card.

## 2. Tables (each with technicalSettings on the plan: data class APPL1, size category by row estimate, buffering not allowed)
<!-- file: zxx_req.tabl -->
```ddl
@EndUserText.label : 'Request'
@AbapCatalog.enhancement.category : #NOT_EXTENSIBLE
@AbapCatalog.tableCategory : #TRANSPARENT
@AbapCatalog.deliveryClass : #A
@AbapCatalog.dataMaintenance : #RESTRICTED
define table zxx_req {
  key client            : mandt not null;
  key req_uuid          : sysuuid_x16 not null;
  req_id                : zxx_req_id;
  werks                 : werks_d;
  req_status            : zxx_req_status;
  req_text              : zxx_req_text;
  created_by            : abp_creation_user;
  created_at            : abp_creation_tstmpl;
  local_last_changed_by : abp_locinst_lastchange_user;
  local_last_changed_at : abp_locinst_lastchange_tstmpl;
  last_changed_at       : abp_lastchange_tstmpl;
}
```
<!-- file: zxx_req_i.tabl -->
```ddl
@EndUserText.label : 'Request item'
@AbapCatalog.enhancement.category : #NOT_EXTENSIBLE
@AbapCatalog.tableCategory : #TRANSPARENT
@AbapCatalog.deliveryClass : #A
@AbapCatalog.dataMaintenance : #RESTRICTED
define table zxx_req_i {
  key client            : mandt not null;
  key item_uuid         : sysuuid_x16 not null;
  req_uuid              : sysuuid_x16 not null;
  matnr                 : matnr;
  @Semantics.quantity.unitOfMeasure : 'zxx_req_i.meins'
  menge                 : menge_d;
  meins                 : meins;
  @Semantics.amount.currencyCode : 'zxx_req_i.waers'
  netpr                 : netpr;
  @Semantics.amount.currencyCode : 'zxx_req_i.waers'
  netwr                 : netwr;
  waers                 : waers;
  local_last_changed_at : abp_locinst_lastchange_tstmpl;
}
```
Draft tables: one per entity, in the same plan. The form below is the one SAP's generator writes on 7.58 (client field `mandt`, one field per view element in lower case without underscores, the admin include last).
Do not rename anything in it; after every change of the view elements write it again. Unverified as hand-typed text: if SAP refuses it, generate it once with the ADT quick fix on the behaviour definition and read it back.
<!-- file: zxx_req_d.tabl -->
```ddl
@EndUserText.label : 'Request (draft)'
@AbapCatalog.enhancement.category : #EXTENSIBLE_ANY
@AbapCatalog.tableCategory : #TRANSPARENT
@AbapCatalog.deliveryClass : #A
@AbapCatalog.dataMaintenance : #RESTRICTED
define table zxx_req_d {
  key mandt          : mandt not null;
  key requestuuid    : sysuuid_x16 not null;
  requestid          : zxx_req_id;
  plant              : werks_d;
  requeststatus      : zxx_req_status;
  requesttext        : zxx_req_text;
  createdby          : abp_creation_user;
  createdat          : abp_creation_tstmpl;
  locallastchangedby : abp_locinst_lastchange_user;
  locallastchangedat : abp_locinst_lastchange_tstmpl;
  lastchangedat      : abp_lastchange_tstmpl;
  "%admin"           : include sych_bdl_draft_admin_inc;
}
```
<!-- file: zxx_req_i_d.tabl -->
```ddl
@EndUserText.label : 'Request item (draft)'
@AbapCatalog.enhancement.category : #EXTENSIBLE_ANY
@AbapCatalog.tableCategory : #TRANSPARENT
@AbapCatalog.deliveryClass : #A
@AbapCatalog.dataMaintenance : #RESTRICTED
define table zxx_req_i_d {
  key mandt          : mandt not null;
  key itemuuid       : sysuuid_x16 not null;
  requestuuid        : sysuuid_x16;
  material           : matnr;
  @Semantics.quantity.unitOfMeasure : 'zxx_req_i_d.quantityunit'
  requestedquantity  : menge_d;
  quantityunit       : meins;
  @Semantics.amount.currencyCode : 'zxx_req_i_d.currencycode'
  netprice           : netpr;
  @Semantics.amount.currencyCode : 'zxx_req_i_d.currencycode'
  netamount          : netwr;
  currencycode       : waers;
  locallastchangedat : abp_locinst_lastchange_tstmpl;
  "%admin"           : include sych_bdl_draft_admin_inc;
}
```

## 3. Root and child view (element names are compound words: a draft field carries the name, so no reserved word)
<!-- file: zr_xxrequest.ddls -->
```cds
@AccessControl.authorizationCheck: #CHECK
@EndUserText.label: 'Request'
define root view entity ZR_XxRequest
  as select from zxx_req
  composition [0..*] of ZR_XxRequestItem as _Item
{
  key req_uuid              as RequestUuid,
      req_id                as RequestId,
      werks                 as Plant,
      req_status            as RequestStatus,
      req_text              as RequestText,
      @Semantics.user.createdBy: true
      created_by            as CreatedBy,
      @Semantics.systemDateTime.createdAt: true
      created_at            as CreatedAt,
      @Semantics.user.localInstanceLastChangedBy: true
      local_last_changed_by as LocalLastChangedBy,
      @Semantics.systemDateTime.localInstanceLastChangedAt: true
      local_last_changed_at as LocalLastChangedAt,
      @Semantics.systemDateTime.lastChangedAt: true
      last_changed_at       as LastChangedAt,
      _Item
}
```
<!-- file: zr_xxrequestitem.ddls -->
```cds
@AccessControl.authorizationCheck: #CHECK
@EndUserText.label: 'Request item'
define view entity ZR_XxRequestItem
  as select from zxx_req_i
  association to parent ZR_XxRequest as _Request on $projection.RequestUuid = _Request.RequestUuid
{
  key item_uuid             as ItemUuid,
      req_uuid              as RequestUuid,
      matnr                 as Material,
      @Semantics.quantity.unitOfMeasure: 'QuantityUnit'
      menge                 as RequestedQuantity,
      meins                 as QuantityUnit,
      @Semantics.amount.currencyCode: 'CurrencyCode'
      netpr                 as NetPrice,
      @Semantics.amount.currencyCode: 'CurrencyCode'
      netwr                 as NetAmount,
      waers                 as CurrencyCode,
      @Semantics.systemDateTime.localInstanceLastChangedAt: true
      local_last_changed_at as LocalLastChangedAt,
      _Request
}
```

## 4. Roles (one per view with CHECK; the projection roles inherit and are activated after these)
<!-- file: zr_xxrequest.dcls -->
```dcl
@EndUserText.label: 'Access to requests'
@MappingRole: true
define role ZR_XxRequest {
  grant select on ZR_XxRequest
    where ( Plant ) = aspect pfcg_auth( ZXX_REQ, WERKS, ACTVT = '03' );
}
```
<!-- file: zr_xxrequestitem.dcls -->
```dcl
@EndUserText.label: 'Access to request items'
@MappingRole: true
define role ZR_XxRequestItem {
  grant select on ZR_XxRequestItem
    where ( _Request.Plant ) = aspect pfcg_auth( ZXX_REQ, WERKS, ACTVT = '03' );
}
```
Roles ZC_XxRequest and ZC_XxRequestItem: same header, one line each - `grant select on ZC_XxRequest where inheriting conditions from entity ZR_XxRequest;` (and the item pair).
Live check after activation: as a restricted user create a draft and leave the plant empty. If the draft disappears from the list, the role also filters drafts on this system: add `or Plant = ''` to the root condition and record it as a lesson.

## 5. Projection views
<!-- file: zc_xxrequest.ddls -->
```cds
@AccessControl.authorizationCheck: #CHECK
@EndUserText.label: 'Request'
@Metadata.allowExtensions: true
@Search.searchable: true
@ObjectModel.semanticKey: [ 'RequestId' ]
define root view entity ZC_XxRequest
  provider contract transactional_query
  as projection on ZR_XxRequest
{
  key RequestUuid,
      @Search.defaultSearchElement: true
      RequestId,
      @Consumption.valueHelpDefinition: [{ entity: { name: 'I_Plant', element: 'Plant' }, useForValidation: true }]
      Plant,
      RequestStatus,
      RequestText,
      CreatedBy,
      CreatedAt,
      LocalLastChangedBy,
      LocalLastChangedAt,
      LastChangedAt,
      _Item : redirected to composition child ZC_XxRequestItem
}
```
<!-- file: zc_xxrequestitem.ddls -->
```cds
@AccessControl.authorizationCheck: #CHECK
@EndUserText.label: 'Request item'
@Metadata.allowExtensions: true
define view entity ZC_XxRequestItem
  as projection on ZR_XxRequestItem
{
  key ItemUuid,
      RequestUuid,
      Material,
      @Semantics.quantity.unitOfMeasure: 'QuantityUnit'
      RequestedQuantity,
      QuantityUnit,
      @Semantics.amount.currencyCode: 'CurrencyCode'
      NetPrice,
      @Semantics.amount.currencyCode: 'CurrencyCode'
      NetAmount,
      CurrencyCode,
      LocalLastChangedAt,
      _Request : redirected to parent ZC_XxRequest
}
```
UI annotations go into metadata extensions (`coreloom-ui5`, its metadata-extension template).

## 6. Service definition (the binding ZUI_XXREQUEST_O4, OData V4 UI, is created and published in the system)
<!-- file: zui_xxrequest.srvd -->
```cds
@EndUserText.label: 'Request service'
@ObjectModel.leadingEntity.name: 'ZC_XxRequest'
define service ZUI_XXREQUEST {
  expose ZC_XxRequest     as Request;
  expose ZC_XxRequestItem as Item;
  expose I_Plant          as Plant;
}
```

## 7. Activation groups, bottom-up (ONE plan)
1. domain, data elements; the four tables with their technical settings
2. root + child view together (composition and to-parent need each other); then their two roles
3. message carrier class; behaviour definition ZR_XxRequest + behaviour pool with its test include
4. projection views together; their two roles (activate once more alone if SAP warns "no access conditions"); projection behaviour
5. metadata extensions, service definition, binding, publish
After publish: metadata answers; one read per entity set; create a draft, change two different items one after the other, release, activate; unit tests green.
In two steps (without draft first): `rap-services-errors.md` section 1.

## 8. Closing checklist
- [ ] every object of sections 1 to 6 and of the four other files is in the plan or proven to exist; nothing referenced is missing
- [ ] draft tables match the view elements one to one; amounts and quantities referenced in every table and view
- [ ] roles exist for all four views; value-help view exposed
- [ ] `selfcheck-bdef-dcl.md` walked for the behaviour definitions and the roles
- [ ] syntax reduced for the release where needed (`rap-services-errors.md` section 2)
