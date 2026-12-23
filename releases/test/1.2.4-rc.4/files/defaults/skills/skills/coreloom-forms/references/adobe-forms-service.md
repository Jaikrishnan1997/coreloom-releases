# Adobe forms (SFP) and SAP Forms service by Adobe (reference of coreloom-forms)

Status: restated in own words from SAP Help Portal "SAP Interactive Forms by Adobe" (NetWeaver 7.0 SPS41) and "SAP Forms service by Adobe" (multi-cloud), read 29 Nov 2026; unproven live. "old (NW 7.0)" = historical; "check" = confirm on the system. Call code and service limits: `calls-and-output.md`; conversion: `adobe-conversion.md`; scripting: `forms-legacy-lessons.md`.

## 1. Form objects and interface
- Interface (R3TR SFPI) and form (R3TR SFPF: context, layout, properties) are separate; one interface can feed several forms; activate the interface first. SFP or SE80 "Form Object".
- Interface types: Dictionary-based (own drivers); Smart Forms-compatible (migrated forms, old driver unchanged, SFSY fields); XML-schema-based (Web Dynpro ABAP; data in import /1BCDWB/DOCXML, XSTRING).
- Fixed parameters: import /1BCDWB/DOCPARAMS (SFPDOCPARAMS), export /1BCDWB/FORMOUTPUT (FPFORMOUTPUT). No CHANGING parameters; dictionary types only.
- Trap: an interface parameter the caller does not supply dumps; extra caller parameters are ignored, order does not matter.
- System fields (read-only): SFPSY-DATE, -TIME, -USERNAME, -SUBRC (READ TABLE result of a single-record node).
- SAP allows data collection in initialization code; Coreloom keeps it in the driver / data provider (SKILL.md section 5). Amount and currency in different structures: declare value field, reference field and type in global definitions.

## 2. Context: nodes, texts, graphics
| Node | Rule |
|---|---|
| table / loop | WHERE, from / to row; control levels need sorted data, none on fields of a nested structure |
| single record | by row number or key; binary search only on sorted data |
| condition, alternative | false skips all subnodes at run time; the active flag is design time only |
| generated nodes | only deactivated; after an interface change: Update |
| text | text module (SMARTFORMS, translatable) before include text (SO10, ID ST); dynamic text: table type TSFTEXT |
| graphic | reference (URL that ADS must reach) or content (STRING Base64 / XSTRING plus MIME type) bound to an image field |
- Texts lose outline / page-protection paragraphs, barcode formats, system fields, links; include texts also SAPscript styles (notes 894389, 863893).
- Set "No error if text not available", else one missing text stops the whole print.
- MIME repository for ADS: anonymous /sap/bc/fp with ADS_AGENT plus S_DEVELOP activity 03 for SMIM, or "Dest:FP_ICF_DATA_<SID>//<MIME path>" (old (NW 7.0), check on the Forms service). A logo as XSTRING from the driver is the portable choice (check).

## 3. Layout and checks
- Layout type Standard for print and offline interactive; xACF / ZCI only for Web Dynpro (old (NW 7.0)); a wrong type gives runtime errors.
- Check order: interface (Ctrl+F2), form (broken interface links), activation, layout check (warnings: unbound fields either side), Designer preview (no ADS, no data: may differ), test F8 (real ADS run).
- FP_FIELD_LIST returns the fields the form really uses (TFPFIELDS): select only those in mass printing.

## 4. SFPOUTPUTPARAMS / SFPDOCPARAMS / FPFORMOUTPUT
An interface change forces a driver change, a layout change does not. A Smart Forms-compatible form is called like a Smart Form.
| Field | Values and traps |
|---|---|
| GETPDF | X: PDF to the program and NO spool request (to print too: second call with GETPDF blank); M: bundled return |
| DEST | initial or * = user's printer; none in background = runtime error: always set DEST and NODIALOG |
| NOPREVIEW, NOPRINT, NOARCHIV, IMMEXIT | dialog flags, printer only (NOARCHIV / NOARCHIVE: check) |
| ADSTRLEVEL | 01-10 trace detail |
| JOB_PROFILE | XML job profile configured on ADS |
| BUMODE | M bundle, - off, blank = FPCONNECT-MBATCHING |
| PDFTAGGED | X tagged, - untagged (faster; check accessibility duty), blank = tagged for archive / return |
| PDFCHANGESRESTRICTED | blank all, A pages, F fill / sign, N plus comments, X none; fixed once rendered (also spelled FPCHANGESRESTRICTED: check) |
| ARCMODE | 1 print, 2 archive, 3 both; needs a DARATAB entry; set it yourself when archiving without dialog |
| XFP, XFPOUTPUTDEV, XFPTYPE | form data as XML for other apps, device of type XFP (names: check) |
- SFPDOCPARAMS: LANGU, REPLANGU1-3 (fallbacks), COUNTRY, FILLABLE (X with usage rights), DYNAMIC, DARATAB.
- FPFORMOUTPUT: PDF, PDL, PAGES, LANGU. A PDF exists only when asked (GETPDF, archive, preview).

