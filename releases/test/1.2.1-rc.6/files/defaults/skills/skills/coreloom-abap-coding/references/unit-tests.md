# ABAP Unit with test doubles (reference of coreloom-abap-coding)

Status: ABAP Unit exists on every release. Test-double tools by release are doc (SAP documentation) unless marked proven on 7.58; where a tool is missing on the connected release, use constructor injection with a local double - that works everywhere.
Coreloom runs tests with `test_abap_unit` after activation and reports them; a test that needs a write to SAP data is not a unit test (`coreloom-test-run` decides tests that post).

## 1. What gets a test
New or changed logic with a branch, a calculation (price, quantity, rounding, date), a posting decision, a parser or pattern, a validation or determination. A fix: the test that fails before it and passes after it. Not needed: pure declarations, getters, generated code, a text change.
The unit test plan is part of the proposal: per method the cases (normal, empty, boundary, error) and the double used. "No test because ..." is written down with the reason.

## 2. Shape
```
CLASS ltc_price DEFINITION FINAL FOR TESTING RISK LEVEL HARMLESS DURATION SHORT.
  PRIVATE SECTION.
    DATA mo_cut TYPE REF TO zcl_price_check.
    METHODS setup.
    METHODS rejects_negative_price FOR TESTING RAISING cx_static_check.
ENDCLASS.
CLASS ltc_price IMPLEMENTATION.
  METHOD setup.
    mo_cut = NEW #( io_reader = NEW ltd_reader( ) ).
  ENDMETHOD.
  METHOD rejects_negative_price.
    DATA(lv_ok) = mo_cut->is_valid( CONV #( '-1.00' ) ).
    cl_abap_unit_assert=>assert_false( act = lv_ok msg = 'negative price accepted' ).
  ENDMETHOD.
ENDCLASS.
```
- Risk level and duration always (missing = critical / may be skipped). Harmless tests touch no database table, no RFC, no file, no GUI, no COMMIT.
- One behaviour per method, named for what is expected; given / when / then with ONE call of the code under test; the most specific assert; expected values typed like the actual (CONV).
- Unexpected exceptions: declare RAISING on the test method; expected ones: TRY, call, fail-if-reached, CATCH and assert the message.
- Test classes live in the test include of a global class (local friends where private access is needed) - Coreloom writes that part with the class.

### Allowed in (test-only statements and classes)
| Item | Allowed in | From |
|---|---|---|
| `FOR TESTING` (class, method), `RISK LEVEL`, `DURATION`, `cl_abap_unit_assert` | test classes: the test include, or a global `FOR TESTING ABSTRACT` helper; systems may skip generating them (production) - never call them from productive code | any |
| `CLASS ... DEFINITION DEFERRED FOR TESTING` | local types of the class / behaviour pool, when a LOCAL class names the test class as FRIEND (plain DEFERRED for a GLOBAL class under test) | verified 7.58 |
| `cl_abap_testdouble` | test classes only; global interfaces and non-final classes | 7.40 SP09 (doc) |
| `cl_osql_test_environment` | test classes only: create in class setup, destroy in class teardown | 7.52 (doc) |
| `cl_cds_test_environment` | test classes only | 7.51 (doc) |
| `TEST-SEAM` / `TEST-INJECTION` | seam in productive code of class and function pools (legacy only); injection only in test classes | 7.50 |
| `CREATE OBJECT ... FOR TESTING` of a RAP handler | test classes of the behaviour pool | verify on your release |
| COMMIT WORK / COMMIT ENTITIES / ROLLBACK ENTITIES | never in a unit test; only ROLLBACK ENTITIES in the teardown of an EML-consumer test (`rap-eml.md` section 6) | - |

## 3. Make code testable (design, before the test)
Dependencies with side effects (database, BAPI / RFC / HTTP, clock, logger, authority) sit behind an interface handed in through the constructor; a static factory wires the real ones. No test flags in productive code. Static calls and direct SELECTs in the logic are what test doubles below exist for - prefer injection in new code.

## 4. Doubles by dependency
| Dependency | Tool | From | Notes |
|---|---|---|---|
| own interface | local double class, or the test-double framework class for interfaces (configure call, returning, verify) | any / 7.40 SP09 (doc) | first choice |
| ABAP SQL on tables or views | SQL test environment: create for the list of sources, insert test data, clear in setup, destroy in class teardown | 7.52 (doc) | redirects the SELECTs of the code under test; no change to the code |
| a CDS view's own logic | CDS test environment for the view under test, doubles for what it selects from | 7.51 (doc) | tests calculations, joins and filters of the view; access control is switched off unless enabled |
| function module | function test environment: double for the named module, configure the answer | 7.56 (unverified) | below that: wrap the call in an injected class |
| authority check | authority-check test controller, or an injected checker interface | unverified per release | injected interface works everywhere |
| RAP handler | test class in the pool's test include, friend of the handler; CDS test doubles; no ROLLBACK / COMMIT ENTITIES; typed responses, key field names (%tky: derived types only) | 7.54+ | handler called with derived-type keys; assert failed key, message number, element flag, buffer - not counts; active instances (`template-rap-test.md`) |
| EML consumer | RAP business-object test double: the transactional-buffer double (behaves like a buffer; draft objects through its draft handling; readonly keys filled by a fields handler) or the mocked EML API (exact answers per expected input) | unverified below 7.58 | the consumer's MODIFY / READ ENTITIES hit the double |
| raised business event | RAP event test environment (payload check from 7.58) | 7.57 (unverified) | events raised in an update task are not seen |
| time, user | injected clock / context interface | any | never read system date in logic under test |
Test seams (7.50+) only for legacy code that cannot be restructured in this change. They exist in class pools and function pools only - in an executable report a seam is a syntax error; they are not nested and new code never adds one.

