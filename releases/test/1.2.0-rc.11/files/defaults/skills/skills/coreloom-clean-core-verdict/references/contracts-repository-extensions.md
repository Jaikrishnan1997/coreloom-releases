# Release contracts, the Cloudification Repository, level scores, wrappers and extensions (reference of coreloom-clean-core-verdict)

Status: contracts and extension rules are from SAP's ABAP and RAP documentation for 2023 as read by the owner (doc); repository counts and the object map were read by him from SAP's public Cloudification Repository files for S/4HANA 2023 FPS01 in October 2026 (doc - the list changes with every feature pack: re-check on the connected system before relying on a row).
The technique levels from SAP notes stay in `levels-from-sap-notes.md`. Nothing here is proven by Coreloom beyond what its clean-core gate reads from the system.

## 1. Release contracts
| Contract | Means | The provider may later | Never |
|---|---|---|---|
| C0 extend | a stable extension point (table / structure, CDS entity, behaviour definition, service definition) | raise quotas, add fields | change the suffix or keys, lower quotas |
| C1 use system-internally | the "released API" for code in the same system | add optional parameters, elements, associations; lengthen fields | remove or re-type anything |
| C2 remote API | external consumers survive upgrades (basis of OData APIs) | add optional elements | everything C1 forbids, and lengthening |
| C3 configuration content | stable customizing persistence | add optional non-key fields | change keys |
| C4 use in AMDP | stable AMDP-to-AMDP interface | nothing | any change |
- A release = contract + visibility: "use in cloud development", "use in key-user apps", or both. Released for key users only is NOT usable from cloud-language code.
- C1 decides whether an object may be USED; C0 whether it may be EXTENDED. A view released only for C2 is never the base of own CDS views.
- Inside one software component no contract is needed (own code extending own objects).
- States: released; released with feature toggle; deprecated (a successor of the same contract is named; it keeps working at least about a year; no NEW content on it); not to be released (stable) - not an API; decommissioned. A state can also sit on a single element of a view.
- The state is read on the system: the object's API state, the two released-object views (objects released for cloud development; unreleased objects with their successors), Coreloom's `clean_core_check` and `clean_core_repository`.
- "It activates" proves nothing: Standard ABAP compiles against unreleased objects. The readiness check variant for Standard ABAP lists unreleased and deprecated usages with successors; it is advisory, a future-upgrade risk list.

## 2. The Cloudification Repository (SAP's public repository of the clean-core ATC content)
| File family | Holds | Use |
|---|---|---|
| release info per private-cloud release and feature pack | released, deprecated, not-to-be-released objects with successors | "is it released on THIS feature pack, and what replaces it" - pick the file of the system's release and FPS, never "latest" |
| classic-API classifications | unreleased objects SAP rates as classic API or as no API, with labels (remote-enabled, transactional-consistent) | "may Standard ABAP use this BAPI / module / class" |
| public-cloud and BTP files | those targets only | never for an on-premise verdict |
| State | Act |
|---|---|
| released | use it |
| deprecated | switch to the successor; no new use |
| not to be released, with successor | new code uses the successor (often a released view or business object interface) |
| not to be released (stable) | Standard ABAP may use it, with a comment |
| classic API, transactional-consistent | approved for Standard ABAP; the best wrapper candidate |
| classic API, remote-enabled only | approved; check the unit of work yourself |
| no API | not in new code; take the successor |
| not listed in either file | SAP promises nothing: an internal object - avoid, or one wrapper with the risk written down |
- Function modules are keyed by the module name in the object key; the repository object name is the function GROUP - searching the module name as object name finds nothing.
- 2023 FPS01 in numbers (doc): about 16,000 entries; about 180 released business object interfaces; about 900 released BAdIs; about 430 released authorization objects. Things released only from FPS02 exist - the feature pack decides.
- A released business object interface is not "all of the BAPI": an operation or field missing from its behaviour definition is a standard gap, reported as a gap.

## 3. Level scores as SAP's open-source check models them (Kernseife; doc)
| Level | Lands there | Meaning |
|---|---|---|
| A | released APIs; an SAP table used only as a type | cloud-ready |
| B | classic APIs; utilities; simple dictionary use; message classes; recommended enhancement technology | upgrade-stable, ideally behind one wrapper |
| C | internal SAP objects; SELECT on SAP tables; SAP tables in own CDS views | not stable |
| D | no API; enhancements to avoid; UPDATING SAP tables; use of an object that has a successor; no classification | critical - fix or justify |
Words for a verdict: tier 1 = A only; tier 2 = A + B; tier 3 = C present; not clean = D present. That check (per-object score, dashboard) is a quality tool a basis team may install - Coreloom never installs it and its own gate does not depend on it.

## 4. Verdict block for the plan (one per requirement)
```
CLEAN-CORE FIT: TIER 1 | TIER 2 (classic API behind a wrapper) | TIER 3 (risk noted) | NOT CLEAN - STANDARD GAP
Target   : <release + FPS, Standard ABAP | cloud-language package | Public Cloud | BTP ABAP>
Read     : <released views>                       [state]
Write    : <released business object interface>   [state]
Hook     : <released BAdI | none>
Tech     : <released technical classes>
Auth     : <released or own authorization objects>
Gaps     : <what standard lacks> -> <classic API + wrapper name> | none
Evidence : <card / check / repository file + FPS / note + version>
```
A gap is said in plain words BEFORE any fallback: "standard does not offer X clean-core on this release (object is <state>, no successor)". A requirement that needs a modification or a direct write to an SAP table is reported as not possible cleanly.