## 5. Several forms, bundling, PDF return
- One spool request: one FP_JOB_OPEN, per form name lookup plus call, one FP_JOB_CLOSE.
- Bundling (many small documents): FPCONNECT-MBATCHING = X or BUMODE M; off for preview, XFP and device type PDF1. Distributed ADS: ADS_AGENT with role SAP_BC_FPADS_ICF.
- Bundled PDF: GETPDF = M (non-interactive, not with GETPDL), then FP_GET_PDF_TABLE after the last call and after FP_JOB_CLOSE. Demo FP_CHECK_BATCH_PDF_RETURN.

## 6. Transport and translation
- SFPF and SFPI are cross-client, normal requests ($TMP never travels). Text modules, graphics: `forms-legacy-lessons.md`.
- SE63 worklists SFPF / SFPI; original language = logon language at creation; re-save old layouts in Designer before translating layout texts.

## 7. Troubleshooting on the ABAP side
- FPRUNX001 / 002 / 004: after the failed call FP_GET_LAST_ADS_ERRSTR (cause) and FP_GET_LAST_ADS_TRACE (needs ADSTRLEVEL). Central note 717568 (check current).
- Error PDF (data XML and runtime info attached): SFP Utilities > Settings, "Very Detailed Trace" + "PDF with additional information" or user parameters FPTRACELEVEL=04, FPTRACEFILE, FPSAVEERRORPDF=X, FPERRORPDFFILE - reset afterwards.
- FP_PDF_TEST_00 is Basis-only (SKILL.md section 7).

## 8. Devices, fonts, interactive and signed PDFs
- Print and preview need a PCL / PostScript / ZPL device type with XDC: POST2, HPLJ4, HP9500, PDF1, AZPL203, AZPL300. SAPWIN / SWIN do not work.
- Paper tray in the XDC (note 766410, check); duplex by XDC, job profile (note 886572) or Designer.
- Missing glyphs: table FPFONTREPL (form or *, language, source, target font); font installed on ADS; LANGU passed.
- Fillable in Reader: Reader Rights credential on ADS plus FILLABLE = X (licence note 750784, old (NW 7.0)).
- Signing a certified form needs allowed changes FormFields; never certify / sign dynamic PDFs.

## 9. Forms service by Adobe: plans and limits
- SAP-run ADS behind the same ABAP interface: drivers and repository templates keep working, only configuration changes. The template store is for REST callers.
- Plan free: 6 months, 100 requests per month per global account, watermark; standard for production, no way back to free.
- No parallel calls, HSM credentials or Web Dynpro Java. From 5 requests per second per subaccount: HTTP 429 (notes 1033661, 3405322).
- ABAP: NW 7.50 SP24+, S/4HANA 1809 SP8+, 1909 SP6+, 2020 SP4+, 2021 and higher, BTP ABAP environment. One subaccount per ABAP system; XDC / XCI uploaded per region.

## 10. Subscription, instances, roles
1. Subscribe "Forms Service by Adobe", plan default (every use case, also the UIs).
2. ABAP: instance "Forms Service by Adobe" (service ads, plan standard / free) and a key: clientid, clientsecret, url, uri - treat as secrets.
3. REST: instance "Forms Service by Adobe API" (service adsrestapi), key or binding in the same space.
4. Role collection with ADSAdmin (configuration tool) and TemplateStoreAdmin.
5. Template store repository: create it yourself (endpoint or first UI start).
- Instance parameter readOnly (blocks store API writes) cannot be undone.
- From on-premise ADS: upload fonts, XDC, XCI, credentials, job profiles; never ReaderRights; re-register aliases.

