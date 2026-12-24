# FI - GL, AP/AR, asset accounting, bank, GST India

## Recurring incident types
- Posting period closed
- Document balance not zero / split error
- F110 payment run excludes items (blocks, method, house bank)
- Dunning issues
- Bank statement not clearing (FEBAN rules)
- Depreciation run errors (AFAB)
- AuC settlement
- Foreign currency valuation
- Intercompany out of balance
- GST tax code or HSN/SAC missing; GSTIN / place of supply wrong
- E-invoice IRN / e-way bill failure
- TDS (withholding tax)

## First checks (transactions)
FB03, FAGLL03H, FBL1H/FBL5H, OB52, F110 logs, FEBAN/FF_5, AW01N, AFAB, AJAB/FAGLGVTR, FTXP, OBYZ, GGB0/GGB1

## Tables
ACDOCA (universal journal), BKPF, BSEG, FAAT_DOC_IT, ANLA, FEBKO, FEBEP, J_1IG* (verify)

## CDS views
I_JournalEntryItem, I_OperationalAcctgDocItem, I_FixedAsset

## Released APIs to check (verify)
Journal entry SOAP (JournalEntryCreateRequestConfirmation_In), API_OPLACCTGDOCITEMCUBE_SRV, fixed-asset APIs, API_BUSINESS_PARTNER

## ECC / S/4 / notes
ECC: GL totals in GLT0/FAGLFLEXT, line items BSIS/BSAS; S/4 reads ACDOCA. No free official GST source found: use KBAs behind S-user and the client's configuration.

## Sources
- https://learning.sap.com/courses/configuring-asset-accounting-in-sap-s4hana
- https://learning.sap.com/courses/detailing-sap-cash-application-and-processing-rules-for-bank-statements/examining-posting-and-clearing-options-1
