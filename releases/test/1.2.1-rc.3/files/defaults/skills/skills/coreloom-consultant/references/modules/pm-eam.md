# PM / EAM - plant maintenance

## Recurring incident types
- Maintenance plan not calling orders (IP30 / scheduling)
- Order not releasable
- Settlement errors
- Notification/order status issues
- Measuring points
- Equipment install/dismantle
- Costs not flowing
- Mobile sync

## First checks (transactions)
IW33, IW23, IP10, IP30, IW39, IK11, IE03, IL03

## Tables
AUFK, AFIH, QMEL, EQUI, IFLOT, MPLA, MHIS

## CDS views
I_MaintenanceOrder, I_MaintenanceNotification

## Released APIs to check (verify)
API_MAINTENANCEORDER, API_MAINTNOTIFICATION, API_EQUIPMENT, API_FUNCTIONALLOCATION (verify)

## Sources
- https://learning.sap.com/courses/insights-into-selected-logistics-innovations-in-sap-s-4hana/sap-s-4hana-supply-chain-reactive-maintenance-in-eam_LE_113a5546-3c22-410d-b2d0-b46dcbb9148b
