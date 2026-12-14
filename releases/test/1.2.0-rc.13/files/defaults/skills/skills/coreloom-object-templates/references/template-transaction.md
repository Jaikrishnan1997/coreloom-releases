# Template: transaction code (reference of coreloom-object-templates)

Kind: `transaction`. Release: all on-premise (SE93); not Public Cloud (apps and catalogs there). A definition object - the plan's definition step where `chg_capabilities` lists the kind, else an SE93 build sheet.
minRelease: r740a | maxRelease: r816 | cloud: no - `CALL TRANSACTION ... WITH AUTHORITY-CHECK`.
Checked: the ABAP call with abaplint 2.120.135 at v758 - 0 findings (pack rule set, see SKILL.md); the definition has no offline check. NOT yet activated on a live system - live proof pending (real-SAP matrix).
A Fiori app is started from the launchpad (catalog, target mapping), not by a transaction; a transaction is for SAP GUI programs.

## 1. Objects and order
Name: at most 20. (Coreloom's name table; a /NS/ prefix counts.)
1. The program (report with selection screen, or module pool with its start screen) or the parameter target (for example SM30 and the maintenance view) - active first.
2. The authorization object the program checks, if any (`coreloom-roles-sod`).
3. The transaction `ZXX_REQ_LIST` (at most 20 characters). Save.
4. Role / menu entries: by the security team, listed on the card.

## 2. Definition (one row per type)
| Type | Fields | Use |
|---|---|---|
| Report transaction (program and selection screen) | program `ZXX_REQUEST_DRILL`, screen 1000, start with variant (optional) | every executable report |
| Dialog transaction (program and screen) | program `SAPMZXX_REQ`, screen 0100 | module pools |
| Parameter transaction | transaction `SM30`, skip initial screen, default values `VIEWNAME = ZXX_CONF_V`, `UPDATE = X` | maintenance of one table / view |
| OO transaction | class and method | avoid: a report calling the class is easier to test and support |
Every type: short text; GUI support for SAP GUI for Windows and for HTML (Java only if used); authorization object in the transaction only as an extra gate - the program still checks its own.

## 3. Calling it from code
```abap
CALL TRANSACTION 'ZXX_REQ_LIST' WITH AUTHORITY-CHECK AND SKIP FIRST SCREEN.
```
Values for the first screen go through SET PARAMETER ID (a parameter ID on the data element) or a selection variant; never `WITHOUT AUTHORITY-CHECK`.

## 4. Pitfalls
- S_TCODE is checked automatically on start; it says nothing about the data: the program checks its own authorization object, and that object goes into the SU24 proposals of the transaction so PFCG roles pick it up.
- A parameter transaction for SM30 needs the maintenance dialog generated first (`coreloom-ddic-build/references/maintenance-dialogs.md`).
- `SKIP FIRST SCREEN` works only when every obligatory field of the first screen gets a value.
- Transactions are not translated by themselves: short text in the original language and in English.
- Deleting a transaction that roles use breaks those roles - never part of an automatic plan.

## 5. Closing checklist
- [ ] name at most 20, Z / Y; type fits the program; short text in two languages
- [ ] program / target active first; GUI support flags set
- [ ] the program checks its own authorization; role assignment listed for the security team
- [ ] calls use WITH AUTHORITY-CHECK
