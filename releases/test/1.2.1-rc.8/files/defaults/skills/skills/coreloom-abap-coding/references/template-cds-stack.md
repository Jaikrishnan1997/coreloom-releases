# Template: CDS stack - table, basic view, role, value help, consumption view, table function with AMDP, cube (reference of coreloom-abap-coding)

Status: 7.58 syntax as used in the owner's objects on S/4HANA 2023. abaplint 2.120.90 at v758: the 6 CDS sources and the AMDP class parse clean, 0 findings; roles and the table are not checked by it (`selfcheck-bdef-dcl.md`). Sections 1-5 and 7 NOT yet activated as written:
live proof pending. Section 6 (table function client form) verified on 7.58 (live test 5 Dec). On 2021 (7.56): numeric cardinality instead of words, no use-for-validation. Below 7.55 no view entities (`cds-syntax-annotations.md` section 1).
Replace names; read table, field and authorization-object names from the system; search for an existing or released view before building any of this (`coreloom-reuse-first`). Every block is one object; the comment above it is its name and kind. Leave out what the requirement does not need.

## 1. Table (only so the template is complete - normally the table exists)
<!-- file: zxx_stk_req.tabl -->
```ddl
@EndUserText.label : 'Stock request item'
@AbapCatalog.enhancement.category : #NOT_EXTENSIBLE
@AbapCatalog.tableCategory : #TRANSPARENT
@AbapCatalog.deliveryClass : #A
@AbapCatalog.dataMaintenance : #RESTRICTED
define table zxx_stk_req {
  key client     : mandt not null;
  key request_id : zxx_req_id not null;
  key item_no    : posnr not null;
  matnr          : matnr;
  werks          : werks_d;
  @Semantics.quantity.unitOfMeasure : 'zxx_stk_req.meins'
  menge          : menge_d;
  meins          : meins;
  @Semantics.amount.currencyCode : 'zxx_stk_req.waers'
  netwr          : netwr;
  waers          : waers;
  req_status     : zxx_req_status;
  created_on     : erdat;
}
```
Data element ZXX_REQ_ID (CHAR 10), domain and data element ZXX_REQ_STATUS (CHAR 1, fixed values N, R, C): in the same plan. Technical settings on the plan: APPL1, size by row estimate, no buffering.

## 2. Basic view (reusable, document grain, no UI, no app filters)
<!-- file: zi_xxstockrequestitem.ddls -->
```cds
@AccessControl.authorizationCheck: #CHECK
@EndUserText.label: 'Stock request item'
@ObjectModel.usageType: { serviceQuality: #B, sizeCategory: #L, dataClass: #TRANSACTIONAL }
define view entity ZI_XxStockRequestItem
  as select from zxx_stk_req as i
  association of many to one I_Plant   as _Plant   on $projection.Plant    = _Plant.Plant
  association of many to one I_Product as _Product on $projection.Material = _Product.Product
{
  key i.request_id                                   as RequestId,
  key i.item_no                                      as ItemNumber,
      @ObjectModel.foreignKey.association: '_Product'
      i.matnr                                        as Material,
      @ObjectModel.foreignKey.association: '_Plant'
      i.werks                                        as Plant,
      @Semantics.quantity.unitOfMeasure: 'BaseUnit'
      i.menge                                        as RequestedQuantity,
      i.meins                                        as BaseUnit,
      @Semantics.amount.currencyCode: 'CurrencyCode'
      i.netwr                                        as NetValue,
      i.waers                                        as CurrencyCode,
      i.req_status                                   as RequestStatus,
      case when i.req_status = 'C' then abap.char'X'
           else abap.char' ' end                     as IsClosed,
      dats_days_between( i.created_on, $session.system_date ) as AgeInDays,
      _Plant,
      _Product
}
```
The foreign-key annotation sits on the element the association's ON condition uses.

## 3. Role (same name as the view; activates after the view)
<!-- file: zi_xxstockrequestitem.dcls -->
```dcl
@EndUserText.label: 'Access to stock request items'
@MappingRole: true
define role ZI_XxStockRequestItem {
  grant select on ZI_XxStockRequestItem
    where ( Plant ) = aspect pfcg_auth( M_MATE_WRK, WERKS, ACTVT = '03' );
}
```

