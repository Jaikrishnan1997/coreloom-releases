# Wrappers, software components and the language-version switch (reference of coreloom-cloud-migration)

Source: likweitan/abap-skills@36e4f66 skills/abap-cloud, skills/abap-cloud-migration, skills/authorization-iam (MIT), community, not SAP-verified. Status: doc unless marked. Wrapper basics (contracts, one wrapper per API, transactional consistency): `coreloom-clean-core-verdict/references/contracts-repository-extensions.md` - this file adds only what migration needs.

## 1. Wrapper rules for migration
- Home: a Standard-ABAP package (ideally its own software component, or the classic component), never inside the cloud-language package it serves.
- Level of the wrapper = level of the wrapped object: classic API -> B, internal object -> C. A wrapper around a noAPI object is not built; find another way or record the gap.
- Signature uses own types only. Do not copy unreleased data elements, structures or table types into the cloud package; declare `TYPES` in the wrapper's interface (or own data elements in the wrapper package) so only the wrapper needs releasing.
- Release: API state of the wrapper class / interface set to "use in cloud development" (contract C1) by plan; a person approves the release state change.
- Exemption: one fine-grained ATC exemption for the wrapped usage inside the wrapper, with the reason "no released successor for <API> on <release>", proposed by Coreloom, granted by the client's ATC approver.
- CDS: a custom view entity on the unreleased SAP view (or on the table when no SAP view exists), released for cloud use; association targets and value helps the consumers need may need their own wrapper views.
- Authorizations: the wrapped classic API checks classic authorization objects that cloud code cannot name. Provide SU22 authorization default data for the wrapper (and variants per use) so role builders see what the wrapper needs; PFCG roles may mix released and classic objects (`coreloom-roles-sod`).
- Unit of work: a wrapper called from RAP or other cloud code respects the phases - classic APIs rated transactional-consistent are preferred; others run in the save phase or via a background unit.
- Retirement: the wrapper header names the API it wraps and the condition to retire it ("SAP releases a successor"); the migration backlog re-checks it each upgrade.
- RFC wrappers for side-by-side consumers: a remote-enabled wrapper reached through a communication arrangement (destination by arrangement) - the RFC itself is not the level, the called API is (`coreloom-clean-core-verdict` RFC section).

## 2. Development model and the language-version switch
| Model | Language version | Enforcement | Lives in |
|---|---|---|---|
| ABAP Cloud development (A) | ABAP for Cloud Development | syntax check and runtime | cloud-language package / software component |
| Classic development (B and below) | Standard ABAP | ATC | classic packages, wrappers |
Access rules: cloud objects use only released SAP objects, objects of their own software component, and custom objects released for cloud use. Classic objects use released and classic SAP APIs and any custom object.
- Who may create Standard-ABAP objects is controlled by the language-version authorization object S_ABPLNGVS; a cloud-only developer role (SAP template SAP_BC_ABAP_DEVELOPER_5 [check on the system]) enforces the model for people. Role changes are a person's work (`coreloom-roles-sod`).
- Switching an existing object to ABAP for Cloud Development: classes and interfaces earlier, dictionary, CDS and other types from S/4HANA 2022 [check on the system per object type].
  1. ATC with ABAP_CLOUD_READINESS on the object: 0 findings (variant proven to exist).
  2. Every dependency released or a released wrapper; no dynpro, list, SUBMIT, CALL TRANSACTION, native SQL left (`coreloom-abap-coding/references/abap-cloud.md`).
  3. Unit tests green before; the switch is its own plan with a person's approval; tests and ATC (cloud default variant) after.
  4. Callers outside the package still compile (a cloud object can be called from classic code; the reverse needs release).
- Never switch an object to make a finding disappear: the cloud syntax check turns every unreleased usage into a hard error at once.

## 3. Closing checklist
- [ ] wrapper in a Standard-ABAP package, own types, level recorded, retirement condition written
- [ ] C1 release and exemption requested for a person's approval
- [ ] SU22 data listed for the wrapper
- [ ] language-version switch only after readiness 0 findings, tests green, person's approval
