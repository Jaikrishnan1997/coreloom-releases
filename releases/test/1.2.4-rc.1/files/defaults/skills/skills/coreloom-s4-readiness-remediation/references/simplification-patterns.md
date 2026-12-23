# Patterns that close common S/4HANA readiness findings (reference of coreloom-s4-readiness-remediation)

Source: dozimple-labs/sap-skills@600a8fd skills/s4hana-atc-remediation/references: patterns.md (Apache-2.0), community, not SAP-verified; material number section added from SAP's simplification documentation (doc). Always confirm the note text on the system: notes are updated and releases differ. Measurements below are aggregates run through Coreloom's read tools; never row values.

## 1. Amount field length extension (AFLE, note 2610650)
- The dictionary lengths of extended amount fields (for example the local-currency amount) grow to 23 digits on S/4HANA 1809+; whether extended values are really used depends on the AFLE switch in customizing - code must cope with the wider type either way.
- `TYPE p LENGTH n` counts bytes: digits = 2 x n - 1. LENGTH 9 = 17 digits; the extended amount needs LENGTH 12 (23 digits).
- Fix a narrow local variable with an anonymous `TYPE p LENGTH 12 DECIMALS 2` rather than `TYPE <amount data element>` when the variable feeds public types (typing with the data element spreads its identity to consumers and may create new findings there). Inside one method either works.
- Widen every link of the assignment chain; `CONV <type>( )` on a value that already has the type is a "redundant conversion" finding and fixes nothing.
- WRITE TO / formatted output: the extended amount formats to 30 characters. Local text target: widen to 30 and the variables it is concatenated into. A field of a structure that defines a shared file layout: do not widen; pseudo comment `CI_FLDEXT_OK[2610650]` with the interface as evidence.
- Printed lists have a LINE-SIZE: widening columns can push the list over it - measure and decide with the business owner.
- "Move length conflict" into an own table field: measure MAX of the field against its ceiling first; widening means a table conversion in every system.
- Own amount data element: change its domain to SAP's extended amount domain (AFLE13D2O16N_TO_23D2O30N [check on the system]) instead of redefining it.
  Where-used first: if every user is a structure, one change closes many findings without conversion; tables with data need a conversion (`coreloom-activation/references/ddic-change-planner.md`), verified afterwards by the active length and the row count.

## 2. Material number length (note 2215424 and related [check on the system])
- MATNR is CHAR 40 in the dictionary on S/4HANA; the long material number is only used when the extension is switched on in customizing, but code must not assume 18.
- Findings: variables typed `c LENGTH 18`, offset / length access on material numbers, concatenations into fixed-width keys, own table fields of length 18, file layouts.
- Fix: type with the material data element; for file and IDoc layouts keep the agreed width and handle conversion explicitly; BAPIs and IDocs carry separate long fields (`*_LONG`, `*_EXTERNAL` [check on the system per interface]) - fill the one the interface documents.
- Offset access on a structure containing MATNR shifts every later field: search for `+off(len)` on such structures (`coreloom-transport-risk` check 6).

## 3. SD document category VBTYP (note 2198647)
| Field | Data element on S/4HANA | Old declaration |
|---|---|---|
| VBAK-VBTYP | VBTYPL (CHAR 4) | TYPE vbtyp (CHAR 1) |
| VBFA-VBTYP_N | VBTYPL_N (CHAR 4) | TYPE vbtyp |
| VBFA-VBTYP_V | VBTYPL_V (CHAR 4) | TYPE vbtyp |
- Retype constants and variables; the values are the same (check the domain fixed values), so selections do not change. Retyping repairs; the pseudo comment only hides.
- Status tables VBUK / VBUP: header and item status fields moved into the document tables (for sales documents VBAK / VBAP status fields). Move reads to the document tables; plan it, it is debt, not an emergency unless the read returns nothing on the target [check on the system per document type].

## 4. Pricing conditions KONV (note 2220005)
- After conversion the condition data is in PRCD_ELEMENTS; KONV is empty, so unmigrated reads and inner joins with KONV return nothing - without an error.
- Values in PRCD_ELEMENTS are not in the classic stored format (field lengths and the scaling of rates differ [check on the system]); code that expects classic values reads the compatibility view V_KONV, which returns them in the classic format.
- Name the fields the program uses; do not SELECT * into a table typed like KONV (some field types differ; activation fails). V_KONV needs strict ABAP SQL syntax (escaped host variables, comma-separated list).

## 5. Material documents MKPF / MSEG (note 2206980 [check on the system])
- Data lives in MATDOC; reads on MKPF / MSEG are redirected to compatibility views and still work but are slower; writes to them are not allowed.
- Aggregated stock tables are calculated from MATDOC through compatibility views: avoid reading them in loops; for new code use the released material document / stock views (`coreloom-cloud-migration` successors).

## 6. BSEG and ACDOCA (note 2431747 [check on the system])
- BSEG stays supported; migrating to ACDOCA is optional and has a trap: ACDOCA has one line per ledger. A set selection without a ledger filter returns more lines and inflated amounts, without an error.
- Decision: field not in ACDOCA (check the definition) -> no migration. Single read by full key of a ledger-independent field -> safe. Single read of an amount -> filter the leading ledger (read its name from customizing; 0L is only the default). Table reads, FOR ALL ENTRIES, SUM -> do not migrate, or make the ledger filter mandatory and compare totals before and after on test data.
- Count ledgers per company code (aggregate) before deciding.

## 7. Credit management KNKK to FSCM (note 2227014)
- KNKK may still hold rows after conversion but is no longer maintained; code reading it drifts from the real limits.
- Read the FSCM credit segment data (UKMBP_CMS_SGM: partner, credit segment, credit limit). Map customer to business partner through the CVI link (customer link table -> partner GUID -> partner number), never `partner = customer number`.
- Compare counts of differing limits (aggregate) before switching; own credit fields (appends) are migrated as data, not only as structure.

## 8. Long amount fields in BAPIs and removed range types
- `*_LONG` amount fields (note 2628704, BAPI adaptations note 2438131 [check on the system]): follow the value to its final consumer before switching. A long value passed through untyped FORM parameters into a classic-width typed parameter compiles and dumps at runtime (CALL_FUNCTION_CONFLICT_LENG); neither syntax check nor ATC sees it.
  If the last consumer is classic width, the change is a rewrite, and the pseudo comment with that evidence may be the right call.
- Removed range table types without successor (for example FIP_*_RANGE, note 2368747 [check on the system]): replace with an equivalent range table type identical field by field (SIGN, OPTION, LOW, HIGH: same type and length - compare the definitions); in local data `TYPE RANGE OF` is enough. An identical layout changes nothing for RFC callers.

## 9. Closing checklist
- [ ] the note of each finding read; deciding step recorded
- [ ] whole object set re-checked with the same readiness variant: priority 1-2 = 0
- [ ] every widened chain followed to its end (lists, files, interfaces)
- [ ] selection or join semantics changed -> results compared on test data
- [ ] DDIC widening of own tables planned as a conversion, approved by a person
- [ ] pseudo comments only with evidence and approval, one per statement