## 4. Value help on domain fixed values (dropdown)
<!-- file: zd_xxrequeststatusvh.ddls -->
```cds
@AccessControl.authorizationCheck: #NOT_REQUIRED
@EndUserText.label: 'Request status value help'
@ObjectModel.dataCategory: #VALUE_HELP
@ObjectModel.resultSet.sizeCategory: #XS
@ObjectModel.representativeKey: 'RequestStatus'
@Search.searchable: true
define view entity ZD_XxRequestStatusVH
  as select from DDCDS_CUSTOMER_DOMAIN_VALUE_T( p_domain_name : 'ZXX_REQ_STATUS' )
{
      @ObjectModel.text.element: [ 'RequestStatusText' ]
      @Search.defaultSearchElement: true
  key cast( value_low as zxx_req_status ) as RequestStatus,
      @Semantics.text: true
      @Search.defaultSearchElement: true
      text                                as RequestStatusText
}
where language = $session.system_language
```
"Not required" is deliberate here: fixed values are not business data.

## 5. Consumption view on a read-only stack (for a RAP projection see `template-rap-bo.md`)
<!-- file: zc_xxstockrequestitem.ddls -->
```cds
@AccessControl.authorizationCheck: #CHECK
@EndUserText.label: 'Stock request items'
@Metadata.allowExtensions: true
@Search.searchable: true
define view entity ZC_XxStockRequestItem
  as select from ZI_XxStockRequestItem
{
      @Search.defaultSearchElement: true
  key RequestId,
  key ItemNumber,
      Material,
      @Consumption.valueHelpDefinition: [{ entity: { name: 'I_Plant', element: 'Plant' } }]
      @ObjectModel.text.element: [ 'PlantName' ]
      Plant,
      _Plant.PlantName as PlantName,
      @Semantics.quantity.unitOfMeasure: 'BaseUnit'
      RequestedQuantity,
      BaseUnit,
      @Consumption.valueHelpDefinition: [{ entity: { name: 'ZD_XxRequestStatusVH', element: 'RequestStatus' } }]
      RequestStatus,
      AgeInDays,
      _Plant
}
```
Its role inherits - and is activated after the base role:
<!-- file: zc_xxstockrequestitem.dcls -->
```dcl
@EndUserText.label: 'Access to stock request item list'
@MappingRole: true
define role ZC_XxStockRequestItem {
  grant select on ZC_XxStockRequestItem
    where inheriting conditions from entity ZI_XxStockRequestItem;
}
```

## 6. Table function + AMDP (only for what a view cannot express - here the quantity of the LAST row per key)
Client form (b) of `cds-dcl-amdp.md` section 5: VERIFIED on 7.58 (live test 5 Dec, S/4HANA 2023).
`@ClientHandling.type: #CLIENT_DEPENDENT`, NO `@ClientHandling.algorithm` (refused on a table function: "a table function needs the client as first parameter"), first parameter `p_clnt : abap.clnt` annotated `@Environment.systemField: #CLIENT`,
the AMDP filters with `WHERE client = :p_clnt`, and the wrapper view passes `p_clnt : $session.client` (without it: "Table function requires parameter p_clnt").
Allowed in: the AMDP method only as the static public FOR TABLE FUNCTION method of the marker-interface class; consumers read the wrapper view, never the function (`amdp-dcl-rules.md` section 2).
<!-- file: ztf_xxlastrequest.ddls -->
```cds
@EndUserText.label: 'Last request per material and plant'
@ClientHandling.type: #CLIENT_DEPENDENT
@AccessControl.authorizationCheck: #NOT_REQUIRED
define table function ZTF_XxLastRequest
  with parameters
    @Environment.systemField: #CLIENT
    p_clnt    : abap.clnt,
    p_keydate : abap.dats
  returns
  {
    key client        : abap.clnt;
    key matnr         : matnr;
    key werks         : werks_d;
        last_date     : abap.dats;
        last_quantity : abap.dec(13,3);
        meins         : meins;
  }
  implemented by method zcl_xx_tf_last_request=>get_data;
```
<!-- file: zcl_xx_tf_last_request.clas -->
```abap
CLASS zcl_xx_tf_last_request DEFINITION PUBLIC FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    INTERFACES if_amdp_marker_hdb.
    CLASS-METHODS get_data FOR TABLE FUNCTION ztf_xxlastrequest.
ENDCLASS.

CLASS zcl_xx_tf_last_request IMPLEMENTATION.
  METHOD get_data BY DATABASE FUNCTION FOR HDB LANGUAGE SQLSCRIPT
                  OPTIONS READ-ONLY
                  USING zxx_stk_req.
    lt_ranked = SELECT client, matnr, werks, created_on, menge, meins,
                       ROW_NUMBER( ) OVER ( PARTITION BY client, matnr, werks
                                            ORDER BY created_on DESC ) AS rn
                  FROM zxx_stk_req
                 WHERE client      = :p_clnt
                   AND created_on <= :p_keydate;
    RETURN SELECT client, matnr, werks,
                  created_on AS last_date,
                  CAST( menge AS DECIMAL( 13, 3 ) ) AS last_quantity,
                  meins
             FROM :lt_ranked
            WHERE rn = 1;
  ENDMETHOD.
ENDCLASS.
```
The column names in the SQLScript are the table's real field names: the client field of a table built by the pack's rule is `client`; an SAP table calls it `mandt` - read it, never assume. Every further source in the AMDP is filtered by `:p_clnt` too, and every join carries client equality.
Wrapper that consumers read (it carries the role, the quantity reference and the client argument):
<!-- file: zi_xxlastrequest.ddls -->
```cds
@AccessControl.authorizationCheck: #CHECK
@EndUserText.label: 'Last request per material and plant'
define view entity ZI_XxLastRequest
  as select from ZTF_XxLastRequest( p_clnt    : $session.client,
                                    p_keydate : $session.system_date ) as t
{
  key t.matnr                                    as Material,
  key t.werks                                    as Plant,
      t.last_date                                as LastRequestDate,
      @Semantics.quantity.unitOfMeasure: 'BaseUnit'
      cast( t.last_quantity as abap.quan(13,3) ) as LastRequestedQuantity,
      t.meins                                    as BaseUnit
}
```
Its role: as section 3, on ZI_XxLastRequest.

