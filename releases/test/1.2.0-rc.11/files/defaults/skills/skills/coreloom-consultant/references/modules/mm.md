# MM - procurement, inventory, invoice verification, release strategy

## Recurring incident types
- GR/IR open or mismatch
- PO not released (strategy/classification)
- Invoice blocked on price/quantity variance
- No account determination (OBYC)
- Posting period closed (MMPV/OB52)
- Negative stock / deficit errors
- Source of supply not determined
- Output not sent (BRF+ output management)
- Missing tax code / GST on PO
- MRP not creating requisitions
- Batch / serial errors
- Duplicate invoice check

## First checks (transactions)
ME23N (history), ME2N/ME2M, MB51, MMBE, MIRO/MIR4, MR11, MRBR, ME28/ME29N, CL20N, OMGQ/CL24N, OBYC, MRRL

## Tables
EKKO, EKPO, EKBE, EBAN, MATDOC (S/4), RBKP, RSEG, T16FS, T16FC

## CDS views
I_PurchaseOrderItemAPI01, I_MaterialDocumentItem_2, I_SupplierInvoiceAPI01

## Released APIs to check (verify)
API_PURCHASEORDER_PROCESS_SRV (or V4 PO API), API_PURCHASEREQ_PROCESS_SRV, API_MATERIAL_DOCUMENT_SRV, API_SUPPLIERINVOICE_PROCESS_SRV, API_PRODUCT_SRV, API_BUSINESS_PARTNER

## ECC / S/4 / notes
ECC: MKPF/MSEG instead of MATDOC; vendor master LFA1 vs S/4 business partner (CVI).

## Sources
- https://learning.sap.com/courses/purchasing-in-sap-s-4hana/releasing-purchasing-documents
- https://learning.sap.com/courses/invoice-verification-in-sap-s-4hana/gr-ir-account-maintenance-1
- https://community.sap.com/t5/enterprise-resource-planning-blog-posts-by-sap/troubleshooting-the-new-output-management-in-inventory-management/ba-p/13579200
