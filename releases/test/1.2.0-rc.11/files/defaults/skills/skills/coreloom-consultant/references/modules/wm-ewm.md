# WM / EWM - warehouse

## Recurring incident types
- Warehouse task not created
- Putaway/picking strategy fails
- Queue/resource problems
- Delivery not distributed to EWM (qRFC)
- Stock mismatch IM vs EWM
- Handling unit errors
- RF/UI issues
- Wave not released

## First checks (transactions)
/SCWM/MON, /SCWM/PRDO, /SCWM/PRDI, SMQ1/SMQ2, /SCWM/TODLV, /SCWM/RFUI

## Tables
/SCWM/ORDIM_O, /SCWM/ORDIM_C; ECC WM: LTAK, LTAP, LQUA

## CDS views
(verify per client)

## Released APIs to check (verify)
API_WAREHOUSE_ORDER_TASK_2, API_WHSE_PHYSSTOCKPROD (verify)

## ECC / S/4 / notes
Classic WM is deprecated in S/4HANA (compatibility scope): flag it. Embedded vs decentral EWM changes where qRFC checks happen.

## Sources
- https://learning.sap.com/courses/discovering-extended-warehouse-management-with-sap-s-4hana
