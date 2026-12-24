# SD - order to cash, pricing, billing, output

## Recurring incident types
- Pricing condition not found (access sequence/record)
- Incompleteness log
- Credit block
- ATP / availability failures
- Delivery not created (VL10)
- Goods issue fails
- Billing due list empty / split
- Billing not posted to accounting (VFX3)
- Output not triggered or printed
- Copy-control issues
- Tax determination
- Partner determination

## First checks (transactions)
VA03 (Environment > Analysis), pricing analysis, V/LD, VK13, VOV8, VTFL/VTFA, VF04, VFX3, OPD / BRF+, SP01

## Tables
VBAK, VBAP, VBEP, LIKP, LIPS, VBRK, VBRP, PRCD_ELEMENTS (replaces KONV), NAST (legacy output), APOC_D_OR_ROOT (new output management)

## CDS views
I_SalesDocumentItem, I_BillingDocumentItem, I_DeliveryDocumentItem

## Released APIs to check (verify)
API_SALES_ORDER_SRV, API_OUTBOUND_DELIVERY_SRV, API_BILLING_DOCUMENT_SRV, API_SLSPRICINGCONDITIONRECORD_SRV, API_CREDIT_MANAGEMENT_ACCOUNT

## ECC / S/4 / notes
ECC: KONV pricing table, NAST output; S/4: new output management (BRF+) possible alongside NAST. Credit management is FSCM (UKM) in S/4.

## Sources
- https://training.sap.com/course/S4620
