# Integration - CPI, IDoc, OData

## Recurring incident types
- IDoc status 51/56/29
- Partner profile missing
- CPI message failed (mapping, auth, certificate expiry)
- OData service not activated / 403
- Queue blocked (SMQ1/SMQ2/SBGRFCMON)
- Destination errors

## First checks (transactions)
WE02, BD87, WE20, WE19, /IWFND/MAINT_SERVICE, /IWFND/ERROR_LOG, /IWBEP/ERROR_LOG, SM59, SOAMANAGER, SRT_MONI, CPI Monitor > Message Processing

## ECC / S/4 / notes
Technology choice uses the integration note 3690029 levels (RAP/OData V4 A; SEGW B; IDoc via HTTPS B; IDoc via RFC C; BAPI via RFC B; flat file, SFTP, FTP D). CPI deploy: dev/quality tenants only.

## Sources
- https://support.sap.com/en/alm/sap-cloud-alm/operations/expert-portal/integration-monitoring/calm-cpi.html
- https://learning.sap.com/courses/administering-sap-integration-suite/other-monitoring-options