## 5. Wrapping an unreleased API (tier 2)
- Wrap classic APIs first, the transactional-consistent ones by preference. One wrapper per API - one place to replace later; its header comment names the level and the successor.
- For release to cloud-language code: class FINAL with private creation, class-based exceptions only, every public method in an interface, a static factory method, all referenced types released. After release only optional additions: never delete or rename a method, add an exception or make a parameter mandatory.
- A wrapper called from cloud-language code runs inside the controlled unit of work: the wrapped API must be transactional-consistent or be called only in the save phase.
- A wrapper around an object that is neither released nor classic is allowed in Standard ABAP but is the least stable kind (D): one class, the risk commented, re-tested after every upgrade.
- Consuming a C1 object safely: type with the released type itself (lengths and integer sizes may grow, non-key elements may be added); no own copies of its structures, no offset access on whole structures, no casting assignments.

## 6. Which extension option for which need
| Need | First choice | Fallback in Standard ABAP |
|---|---|---|
| field on an SAP standard object or app | the key-user custom-fields app (its fields flow into SAP's extension views, UIs and APIs) | structure extend on a C0 extension include + view-entity extensions; last a classic append (not upgrade-safe) |
| validation, determination or action on an SAP RAP object | behaviour extension through the object's released interface | released BAdI; classic enhancement only where no extension point exists |
| own logic at an SAP hook | key-user custom logic; released BAdI implementation | classic BAdI / enhancement spot |
| read SAP data | released view | table or unreleased view, isolated in one wrapper view or class |
| write SAP data | released business object interface (EML) | classic-API BAPI behind one wrapper |
| field in an SAP view used by a report | view-entity extension when the view is C0 | own view on a C1 view |
| new child node on an extensible object | node extension: own table, views, composition by view extension, behaviour with "using", service extension | - |
RAP extensibility exists from 7.57: on 2021 and ECC appends, classic view extensions and BAdIs.

## 7. Extension rules that cause the errors
- An object is NOT extensible unless its owner enabled it; an extension defines behaviour only for its OWN elements and never redefines original behaviour.
- Names: every extension element starts with the namespace prefix (ZZ / YY or a registered namespace) and ends with the object's suffix - fields, associations and compositions alike; behaviour names start with the prefix. The key-user prefixes (ZZ1 / YY1) are reserved for the key-user apps: never created by hand.
- Bottom-up: structure extend on the extension include (one include serves active and draft table) -> extension include view -> base view -> projection and interface views -> draft query view. Fields are reached only through the stable data-source aliases the owner listed. No service extension is needed for new fields.
- A view-entity extension has no header annotations, no parameters, no key element, no to-many or inner-join path.
- A behaviour extension addresses the object's INTERFACE (also in its EML and derived types); extension actions must declare their authorization; determination and validation triggers must have been enabled in the base definition's extensible block; prechecks cannot be extended; unmanaged objects take no standard-behaviour extensions.
- Extension field types: data element or built-in type; no strings, no long character or raw fields, no structures; never a key.
- Enabling an own object for other components (extension include with suffix and quotas, extensibility annotations on every view, extensible definitions, draft query view, C0 release) freezes keys, draft, suffix and quotas: do it only when another component really needs it.

## 8. Table to released view, BAPI to business object interface (2023 FPS01, doc - confirm each on the system; fields differ from the table's)
| Classic | Released on 2023 (doc) |
|---|---|
| material master (general, plant, storage location) | product, product plant basic, product storage location basic views |
| purchasing document header / item / history / schedule | purchase order API01 views |
| supplier, customer, customer sales area | supplier, customer, customer sales area views |
| sales document header / item; billing; delivery | sales document, billing document basic, delivery document views |
| accounting document header / line items | journal entry, operational accounting document item, journal entry item views |
| material document | material document header / item views (version 2) |
| company code, unit, purchasing group | their basic views |
| valuation, material text, EAN, plant master | not in the list as successors of the tables: search the released-object view for a released view and confirm its fields |
| purchase order, purchase requisition, goods movement, supplier invoice, accounting document, sales order, material, reservation BAPIs | classic APIs (purchase order and requisition also transactional-consistent) with a released business object interface as successor - switching is proven first (`coreloom-abap-coding/references/api-luw.md`) |
| number range, application log, mail, HTTP client, factory calendar modules and classes | classic APIs with released successors (`coreloom-abap-coding/references/abap-cloud.md`) |
| commit and rollback BAPIs | released |

## 9. Closing checklist
- [ ] every SAP object in the plan: state read on this system (card or check), not from this table
- [ ] deprecated or not-to-be-released objects replaced by the successor where it exists on this feature pack
- [ ] unreleased objects only as classic API behind one wrapper; anything else carries its level and a reason
- [ ] gaps written in plain words before the fallback; no SAP table written, no SAP object modified
- [ ] extension: option from section 6, names with prefix and suffix, all view layers, interface addressed
