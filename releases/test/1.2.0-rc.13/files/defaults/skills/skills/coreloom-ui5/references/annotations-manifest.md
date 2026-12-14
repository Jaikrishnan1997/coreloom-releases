# UI annotations and manifest patterns (reference of coreloom-ui5)

Status: proven on S/4HANA 2023 (UI5 1.120, Fiori elements V4) unless marked; annotation names are SAP's CDS UI vocabulary - an unknown annotation in a metadata extension is a syntax error, which is why they are written there.

## 1. Metadata extension skeleton
```
@Metadata.layer: #CUSTOMER
@UI.headerInfo: { typeName: 'Order', typeNamePlural: 'Orders', title: { value: 'OrderNumber' } }
annotate entity ZC_Order with
{
  @UI.facet: [ { id: 'General', purpose: #STANDARD, type: #IDENTIFICATION_REFERENCE, label: 'General', position: 10 },
               { id: 'Items',   purpose: #STANDARD, type: #LINEITEM_REFERENCE, targetElement: '_Item', label: 'Items', position: 20 } ]
  @UI.hidden: true
  OrderUuid;
  @UI: { lineItem: [ { position: 10 }, { type: #FOR_ACTION, dataAction: 'release', label: 'Release' } ],
         identification: [ { position: 10 } ], selectionField: [ { position: 10 } ] }
  OrderNumber;
  @UI: { lineItem: [ { position: 20, criticality: 'StatusCriticality' } ], identification: [ { position: 20 } ] }
  Status;
}
```
Rules: entity-scope annotations (header info, chart, presentation and selection variants) before "annotate entity"; the facet annotation once, on the first element; arrays in square brackets; a semicolon after every element; only line comments.

## 2. Patterns
| Need | Pattern |
|---|---|
| code with its text | text element annotation on the code field in the VIEW, text arrangement in the extension |
| status colour | a criticality element computed in the view (0 neutral, 1 negative, 2 critical, 3 positive), hidden in the UI, referenced by the line item |
| header number / KPI | data point annotation (qualifier = element name) + header facet of type data point reference with the same qualifier |
| child table on the object page | line item reference facet with the target association; the child has its own line item and facet annotations |
| field groups | field group annotation with a qualifier + facet of type field group reference with the same qualifier |
| toolbar action / object page action | FOR_ACTION record in line item / identification |
| value help | value help definition on the field in the VIEW; the help view exposed in the service definition; "use for validation" where free input must be refused |
| mandatory filter | the consumption filter annotation (mandatory) in the view |
| default sort / filter | presentation variant / selection variant |
View-only annotations (text element, semantics, aggregation, value help) do not belong in the extension: "not allowed in metadata extension".

## 3. Manifest (freestyle, OData V4)
- sap.app: id (never changed for a deployed app), data source with the service URL ending in a slash and odataVersion 4.0, inbound navigation (semantic object, action, title).
- sap.ui5: dependencies (minimum UI5 version = the system's; every library used), models - the default model of the V4 model type with server operation mode, automatic expand and select, and a batch group; the i18n resource model; routing with asynchronous views.
- Content security: no inline scripts, no eval; component implements asynchronous content creation.

## 4. OData V4 model in code (freestyle)
List and context bindings instead of read calls; changes collected in an update group and sent with submit batch; bound actions and functions executed through an operation binding; errors read from the message model; refresh of a binding after an action that changes other entities when no side effect is declared.

## 5. Tests
Fiori elements: the generated OPA journeys (list opens, object opens, save) kept green. Freestyle: QUnit for formatters and controller logic, OPA5 for the main journey. A change of a critical flow adds or adjusts a journey.

## 6. Not verified (check on the system before relying on it)
Annotation behaviour on UI5 versions other than 1.120; Fiori elements V2 specifics on ECC; analytical list page on V4 for releases after 2023; launchpad spaces and pages tools by release.
