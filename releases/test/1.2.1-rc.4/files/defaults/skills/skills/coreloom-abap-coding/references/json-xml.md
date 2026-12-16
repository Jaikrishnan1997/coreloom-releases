# JSON and XML in ABAP (reference of coreloom-abap-coding)

Status: release rows and mapping rules are from the ABAP keyword documentation as read by the owner (doc); the gotchas and the Simple Transformation pattern are proven on S/4HANA 2023 in his interfaces. Class and option availability on other releases: unverified - check the class on the system. Integration design (protocol, retries, partner behaviour): `coreloom-integration`.

## 1. What exists where
| Feature | 2023 (7.58) | 2021 (7.56) | ECC 7.40 / 7.50 |
|---|---|---|---|
| JSON through the sXML JSON reader / writer, the identity transformation with a JSON writer, Simple Transformations with JSON-XML literals | yes | yes | yes |
| CALL TRANSFORMATION with a JSON source or result addition; name-handling options (camelCase by option); the JSON library classes; the CSV factory | no (newer) | no | no |
| resumable transformation errors | yes | yes | unverified on 7.50 |
| code page conversion class; clean-core iXML factory | yes | yes | older classes |
| UI2 JSON class | present - check its methods on the system; not in SAP's keyword documentation | present | with the UI add-on |
| XCO JSON | unverified | unverified | no |
On 7.58 the only native JSON syntax is: SOURCE XML with a JSON string / xstring / reader, and RESULT XML with an sXML JSON writer. A sample using the JSON additions or the name-handling option is a syntax error here.

## 2. Pick the technique
| Task | Use |
|---|---|
| fixed contract, own member names (camelCase), both directions | Simple Transformation with JSON-XML literals - one source serializes and deserializes, streams, names and types explicit. First choice for every recurring interface |
| ABAP data to JSON for a log or internal use (UPPER-CASE names are fine) | identity transformation into a JSON writer |
| many ad-hoc structures with camelCase | identity transformation plus a rename pass over the sXML nodes (mixed-case functions), with a small exception table for names that do not follow the rule |
| read a few fields from a large or unknown answer | sXML token reader, no ABAP target |
| one-off body built from several sources | sXML JSON writer by hand (escaping is automatic) |
| own XML tag names | Simple Transformation |
| XML to XML, XPath, DOM edits | XSLT or iXML - DOM-based, not for large payloads |
| quick and tolerant mapping where the client already uses it | the UI2 JSON class with a pretty-name mode (it drops unknown members silently) |
Large payloads (thousands of items): Simple Transformation or sXML; send in packets when the receiver limits size.

## 3. JSON-XML in one table (what a transformation sees)
| JSON | JSON-XML element |
|---|---|
| "text" / 12.5 / true / null | str / num / bool / null |
| object / array | object / array |
| member | the value element with a name attribute |
In a Simple Transformation every JSON value is a literal element; the member name is its name attribute; values come from tt:value. A character field with blanks inside a num element, or a value at object level, makes the writer raise its state error.

## 4. Simple Transformation pattern
```xml
<?sap.transform simple?>
<tt:transform xmlns:tt="http://www.sap.com/transformation-templates">
  <tt:root name="PAYLOAD"/>
  <tt:template>
    <object tt:ref=".PAYLOAD">
      <str name="orderId"><tt:value ref="ORDER_ID"/></str>
      <str name="createdAt"><tt:value ref="CREATED_AT" option="format(dateTime)"/></str>
      <array name="items">
        <tt:loop ref="ITEMS">
          <object>
            <str name="material"><tt:value ref="MATNR" option="format(alpha)"/></str>
            <num name="quantity"><tt:value ref="QUANTITY"/></num>
            <bool name="isBlocked"><tt:value ref="BLOCKED" option="format(boolean)"/></bool>
            <tt:cond s-check="not-initial(REMARKS)">
              <str name="remarks"><tt:value ref="REMARKS"/></str>
            </tt:cond>
          </object>
        </tt:loop>
      </array>
    </object>
  </tt:template>
</tt:transform>
```
```abap
DATA(lo_writer) = cl_sxml_string_writer=>create( type = if_sxml=>co_xt_json ).
TRY.
    CALL TRANSFORMATION zxx_st_order SOURCE payload = ls_payload RESULT XML lo_writer.
    DATA(lv_body) = lo_writer->get_output( ).
  CATCH cx_st_match INTO DATA(lx_match).
    RAISE EXCEPTION NEW zcx_xx_interface( previous = lx_match ).
  CATCH cx_transformation_error INTO DATA(lx_transformation).
    RAISE EXCEPTION NEW zcx_xx_interface( previous = lx_transformation ).
  CATCH cx_sxml_error INTO DATA(lx_sxml).
    RAISE EXCEPTION NEW zcx_xx_interface( previous = lx_sxml ).
  CATCH cx_sy_string_size_too_large INTO DATA(lx_size).
    RAISE EXCEPTION NEW zcx_xx_interface( previous = lx_size ).
ENDTRY.
```
Inbound: the same transformation with SOURCE XML and the structure as result.
- Formats on tt:value: boolean, alpha (leading zeros off / on), dateTime for time stamps, ticks for the OData V2 date form, guid, language / currency / unit ISO codes, an amount scaled by its currency.
- Inbound matching is in TEMPLATE ORDER: a reordered or unknown member raises the match error. Members that may come in any order go into tt:group with a frequency per member; noise is skipped with tt:skip; a member that may be null gets a switch with a null case.
- Debugging a match error: copy the JSON through a reader into an XML writer to see the JSON-XML the transformation really receives. Usual causes: member order, case of a name, a number sent as a string, null where an object is expected, an extra wrapper object.

