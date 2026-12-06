# Template: dictionary view - database, maintenance, help view (reference of coreloom-object-templates)

Kind: `ddic_view`. Release: all on-premise; SE11 only (ADT has no editor for these views) - an SE11 build sheet unless `chg_capabilities` lists the kind.
minRelease: r700 | maxRelease: r816 | cloud: no - DDIC-based CDS views (`define view`) are obsolete from 7.57.
Checked: no offline tool reads a view definition; the CDS alternative follows `coreloom-abap-coding/references/template-cds-stack.md` (abaplint-checked there). NOT yet activated on a live system - live proof pending (real-SAP matrix).

## 1. Decide first (7.57 and later)
Name: at most 16. (Coreloom's name table; a /NS/ prefix counts.)
| Need | Build |
|---|---|
| read data joined from several tables (reports, RAP, Fiori, analytics) | a CDS view entity - NOT a database view (obsolete for new work; `template-cds-stack.md`) |
| SM30 maintenance of a table with its text table or dependent table | maintenance view + maintenance dialog (`coreloom-ddic-build/references/maintenance-dialogs.md`) |
| a search help over an outer join (values with or without text) | help view as the search help's selection method |
| ECC or a release without CDS view entities, read-only join for classic code | database view (below), or a classic CDS view on 7.40-7.54 |
Never build a DDIC-based CDS view (`define view` with `@AbapCatalog.sqlViewName`) from 7.57 on: obsolete since 7.57 (view entities from 7.55).

## 2. Objects and order
1. The tables and the foreign keys that link them (maintenance and help views follow foreign keys) - active first.
2. The view `ZXX_V_REQ` (a database view at most 16 characters; the other view kinds: `coreloom-abap-coding/references/object-name-limits.md`). Activate.
3. Maintenance view only: the maintenance dialog (TMG) and the parameter transaction (`template-transaction.md`).

## 3. Definition (build sheet)
| Field | Database view | Maintenance view |
|---|---|---|
| Tables | `ZXX_REQ` inner join `ZXX_REQ_I` | primary table `ZXX_CONF` + text table `ZXX_CONFT` |
| Join conditions | `ZXX_REQ_I-CLIENT = ZXX_REQ-CLIENT`, `ZXX_REQ_I-REQ_UUID = ZXX_REQ-REQ_UUID` | taken from the foreign keys |
| View fields | CLIENT, REQ_ID, WERKS, ITEM_NO, MATNR (keys first) | every key of the primary table, then the maintained fields, the text field |
| Selection conditions | optional, literals only | optional |
| Maintenance status | read only | read, change, delete and insert |
| Delivery class / buffering | as the primary table | as the primary table |

## 4. Pitfalls
- A database view is an inner join only and cannot be changed by programs; it has no parameters, no expressions, no aggregation - each of these is a reason for CDS.
- The client field belongs in the join and as the first view field of a client-dependent view.
- Maintenance view: all key fields of the primary table must be view fields, or SM30 cannot write; regenerate the dialog after every table change.
- Buffering a view that joins a large transactional table hides changes from other servers: no buffering for transactional data.

## 5. Closing checklist
- [ ] the decision of section 1 recorded (why not a CDS view entity)
- [ ] name within the limit; tables and foreign keys active first
- [ ] client field joined; all primary keys in a maintenance view; status set per use
- [ ] maintenance dialog and transaction planned for a maintenance view
