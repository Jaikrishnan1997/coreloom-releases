# CO - controlling, product costing, profit centers

## Recurring incident types
- Cost center / WBS missing or locked
- Settlement rule missing (KO88/CJ88)
- Assessment/distribution cycle errors (KSU5/KSV5)
- WIP / variance (KKAX/KKS2)
- Price differences
- Product costing errors (CK11N/CK40N)
- Profit center derivation
- COPA derivation
- Period lock (OKP1)

## First checks (transactions)
KSU5/KSV5, KO88, KKAX, CK11N/CK40N, OKP1, KE30

## Tables
ACDOCA, CSKS, CEPC, COEP (legacy), CKMLCR (material ledger)

## CDS views
I_CostCenter, I_ProfitCenter, I_GLAccountLineItem

## Released APIs to check (verify)
API_COSTCENTER_SRV; profit center API name unconfirmed (verify)

## ECC / S/4 / notes
ECC: COEP/COSS/COSP are the source; S/4 reads ACDOCA.

## Sources
- https://learning.sap.com/courses/outlining-cost-management-and-profitability-analysis/discussing-the-processes-in-management-accounting_ffd7a9ed-f4f6-4e93-a6ec-3324e41b10e6