### Limits and recipes of the tools (7.58 doc unless marked)
- The interface double framework doubles global interfaces (and non-final global classes). It cannot double a local class or interface, a class that is FINAL, ABSTRACT, FOR TESTING or CREATE PRIVATE, or one whose constructor has mandatory parameters: code against a global interface.
- Recipe: create the double from the interface name; configure_call on it, then returning / raise_exception / set_parameter / ignore_all_parameters; the very next call on the double only RECORDS which call the answer belongs to. Expectations: and_expect with is_called_once or is_called_times, then verify_expectations after the call under test. A raised exception must be in the method's RAISING.
- SQL test environment: create once in class setup for the list of tables and CDS entities the code reads, clear the doubles in setup, insert rows typed like the source, destroy in class teardown. AMDP and native SQL are not redirected. Such tests stay harmless.
- Function module doubles (7.56, unverified below): environment for the module names, get the double, input and output configuration, when ... then set output. It replaces the module for every caller in the test.
- Authority: the unit-test authority controller only RESTRICTS the test user's real authorizations (unverified on 7.58); an injected checker interface is the design to prefer.
- AMDP test methods do not exist on 7.58: put the AMDP call behind an interface and double it.
- A dependency created deep inside (no constructor parameter possible): a factory that holds the instance plus a global FOR TESTING injector class that is the factory's friend.
- Legacy code only, to get it under test before restructuring: setter or friend injection, subclass-and-redefine, seams. Never a test flag in productive code (a user-visible simulation mode is a feature and fine).

### Test class mechanics
- Test methods run in undefined order: no test depends on another; setup rebuilds the object and the doubles. No teardown unless an external resource must be released.
- A friend test class defined later in the include is declared first: CLASS ltc DEFINITION DEFERRED, then the class under test DEFINITION LOCAL FRIENDS ltc (several test classes: all deferred first, one friends statement).
  A LOCAL class (a behaviour handler) grants friendship in its own definition with FRIENDS ltc; the test class MUST then be declared `CLASS ltc DEFINITION DEFERRED FOR TESTING.` in the pool's local types.
  A plain DEFERRED fails activation on 7.58 ("FRIENDS is only allowed with local DEFERRED FOR TESTING classes", verified live 4 Dec 2026; `template-rap-test.md` section 2). The plain DEFERRED + LOCAL FRIENDS form above stays correct for a GLOBAL class under test.
- Integration tests in a global class FOR TESTING ABSTRACT linked by a test relation (ABAP Doc testing tag before the class); unit tests in the class's own test include.
- Naming: test classes by behaviour or setup, methods by expected outcome (30 characters); doubles ltd_, helpers lth_, global test helpers zth_.
- Test data looks meaningless (no real-looking document numbers or plants) and differs visibly between rows.
- Asserts: equals for values, structures and tables (not a Boolean wrapped around a comparison); bound / initial; table contains; pattern; number between; return code; fail after the call for an expected exception. Assert content, not row counts. The old assert class is deprecated.
- Expected exception: assert WHICH one - the message key and the attribute that carries the offending value; an exception's previous where wrapping is the behaviour.
- Code under test must not leave the program (LEAVE, SUBMIT without return).

## 5. Cases never to skip
Empty input and empty result; one row and many; duplicates; initial and maximum values; negative and zero amounts; two currencies or units; leading zeros; missing master data; not authorised; the error path's exact message. Patterns (regex): ordinary text passes through unchanged.

## 6. Reading results
`test_abap_unit` returns executed, failed and skipped. Skipped is not passed: say why (risk level setting, missing double tool). A red test is a finding of the change, not of the test - unless the requirement changed, then the test changes in the same plan and the reason is stated.

## 7. Closing checklist
- [ ] plan lists the cases per changed method
- [ ] every test class has risk level harmless and duration short
- [ ] no real database write, RFC, HTTP, COMMIT in a test
- [ ] negative tests assert the message, not just "an error"
- [ ] a fix carries its regression test
Sources:
- ABAP SQL test double framework: https://help.sap.com/docs/abap-cloud/abap-development-tools-user-guide/abap-sql-test-double-framework
- CDS test double framework: https://community.sap.com/t5/enterprise-resource-planning-blog-posts-by-sap/introduction-to-cds-test-double-framework-how-to-write-unit-tests-for-abap/ba-p/13280809
- Function module doubles (names the class, not the release - row marked unverified): https://community.sap.com/t5/application-development-blog-posts/test-doubles-are-coming-to-function-modules/ba-p/13534597