## 5. Identity transformation: what it does and does not
- Names are UPPER CASE on output and must be UPPER CASE on input: camelCase input binds NOTHING and the target stays initial - silently. Only the root name can be given in other case, through a dynamic binding table.
- It cannot rename, never writes null, writes initial values ("" / 0 / the zero date) unless initial components are suppressed - and that option also drops Boolean false.
- Deserializing keeps old values of members missing in the input: always OPTIONS clear = 'all'. The input needs the root wrapper that matches the binding name.
- Value handling: more decimals than the packed target, or a text longer than the target, raise a conversion error (wrapped - read previous) unless the accept options are set; set them only when the loss is acceptable.
- A copy of the identity transformation is not the identity transformation (the JSON special handling is lost).

## 6. Type mapping
| ABAP | JSON |
|---|---|
| integer, packed, decimal float | number; packed keeps all decimals |
| character, string | string; trailing blanks of fixed-length fields dropped |
| NUMC | string with leading zeros |
| date / time | "yyyy-mm-dd" / "hh:mm:ss"; not validated unless typed with the XSD date / time domains |
| UTC long | ISO time stamp with Z |
| packed time stamp | a plain NUMBER unless typed with the XSD date-time domain or formatted in a Simple Transformation |
| ABAP Boolean | the strings "X" and "" - type the field with the XSD Boolean data element (or the boolean format) for real true / false; inbound true / false into a plain one-character field fails |
| binary | base64 |
| structure / table | object in component order / array |
| enumeration | the value's name in upper case |
XSD domains change the representation for both JSON and XML: Boolean, validated date and time, date-time with Z or offset, UUID with hyphens, language / currency / unit as ISO codes.

## 7. Rules
- Names: one mapping decided per interface and done by the technique's own mechanism, never by string replace on the payload.
- Decide per field: leading zeros kept or removed; initial sent, sent as null, or omitted; amount with the document's decimals and the currency beside it; quantity with the EXTERNAL unit code. Inbound, an absent field must not clear data.
- Never build JSON or XML by concatenating values; never escape a transformation's result again.
- Send the writer's output (UTF-8 binary, no byte-order mark) as the HTTP body with the JSON content type; convert to a string only for a log. A string result of an XML transformation carries a byte-order mark.
- Check that the answer IS the expected format before parsing (content type, first character): an HTML error page or CSV from a test endpoint is a common "empty result".
- Not every error is a transformation error: catch the sXML error class, the string-size error and the option error separately; the cause of a transformation error is in its previous exception. Log the message and the first 200 characters of the payload position - not into a message variable.
- A tolerant class that drops unknown members hides contract changes: read partner answers into an own structure that has every field the code relies on.

## 8. Token reading (few fields, any size)
Advance node by node; on an open element remember the name attribute; on a value node take the value for the remembered name; stop at the final node. The reader keeps the previous text on nodes without a value - use the value only on value nodes. Names can repeat at different depths: track the path when they do. XML works the same with element names instead of name attributes.

## 9. Closing checklist
- [ ] no JSON addition, name-handling option or JSON library class on a release that lacks them
- [ ] member names exactly as the contract (case); Booleans real; numbers as numbers unless the contract says strings
- [ ] dates, time stamps, amounts, units, leading zeros decided per field
- [ ] optional members omitted or sent as agreed; false is still sent
- [ ] inbound: clear all; target types absorb the input; order tolerance where the sender may reorder
- [ ] the four exception classes caught, previous kept, payload position logged
- [ ] unit test: a fixed structure serialized and compared with an expected string; one real sample payload round trip