## 11. Connect S/4HANA on-premise (in order)
1. STRUST: DigiCert Global Root G2, G3 and TLS RSA4096 Root G5 into SSL client Anonymous and SSL client Standard (own PSE: note 3212296; root change: note 3327214).
2. OA2C_CONFIG, per client: profile ADS_OAUTH2_PROFILE, key's client id and secret, uaa /oauth/authorization and /oauth/token, client credentials; server without the https prefix; same name in every client.
3. mTLS (SAP_BASIS 753 SP09 / 754 SP07 / 755 SP05 / 756; lower with note 3165224): no secret, token endpoint from uaa.certurl, client-certificate authentication; a managed x509 key lasts 7 days.
4. SOAMANAGER logical port for CO_FP_ADS_CONNECT, manual, URL = uri + /AdobeDocumentServicesSec/Config; client-dependent; ping warning is normal; beats an older SM59 ADS. Or (2021+) SM59 ADS type G, 443, same path prefix, OAuth profile, SSL; HTTP 500 on test is fine.
5. Callback: ICF /sap/bc/fp (templates) and /sap/bc/fpads (bundling data) active; user ADS_AGENT.
6. Cloud Connector: virtual host (A-Z 0-9 - . only, note 2569471); resources /sap/bc/fp/ and /sap/bc/fpads/ with all sub-paths; no principal propagation (HTTPS: technical user propagation).
7. BTP destination exactly FP_ICF_DATA_<SID>: HTTP to virtual host and port, OnPremise, basic with ADS_AGENT; optional property sap-client (else login/system_client).
- Fallback: S/4HANA 2025+, 2023 / 2022 with note 3630628 (and 3791351); logical ports only; second subaccount in another region with the same fonts / XDC / profiles. SOMU_SUPPORT > Maintain ADS Connections: primary Activated, fallback Activated + Synchronized.
- Report FP_ADS_CF_CONNECTION_SETUP creates ports ADS_CF_P / ADS_CF_F, OAuth ADS_OAUTH_CONF_P / _F and PSEs; trap: fallback stays "Activated but Not Synchronized" - set it by hand. Switches logged in SM21 (FP1, FP2).

## 12. BTP ABAP environment
Communication system: key host, 443, uaa /oauth/authorization and /oauth/token, outbound user clientid / clientsecret. Arrangement SAP_COM_0503, outbound service Adobe Document Service, path /AdobeDocumentServicesSec/Config?style=document. Check Connection 405 Method Not Allowed is normal.

## 13. REST API and template store
- OAuth access: client credentials at the uaa url + /oauth/token; scopes ADS.Caller, TemplateStore.Caller; renew. MTA destination OAuth2ClientCredentials: append "?grant_type=client_credentials" to the token URL literally.
- POST /v1/adsRender/pdf with Base64 xdpTemplate + xmlData (formType, formLocale, taggedPdf, embedFont, includePageCount); /v1/adsRender/pdfa, /v1/adsRender/zpl and other PDLs.
- PDF: /v1/pdf/adsSet/attachment, /v1/pdf/adsSet/signature (field present, credential uploaded), /v1/pdf/adsGet/data, signatures; names misspelt in docs: verify in uri + /swagger-ui.html (also the "is it up" test).
- Store: form (name up to 30 chars) holds one versioned template per language and one schema; deleting the form deletes all. Render with templateSource=storageName, xdpTemplate "<form>/<template>". 25 MB per file, 1 GB per zone.
- HTTP 401 token / scope, 409 store conflict, 429 rate, 500 ADS error (read traceString).

## 14. Configuration tool, document security, debugging
- One custom_xfa.xci (exact name); render template / data at most 20 MB.
- Error PDFs only when the support-files size is above 0 MB (default 0, max 10); they hold business data: encrypt, delete.
- Credential aliases ServerSignature, DocumentCertification (never ReaderRights); an anchor without a tick trusts nothing; CRL URL = certificate's CRLdp.
- Debug: ABAP ADSTRLEVEL plus support-file error PDFs; REST TraceLevel=2 gives traceString, a failed render returns errorPDF: open its xdp and xml in Designer. Components BC-SRV-FP-CF (API), BC-SRV-FP (rendering).

## 15. Closing checklist
- [ ] interface parameters all supplied; DEST and NODIALOG set for background; ARCMODE / DARATAB for archiving
- [ ] bundled PDF read with FP_GET_PDF_TABLE after FP_JOB_CLOSE; no bundling with preview or GETPDL
- [ ] SFPF, SFPI, translations, text modules and graphics in the same request
- [ ] Forms service: STRUST, OA2C_CONFIG, logical port or SM59, FP_ICF_DATA_<SID> with ADS_AGENT, per client
- [ ] errors analysed with FP_GET_LAST_ADS_ERRSTR / trace / error PDF before touching the layout
