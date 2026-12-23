# Forms: technology choice, driver calls, PDF / mail / merge, output management (reference of coreloom-forms)

Status: call patterns are standard SAP interfaces used in the owner's drivers on S/4HANA 2023 (proven as patterns; parameter names are read from the system's signature card before use).
Statements about output management, the document service and limits come from the owner's reading of SAP notes and SAP for Me in November 2026 (doc; note numbers given so a person can re-read them) - not checked by Coreloom. ECC: Smart Forms, SAPscript and Adobe forms with NAST only.

## 1. Pick the technology first
| Target | New form | Change of an existing form |
|---|---|---|
| S/4HANA on-premise, application already on the newer output management | copy SAP's Adobe form with its data provider; own output type; determination rule above the standard rule | change the copy |
| S/4HANA or ECC, application on NAST (condition technique) or another classic framework | Adobe form with a driver registered for the output type - Smart Form where no document service exists and the client declines one (say so in the proposal) | in place, same technology |
| existing Smart Form or SAPscript | - | change without altering the layout; convert only when asked or when an Adobe-only feature is needed (`adobe-conversion.md`) |
| fillable PDF | Adobe interactive form; licence for interactive use is checked by the client | - |
| Public Cloud | Adobe only: copy the delivered template in the form-template app, edit the layout file in the Adobe designer, extra fields through custom fields / data-source extension, assign in output parameter determination | the same - never a Smart Form. Coreloom delivers a specification; a key user does it |
| BTP ABAP / cloud-language code | the forms service API with a template store and a data service (section 6) | - |
Never a new SAPscript form. Smart Forms and SAPscript stay supported; SAP's recommended technology in S/4HANA is the Adobe form (fragment-based under output management).

## 2. Output management facts (doc: notes 2228611, 2294198, 2791338, 3097507)
- The newer output management is switched on per application object (all purchase orders, not per document type). A document keeps the framework it was created with; old documents stay on NAST. SAP recommends coexistence, not conversion.
- On-premise and private cloud it is optional and NAST stays supported; in Public Cloud it is mandatory.
- Building blocks: output type, channels (printer, e-mail, XML / EDI), determination by decision tables (output type, receiver, channel, printer, e-mail settings, form template, relevance - an empty condition matches), a master template (logo, header, footer) plus a content form. Prerequisites: background RFC configured, a document service, content storage.
- Form kinds it accepts: fragment-based PDF forms (the default), PDF forms without fragments, and Smart Forms / SAPscript for applications that used NAST.
- A classic form called from it must obey: entry routine with return code and screen flag; output ONLY to a new spool request whose title is the output item's id; exactly one document per spool request; no dialog, no message of type A / E / W / I; no refresh of the application's buffers. Breaking one gives "spool request could not be found" or a rendering error on preview.
- Stored documents use the low-level content repository: object-services attachments and archive-link functions are not available for them.
Determination, output types and channel settings are customizing: a runbook for a consultant (`coreloom-consultant`), not part of the form plan.

## 3. Calling a Smart Form
```abap
DATA lv_fm TYPE rs38l_fnam.
CALL FUNCTION 'SSF_FUNCTION_MODULE_NAME'
  EXPORTING  formname           = 'ZXX_INVOICE'
  IMPORTING  fm_name            = lv_fm
  EXCEPTIONS no_form            = 1
             no_function_module = 2
             OTHERS             = 3.
IF sy-subrc <> 0.
  RAISE EXCEPTION TYPE zcx_xx_output USING MESSAGE.
ENDIF.

DATA(ls_control) = VALUE ssfctrlop( no_dialog = abap_true
                                    getotf    = iv_as_pdf
                                    langu     = iv_language
                                    preview   = iv_preview ).
DATA(ls_options) = VALUE ssfcompop( tddest  = iv_printer
                                    tdnewid = abap_true
                                    tdimmed = iv_print_now ).
DATA ls_job TYPE ssfcrescl.
CALL FUNCTION lv_fm
  EXPORTING  control_parameters = ls_control
             output_options     = ls_options
             user_settings      = space
             is_data            = is_form_data
  IMPORTING  job_output_info    = ls_job
  EXCEPTIONS formatting_error   = 1
             internal_error     = 2
             send_error         = 3
             user_canceled      = 4
             OTHERS             = 5.
IF sy-subrc <> 0.
  RAISE EXCEPTION TYPE zcx_xx_output USING MESSAGE.
ENDIF.
```
- Never the generated module name as a literal - it differs per system.
- PDF: request the OTF, convert it with the OTF conversion module (format PDF). Several documents in one spool request: the no-open / no-close flags across calls.
- Under NAST: take printer and archive settings from the output record, return the return code to the framework, write the processing log.