## 7. Cube on the basic view (only when an analytical consumer exists)
<!-- file: zi_xxstockrequestcube.ddls -->
```cds
@AccessControl.authorizationCheck: #CHECK
@EndUserText.label: 'Stock request cube'
@Analytics.dataCategory: #CUBE
@Analytics.internalName: #LOCAL
@ObjectModel.supportedCapabilities: [ #ANALYTICAL_PROVIDER ]
@ObjectModel.modelingPattern: #ANALYTICAL_CUBE
define view entity ZI_XxStockRequestCube
  as select from ZI_XxStockRequestItem
{
  key RequestId,
  key ItemNumber,
      @ObjectModel.foreignKey.association: '_Product'
      Material,
      @ObjectModel.foreignKey.association: '_Plant'
      Plant,
      BaseUnit,
      @Aggregation.default: #SUM
      @Semantics.quantity.unitOfMeasure: 'BaseUnit'
      RequestedQuantity,
      @Aggregation.default: #SUM
      abap.int8'1' as NumberOfItems,
      _Plant,
      _Product
}
```
<!-- file: zi_xxstockrequestcube.dcls -->
```dcl
@EndUserText.label: 'Access to stock request analysis'
@MappingRole: true
define role ZI_XxStockRequestCube {
  grant select on ZI_XxStockRequestCube
    where inheriting conditions from entity ZI_XxStockRequestItem;
}
```
The two associations lead to SAP's dimension views for plant and product (to-one); each dimension field carries its foreign-key annotation. A query on the cube is a separate object (`cds-syntax-annotations.md` section 6).

## 8. Activation groups, bottom-up
1. domain, data elements, table with its technical settings
2. basic view, then its role
3. value-help view
4. table function + AMDP class together, then the wrapper view and its role
5. consumption view, then its inheriting role (once more alone if SAP warns "no access conditions")
6. cube, then its inheriting role; metadata extension and service objects last
Check after each group: data preview count against the source; with a restricted user for the roles.

## 9. Closing checklist
- [ ] reuse search done; each object of the template that is not needed was left out
- [ ] names, fields, authorization object read from the system; label at most 40 characters
- [ ] amounts and quantities referenced in the same view at every level; foreign-key annotation on the ON element
- [ ] every role in the plan, base role before inheriting role; `selfcheck-bdef-dcl.md` walked for each role
- [ ] table function justified; client form (b): no `@ClientHandling.algorithm`, first parameter `p_clnt` with `@Environment.systemField: #CLIENT`, AMDP filters `:p_clnt`, wrapper passes `$session.client`; SQLScript uses the real column names
- [ ] every `@EndUserText.label` is plain English describing the object (no placeholder-looking values such as ZXX names or angle-bracket stand-ins)
- [ ] syntax adjusted to the release (status line)
