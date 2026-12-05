# FOR ALL ENTRIES done right, and what to write instead (reference of coreloom-abap-coding)

Status: 7.58 syntax; the rules are release-independent and the findings they prevent were seen on S/4HANA 2023 (proven). This text: abaplint 2.120.90 at v758 - 0 parser errors; notes only: 4 x "check sy-subrc" after a SELECT into a table (SAP does not ask for it: the methods return the empty table),
1 x "unsecure FAE" (that rule reports every FOR ALL ENTRIES, guard or not). NOT yet activated as written: live proof pending. Classic form for 7.31 / 7.40 below SP05: `template-report-740.md`.
Rules in short: `sql-itab-performance.md` section 3. This file is the worked example.

## 1. Which form
| Situation | Write | Method below |
|---|---|---|
| the driver rows came from a database table you can read in the same statement | one SELECT with a join - no internal table at all | read_for_orders |
| the driver exists only in memory (user input, API result, buffer), release 7.52 or later | the internal table as data source, joined | read_with_join |
| a few distinct values (well under a thousand) | a range and IN | read_with_range |
| the developer asked for FOR ALL ENTRIES, or the release is below 7.52 and the driver is in memory | FOR ALL ENTRIES with all five guards | read_with_fae |
When a requirement names FOR ALL ENTRIES: build it as asked, and say in one line which of the other forms would do the same.

## 2. The four forms (one class so the block can be checked as a whole)
<!-- file: zcl_xx_vendor_names.clas -->
```abap
CLASS zcl_xx_vendor_names DEFINITION PUBLIC FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    TYPES: BEGIN OF ty_key,
             lifnr TYPE lfa1-lifnr,
           END OF ty_key,
           tt_key TYPE STANDARD TABLE OF ty_key WITH EMPTY KEY,
           BEGIN OF ty_name,
             lifnr TYPE lfa1-lifnr,
             name1 TYPE lfa1-name1,
           END OF ty_name,
           tt_name        TYPE SORTED TABLE OF ty_name WITH UNIQUE KEY lifnr,
           tt_ebeln_range TYPE RANGE OF ekko-ebeln.
    METHODS read_with_fae
      IMPORTING it_keys         TYPE tt_key
      RETURNING VALUE(rt_names) TYPE tt_name.
    METHODS read_with_join
      IMPORTING it_keys         TYPE tt_key
      RETURNING VALUE(rt_names) TYPE tt_name.
    METHODS read_with_range
      IMPORTING it_keys         TYPE tt_key
      RETURNING VALUE(rt_names) TYPE tt_name.
    METHODS read_for_orders
      IMPORTING it_ebeln        TYPE tt_ebeln_range
      RETURNING VALUE(rt_names) TYPE tt_name.
  PRIVATE SECTION.
    CONSTANTS c_sign_include TYPE ddsign VALUE 'I'.
    CONSTANTS c_option_equal TYPE ddoption VALUE 'EQ'.
    CONSTANTS c_max_range    TYPE i VALUE 500.
ENDCLASS.

CLASS zcl_xx_vendor_names IMPLEMENTATION.
  METHOD read_with_fae.
    " guard 1: the driver has no duplicates and no initial key
    DATA(lt_driver) = it_keys.
    SORT lt_driver BY lifnr.
    DELETE ADJACENT DUPLICATES FROM lt_driver COMPARING lifnr.
    DELETE lt_driver WHERE lifnr IS INITIAL.
    " guard 2: an empty driver would read the whole table - the IF encloses the SELECT
    IF lt_driver IS NOT INITIAL.
      " guard 3: the field list holds the full primary key (the database removes equal result rows)
      " guard 4: the driver column has the type of the database column (ty_key-lifnr TYPE lfa1-lifnr)
      " guard 5: no ORDER BY; the target is a sorted table, or SORT follows
      SELECT lifnr, name1
        FROM lfa1
        FOR ALL ENTRIES IN @lt_driver
        WHERE lifnr = @lt_driver-lifnr
        INTO TABLE @rt_names.
    ENDIF.
  ENDMETHOD.

  METHOD read_with_join.
    IF it_keys IS INITIAL.
      RETURN.
    ENDIF.
    SELECT DISTINCT v~lifnr, v~name1
      FROM @it_keys AS k
      INNER JOIN lfa1 AS v ON v~lifnr = k~lifnr
      INTO TABLE @rt_names.
  ENDMETHOD.

  METHOD read_with_range.
    DATA lt_range TYPE RANGE OF lfa1-lifnr.

    LOOP AT it_keys INTO DATA(ls_key) WHERE lifnr IS NOT INITIAL.
      INSERT VALUE #( sign   = c_sign_include
                      option = c_option_equal
                      low    = ls_key-lifnr ) INTO TABLE lt_range.
    ENDLOOP.
    SORT lt_range BY low.
    DELETE ADJACENT DUPLICATES FROM lt_range COMPARING low.
    " an empty range restricts nothing; a long one exceeds the statement size
    IF lt_range IS INITIAL.
      RETURN.
    ENDIF.
    IF lines( lt_range ) > c_max_range.
      rt_names = read_with_join( it_keys ).
      RETURN.
    ENDIF.
    SELECT lifnr, name1
      FROM lfa1
      WHERE lifnr IN @lt_range
      INTO TABLE @rt_names.
  ENDMETHOD.

  METHOD read_for_orders.
    IF it_ebeln IS INITIAL.
      RETURN.
    ENDIF.
    SELECT DISTINCT v~lifnr, v~name1
      FROM ekko AS h
      INNER JOIN lfa1 AS v ON v~lifnr = h~lifnr
      WHERE h~ebeln IN @it_ebeln
      INTO TABLE @rt_names.
  ENDMETHOD.
ENDCLASS.
```

## 3. What goes wrong without each guard
| Guard | Without it |
|---|---|
| 1 duplicates removed | the same rows are requested many times; the statement is split into more packages than needed |
| 1 initial keys removed | rows with an empty key value are read although nobody asked for them |
| 2 driver not empty | the WHERE condition of the driver is dropped: the whole table is read (ATC: FOR ALL ENTRIES without check) |
| 3 full key in the field list | two different rows with the same selected values become one: amounts and counts are silently too low |
| 4 driver column typed from the table | a longer driver column is a syntax error in SAP's check - no offline tool sees it |
| 5 no ORDER BY | only ORDER BY PRIMARY KEY is allowed with FOR ALL ENTRIES; any other field list is refused |
| size | a driver of many thousands of rows: use the join form or read in packages; never FOR ALL ENTRIES inside a loop |
A join is not possible, and the driver stays: when one side is a buffered table that must be read through its buffer, when the driver is a result of ABAP logic on a release below 7.52, and across database connections.
Not shown because the pack never writes it: FOR ALL ENTRIES with an aggregate or with a field ORDER BY; a driver built from a wide structure whose compared field is not the first key.

## 4. Closing checklist
- [ ] the form was chosen from section 1 and the plan's reason says why
- [ ] FOR ALL ENTRIES: the five guards are visible in the code, in this order
- [ ] join on an internal table: the release is 7.52 or later, the table has elementary columns typed from the database fields
- [ ] range: checked for empty, bounded in size
- [ ] the result table's key matches the selected key; nothing depends on the order of an unsorted result