## 4. Calling an Adobe form
```abap
DATA lv_fm TYPE funcname.
TRY.
    CALL FUNCTION 'FP_FUNCTION_MODULE_NAME'
      EXPORTING i_name     = 'ZXX_INVOICE_AF'
      IMPORTING e_funcname = lv_fm.
  CATCH cx_fp_api INTO DATA(lx_name).
    RAISE EXCEPTION NEW zcx_xx_output( previous = lx_name ).
ENDTRY.

DATA(ls_output) = VALUE sfpoutputparams( nodialog = abap_true
                                         dest     = iv_printer
                                         getpdf   = iv_as_pdf
                                         preview  = iv_preview
                                         reqnew   = abap_true ).
CALL FUNCTION 'FP_JOB_OPEN'
  CHANGING   ie_outputparams = ls_output
  EXCEPTIONS cancel          = 1
             usage_error     = 2
             system_error    = 3
             internal_error  = 4
             OTHERS          = 5.
IF sy-subrc <> 0.
  RAISE EXCEPTION TYPE zcx_xx_output USING MESSAGE.
ENDIF.

DATA(ls_docparams) = VALUE sfpdocparams( langu = iv_language country = iv_country ).
DATA ls_result TYPE fpformoutput.
CALL FUNCTION lv_fm
  EXPORTING  /1bcdwb/docparams  = ls_docparams
             is_data            = is_form_data
  IMPORTING  /1bcdwb/formoutput = ls_result
  EXCEPTIONS usage_error        = 1
             system_error       = 2
             internal_error     = 3
             OTHERS             = 4.
DATA(lv_form_rc) = sy-subrc.

CALL FUNCTION 'FP_JOB_CLOSE'
  EXCEPTIONS usage_error    = 1
             system_error   = 2
             internal_error = 3
             OTHERS         = 4.
IF lv_form_rc <> 0 OR sy-subrc <> 0.
  RAISE EXCEPTION TYPE zcx_xx_output USING MESSAGE.
ENDIF.
```
- The job is closed on every path, also after a failed form call (the return code is stored first). The document service's last error text is read with its own module when a form call fails.
- Locale comes from the document parameters (language, country): the user's date and decimal format is ignored by Adobe forms.
- Many documents into one PDF: one job in bundling mode, the form called per document, then the merged PDF read after the close - or the spool PDF merge class. Not in parallel with the cloud forms service.
- Tagged (accessible) PDFs only when required: untagged output is faster.
- One interface per document type, one deep dictionary structure - not dozens of loose parameters. The dictionary-based interface for own drivers; the Smart-Forms-compatible interface only for migrated forms.

## 5. PDF to the user, e-mail, where to commit
- E-mail from a classic driver: the business communication service classes (document, attachment of type PDF, recipient, send) and ONE commit at the end of the program. Never from a RAP handler or an update task - use the background processing framework in the save phase, or the e-mail channel of output management.
- PDF in a Fiori app: an action or function result, or an element with large-object semantics streamed by OData V4; classic Gateway: a media entity. Never the GUI front-end services outside SAP GUI or in background.
- Every call with EXCEPTIONS is followed by a return-code evaluation (`coreloom-abap-coding`); the driver raises its own exception and never continues after a failed open or name lookup.

## 6. Cloud-language forms (BTP ABAP, Public Cloud developer extensibility; class names are doc - verify each as released on the system)
Data from views exposed by a service definition through the form data provider services (keys, data XML, schema for the designer); template in the forms service's template store (templates uploaded in the key-user app are not readable from developer code); rendering through the document-service utility;
printing through a print-queue item, which runs in background only - trigger it from the save phase through the background processing framework, never in the interaction phase.

## 7. Document service: what is infrastructure, not form (doc: notes 2219598, 3405322, 944221)
- Either a local document service or the forms service on BTP (SAP's recommendation for on-premise and private cloud). "Document service not reachable" is a basis incident: report it with the connection test's result, do not change the form.
- The cloud forms service: no parallel rendering, a low request rate per sub-account, size limits for data and template. Design mass output as sequential packets with small data (only bound fields) and compressed graphics.
- Very large documents hit page limits (about a thousand pages): split and merge, untagged, small graphics.
- A trace level on the output parameters collects the service's trace for a failing form.

## 8. Closing checklist
- [ ] technology chosen from section 1 and named in the plan; no new SAPscript
- [ ] driver: name lookup, no literal generated name, every return code handled, job closed on every path
- [ ] one typed interface structure; data and calculations in the driver / data provider, none in the form
- [ ] e-mail and commit only at the end of a classic program, or through the save phase / output channel
- [ ] classic form under output management meets the five rules of section 2
- [ ] determination, output type and printer are a consultant runbook; infrastructure errors reported as such
