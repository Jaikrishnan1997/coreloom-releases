---
name: coreloom-roles-sod
description: Use for authorization work - reading and explaining a PFCG role, designing business and technical roles for a new app, report or process, checking who may do what, or checking a role concept for segregation-of-duties conflicts and critical authorizations. Produces specifications and findings; role and user changes are executed by people.
---
# Roles and segregation of duties

Release scope: every release (PFCG works the same on ECC and S/4HANA). `role_read` needs Coreloom's helper group (`coreloom-release-gate` section 2): where it is missing, say so.


## 1. Read what exists
`role_read`: texts, menu (transactions, catalogs), authorization objects with fields and values, profile status, number of users (a number, never names - assignments by name are in the never-read class of `coreloom-data-read-policy`). `cockpit_my_access`: what the connected user may do. `coreloom_authz`: what Coreloom itself allows per client. For a transaction or app:
the authority checks in its code (`find_in_code`, `sap_read_source`) and SAP's proposals for it where the system shows them.
Explain a role as: what a person holding it can start, what they can display, what they can change, on which organisational units - in business words, with the object and value behind each statement.

## 2. Design roles for something new
1. **From the process, not from the transaction list:** steps, who performs each, which step must not be performed by the same person as another.
2. **Checks the code makes:** every authority check of the new objects with object, fields and the values the step needs. A new report or app without a check on its organisational data is a finding to fix first.
3. **Role model the client uses** (read two existing roles of the area): single roles per function, derived roles per organisational unit, composite roles per job - follow it; do not introduce a second model.
4. **Name:** a role Coreloom creates starts with the client's role prefixes (default `Z_`, `ZR_` or `Y_`, write.roles.prefixes) - `ZXX_CLAIM` is refused, name it `Z_XX_CLAIM`. A refused name is renamed on the same card; a requested role is never dropped from it.
5. **Per role:** purpose, menu entries, objects with exact values (activity one by one, organisational values by the derivation), what it deliberately does not contain. Display and change always in separate roles.
6. **Test users and cases:** one positive and one negative case per role (can do the step; cannot do the neighbouring step).
Output: a role specification a security administrator can build from, as a table per role. Role creation in development can be put on a change plan where the client allows it; the helper refuses critical values by itself (section 4) and a human builds or transports roles for test and production.

## 3. Segregation-of-duties check
Check pairs inside one role and across the roles of one composite. Across users only as the counts `role_read` returns - which person holds both sides is a check for the security team:
| Conflict family | One person can |
|---|---|
| Master data + posting | create or change a vendor / customer / bank detail and post or pay to it |
| Order + receipt + invoice | create a purchase order, post its goods receipt and release its invoice |
| Posting + approval | enter and release or approve the same document or workflow step |
| Sales + credit / price | create an order and change the credit limit, price or free-goods condition |
| Stock + count | post goods movements and post inventory differences |
| Payroll / HR data + payment | change pay-relevant data and start the payment run |
| Development + transport + production change | develop, release and import, or change customizing in production |
| User administration + own authorization | maintain users or roles and assign them |
The client's own rule set wins when one exists; this table is the floor. A conflict is reported with both sides (role, object, values) and the business risk in one line; a mitigating control is a person's statement, recorded as such.

## 4. Critical authorizations (always findings)
Full wildcards on activity or organisational fields; table maintenance for all tables or authorization groups; program start for all programs; debug with change; RFC to all function groups; user and role administration in a business role; profiles that grant everything; development authorization in a test or production role; administration transactions in a business menu.
Report role, object, field, value - and which step the wildcard was probably meant for.

## 5. Report
Layout of `coreloom-evidence-report`: roles read (client, date), findings by severity, the specification tables, what was not checked (assignments by name, production where not allowed), decisions taken. Names of users never appear; counts only.

## 6. Never
Assign or remove a role, change a user, generate a profile in test or production, or propose a wider role as the fix for a failed authority check without the process owner's decision.
