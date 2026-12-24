# PP - planning, production orders, confirmations

## Recurring incident types
- MRP not planning (MRP type, planning file, MD01N)
- BOM/routing not exploded
- Order release blocked (missing parts, status)
- Confirmation errors (CO11N), COGI backlog
- Backflush failures
- Settlement / variance
- Capacity issues
- Batch determination

## First checks (transactions)
MD04, MD01N, CO03, COGI, COOIS, CS03, CA03, CR03

## Tables
AFKO, AFPO, RESB, PLAF, MDKP (legacy)

## CDS views
I_ManufacturingOrder, I_PlannedOrder

## Released APIs to check (verify)
API_PRODUCTION_ORDER_2_SRV, API_PROD_ORDER_CONFIRMATION_2_SRV, API_PLANNED_ORDERS, API_BILL_OF_MATERIAL_SRV

## ECC / S/4 / notes
MRP Live (MD01N) is the S/4 default; classic MD01 is legacy.

## Sources
- https://learning.sap.com/learning-journeys/exploring-business-processes-in-sap-s-4hana-production-planning
