# Template: metadata extension for a list report + object page, and a freestyle manifest (reference of coreloom-ui5)

Status: 7.58 / UI5 1.120 syntax following SAP's 2023 Fiori elements showcase (pattern proven). No offline tool checks a metadata extension; the pack's contract test proves that every element and action named here exists in the projection of `coreloom-abap-coding/references/template-rap-bo.md`. NOT yet activated as written: live proof pending. Recipes: `fe-recipes.md`.
The projection view already carries what is not allowed here: extensions allowed, semantic key, search, amount and quantity references. A status colour needs a criticality element (0 to 3) in the view: `fe-recipes.md`, not part of this template.

## 1. Root entity
Name: at most 30. (Coreloom's name table; a /NS/ prefix counts.)
<!-- file: zc_xxrequest.ddlx -->
```cds
@Metadata.layer: #CUSTOMER
@UI.headerInfo: { typeName: 'Request',
                  typeNamePlural: 'Requests',
                  title:       { type: #STANDARD, value: 'RequestId' },
                  description: { type: #STANDARD, value: 'RequestText' } }
@UI.presentationVariant: [ { qualifier: 'Default',
                             sortOrder: [ { by: 'CreatedAt', direction: #DESC } ],
                             visualizations: [ { type: #AS_LINEITEM } ] } ]
annotate entity ZC_XxRequest with
{
  @UI.facet: [
    { id: 'HdrStatus', purpose: #HEADER, type: #FIELDGROUP_REFERENCE,
      targetQualifier: 'HdrStatus', label: 'Status', position: 10 },
    { id: 'General', type: #COLLECTION, label: 'General Information', position: 10 },
    { id: 'Basic',   parentId: 'General', type: #IDENTIFICATION_REFERENCE,
      label: 'Basic Data', position: 10 },
    { id: 'Admin',   parentId: 'General', type: #FIELDGROUP_REFERENCE,
      targetQualifier: 'Admin', label: 'Administrative Data', position: 20,
      isPartOfPreview: false },
    { id: 'Items',   type: #LINEITEM_REFERENCE, targetElement: '_Item',
      label: 'Items', position: 20 } ]

  @UI.lineItem: [ { position: 10, importance: #HIGH },
                  { type: #FOR_ACTION, dataAction: 'release', label: 'Release',
                    invocationGrouping: #CHANGE_SET, position: 10 } ]
  @UI.identification: [ { position: 10 },
                        { type: #FOR_ACTION, dataAction: 'release', label: 'Release', position: 10 } ]
  @UI.selectionField: [ { position: 10 } ]
  RequestId;

  @UI.lineItem: [ { position: 20, importance: #HIGH } ]
  @UI.identification: [ { position: 20 } ]
  @UI.selectionField: [ { position: 20 } ]
  Plant;

  @UI.lineItem: [ { position: 30, importance: #HIGH } ]
  @UI.fieldGroup: [ { qualifier: 'HdrStatus', position: 10 } ]
  @UI.selectionField: [ { position: 30 } ]
  RequestStatus;

  @UI.lineItem: [ { position: 40, importance: #MEDIUM } ]
  @UI.identification: [ { position: 30 } ]
  @UI.multiLineText: true
  RequestText;

  @UI.fieldGroup: [ { qualifier: 'Admin', position: 10 } ]
  CreatedBy;

  @UI.lineItem: [ { position: 50, importance: #LOW } ]
  @UI.fieldGroup: [ { qualifier: 'Admin', position: 20 } ]
  CreatedAt;

  @UI.fieldGroup: [ { qualifier: 'Admin', position: 30 } ]
  LastChangedAt;

  @UI.hidden: true
  RequestUuid;
}
```

## 2. Child entity (its own extension)
<!-- file: zc_xxrequestitem.ddlx -->
```cds
@Metadata.layer: #CUSTOMER
@UI.headerInfo: { typeName: 'Item', typeNamePlural: 'Items',
                  title: { type: #STANDARD, value: 'Material' } }
annotate entity ZC_XxRequestItem with
{
  @UI.facet: [ { id: 'Item', type: #IDENTIFICATION_REFERENCE, label: 'Item', position: 10 } ]

  @UI.lineItem: [ { position: 10, importance: #HIGH } ]
  @UI.identification: [ { position: 10 } ]
  Material;

  @UI.lineItem: [ { position: 20, importance: #HIGH } ]
  @UI.identification: [ { position: 20 } ]
  RequestedQuantity;

  @UI.lineItem: [ { position: 30 } ]
  @UI.identification: [ { position: 30 } ]
  NetPrice;

  @UI.lineItem: [ { position: 40 } ]
  @UI.identification: [ { position: 40 } ]
  NetAmount;

  @UI.hidden: true
  ItemUuid;

  @UI.hidden: true
  RequestUuid;
}
```

## 3. Freestyle manifest, the parts that matter (UI5 1.120, OData V4)
<!-- fragment: part of a manifest.json -->
```json
{
  "_version": "1.60.0",
  "sap.app": {
    "id": "z.xxrequest",
    "type": "application",
    "i18n": { "bundleName": "z.xxrequest.i18n.i18n", "supportedLocales": [""], "fallbackLocale": "" },
    "title": "{{appTitle}}",
    "dataSources": {
      "mainService": {
        "uri": "/sap/opu/odata4/sap/zui_xxrequest_o4/srvd/sap/zui_xxrequest/0001/",
        "type": "OData",
        "settings": { "odataVersion": "4.0" }
      }
    },
    "crossNavigation": {
      "inbounds": {
        "ZXxRequest-manage": {
          "semanticObject": "ZXxRequest",
          "action": "manage",
          "title": "{{appTitle}}",
          "signature": { "parameters": {}, "additionalParameters": "allowed" }
        }
      }
    }
  },
  "sap.ui5": {
    "handleValidation": true,
    "dependencies": { "minUI5Version": "1.120.0", "libs": { "sap.m": {}, "sap.ui.core": {} } },
    "models": {
      "i18n": {
        "type": "sap.ui.model.resource.ResourceModel",
        "settings": { "bundleName": "z.xxrequest.i18n.i18n", "supportedLocales": [""], "fallbackLocale": "" }
      },
      "": {
        "dataSource": "mainService",
        "type": "sap.ui.model.odata.v4.ODataModel",
        "preload": true,
        "settings": { "operationMode": "Server", "autoExpandSelect": true, "earlyRequests": true }
      }
    },
    "rootView": { "viewName": "z.xxrequest.view.App", "type": "XML", "async": true, "id": "app" },
    "routing": {
      "config": { "routerClass": "sap.m.routing.Router", "type": "View", "viewType": "XML",
                  "path": "z.xxrequest.view", "controlId": "app", "controlAggregation": "pages", "async": true },
      "routes": [ { "name": "main", "pattern": ":?query:", "target": "main" } ],
      "targets": { "main": { "id": "main", "name": "Main" } }
    }
  }
}
```
The service path is read from the published binding, the UI5 version from the system; the app id is never changed for a deployed app.

## 4. Line rules and closing checklist
Line rules (SAP refuses a longer line; counted on the text SAP stores):
- no line over 255 characters in a metadata extension (proven live on 7.58);
- one annotation record per line: each `{ ... }` of `lineItem`, `identification`, `facet` and `selectionField` on its own line; `headerInfo` over several lines;
- never repeat a full action record inline on one line; a long label is shortened, never joined onto one line.

- [ ] names replaced; every data action equals the action name in the behaviour definition and is used in the projection behaviour
- [ ] every element named exists in the projection view; qualifiers match their facets
- [ ] the child has its own extension; technical keys hidden with UI hidden
- [ ] manifest: service path from the binding, minimum UI5 version from the system, locales as shipped
