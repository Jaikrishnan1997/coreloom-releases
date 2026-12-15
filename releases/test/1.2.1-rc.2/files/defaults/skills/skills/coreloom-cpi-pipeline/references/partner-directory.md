# Partner Directory, routing XSLT, Virtual Landscape, naming and PO migration (reference of coreloom-cpi-pipeline)

Source: cch-engineering/sap-cloud-integration-pipeline-concept-skill@2e87eb1 (MIT): references: partner-directory-entry-types.md, pipeline-parameters.md, xslt-combined-routing.md, virtual-landscape.md, naming-conventions.md, po-xi-migration.md - restated for Coreloom.
Community, not SAP-verified; the naming rules come from SAP Community "Pipeline best practices" posts and are recommendations, not SAP requirements. Never infer an entry type from its ID: the same ID can be a String Parameter (bypass) or a Binary Parameter (XSLT).
Masking: every value below is a placeholder. Real system names, client IDs, endpoints and credential names stay out of AI text.

## 1. Entry types (Monitor > Integrations and APIs > Partner Directory > partner)
A partner ID is only a container; creating it routes nothing. Always list its children.
| Type | Fields | Use |
|---|---|---|
| Alternative Partner | Pid, Agency, Scheme, Id | sender + interface -> configuration scenario; actual business system -> stable alias per stage |
| String Parameter | Pid, Id, Value | bypass values, endpoints, switches, retry limit |
| Binary Parameter | Pid, Id, content type `xsl` + file | receiver / interface determination XSLT |
| Authorized User | Pid, User | authenticated client id -> virtual stage; one user maps to one partner only |
Alternative Partner for the configuration scenario:
- no namespace: Agency `<SenderAlias>` (party: `<SenderParty>.<SenderAlias>`), Scheme `SenderInterface`, Id `<SenderInterface>` (keep `/` in the Id).
- with namespace (`SAP_SenderInterfaceNamespace` set in Step01): Agency `<SenderAlias>`, Scheme `<SenderInterface>` with `&`, `%`, `/` replaced by `_`, Id `<namespace>`. Ask whether a namespace exists; the two forms are not interchangeable.
Output per entry: a line `PID = <Pid>, entry type = <Type>`, a `Comment:` line with the purpose, then a JSON object holding only the type's fields (Binary Parameter: Pid and Id only - the XSLT is delivered separately). No comments inside JSON.

## 2. Parameter catalog (configuration-scenario partner unless stated)
| ID | Type | Runtimes | Purpose |
|---|---|---|---|
| `MaxJMSRetries` | String | FD, IA | retry limit (default 5) |
| `receiverDetermination` | String | FD; IA / IS when bypass is supported | receiver alias (bypass); valid only with `interfaceDetermination_<alias>` String Parameters for full p2p |
| `receiverDetermination` | Binary (xsl) | FD receiver XSLT; IA combined XSLT | routing XSLT; interfaces embedded per receiver |
| `interfaceDetermination_<ReceiverAlias>` | String | FD; IA / IS when supported | Step07 ProcessDirect address; ONLY when `receiverDetermination` is also a String Parameter |
| `interfaceDetermination_<ReceiverAlias>` | Binary (xsl) | FD | separate interface XSLT; ONLY when `receiverDetermination` is a String Parameter |
| `InboundConversionEndpoint` (+ `_<SenderAlias>`, `_<SenderParty>.<SenderAlias>`) | String | FD, IA (not IS) | Step03 address |
| `ReceiverNotDeterminedType` / `ReceiverNotDeterminedDefault` | String | all | `Error` (default), `Ignore`, `Default` + fallback alias |
| `InOrderRouteOption` | String | XI / IDoc Step01 | EOIO route (`pipeline-runtime.md` section 6) |
| `CustomXPreEnabled`, `CustomXPreEndpoint[_<Step>]`, `CustomXPostEnabled`, `CustomXPostEndpoint`, `CustomXRDEndpoint`, `ReuseXRDEndpoint`, `CustomXIDEndpoint` | String | see runtime reference section 8 | custom exits |
| `ReceiverSpecificQueue` | String, receiver partner | FD, IA | receiver-specific outbound queue |
| `SkipRetriesProfile` | String | FD, IA (version-sensitive) | skip-retry profile |
| XI / IDoc Step08 parameters | String | Step08 | `pipeline-runtime.md` section 7 |
| `stageRule_<StageOrTenant>[~<ReceiverAlias>]` | String | FD, IA | stage routing rule - exact syntax [check on the system] |
| `landscapeStage` | String on a business-system partner | FD, IA | business system -> virtual stage |
Not Partner Directory (externalised parameters of the generic flows): `PipelineJMSQueuePrefix`, `PipelineJMSQueueSuffix`, `CustomXPreGlobal_*`, `CustomXPostGlobal_*`, `CustomXErrorPre_*`, `EnableControlRecordCheck`, `OverrideControlRecordParameters`.
FD = Fully Decoupled, IA = Integrated async, IS = Integrated sync.

## 3. Determination mode: decide in this order
Receiver determination:
- point-to-point explicitly stated -> String Parameter bypass, no question.
- pattern not named (even one sender, one receiver, one interface) -> ask: String bypass or Binary XSLT?
- recipient list or content-based routing -> Binary XSLT, no question.
Interface determination:
- receiver bypass because p2p was stated -> String bypass too, no question.
- receiver bypass chosen otherwise -> ask: String `interfaceDetermination_<alias>` or Binary XSLT per receiver alias.
- receiver by Binary XSLT -> NO separate `interfaceDetermination_<alias>` entries of any type; the interfaces sit inside each `<Receiver>` of the receiver XSLT.
- interface split -> Binary XSLT returning several `<Interface>` nodes (order and retry caveat: `pipeline-runtime.md` section 9).
Simplest viable design (one receiver, one interface): one configuration-scenario partner with Alternative Partner (sender + interface), `MaxJMSRetries`, `receiverDetermination` = `<ReceiverAlias>`, `interfaceDetermination_<ReceiverAlias>` = `<Step07 ProcessDirect address>`. Offer dedicated sender / receiver partners only when stages, receiver-specific parameters or queues need them.

## 4. Routing XSLT (combined receiver + interface, integrated async and FD receiver XSLT with embedded interfaces)
Output structure the reviewed packages expect (namespace and node names exact; adapt only the source XPath, aliases, names and addresses):
```
<ns0:Receivers xmlns:ns0="http://sap.com/xi/XI/System">
  <ReceiverNotDetermined><Type>Error</Type><DefaultReceiver/></ReceiverNotDetermined>
  <Receiver>
    <Service><ReceiverAlias></Service>
    <Interfaces>
      <Interface><Index>1</Index><Name><ReceiverInterface></Name><Service><Step07 ProcessDirect address></Service></Interface>
    </Interfaces>
  </Receiver>
</ns0:Receivers>
```
- Several `<Receiver>` = recipient list; several `<Interface>` = interface split. Conditions (`xsl:if` / `xsl:choose` on the payload) wrap the receivers.
- `Receiver/Service` = receiver alias (`<ReceiverParty>.<ReceiverAlias>` with parties; prefer the alias so one XSLT serves every stage). `Interface/Service` = Step07 ProcessDirect address. `Index` starts at 1 in document order and is for monitoring only. Always fill `Name` (`SAP_ReceiverInterface` in MPL).
- Choose `Error`, `Ignore` or `Default` deliberately and state what happens at runtime.
- Test the XSLT with masked sample payloads for every branch, including "no receiver".

## 5. Virtual Landscape (one tenant, several backend stages)
First ask whether tenant and backend stage map 1:1; only otherwise use one of:
- Tenant-name mapping: partner `SAP_Integration_Suite_Landscape`, String Parameter ID = tenant name, value = stage.
- Option 1, explicit stage: Step01 sets `tenantStage` (from an externalised setting or trusted runtime context); per the source study material it has precedence [check on the system]; check adapter limits for generic XI / IDoc inbound.
- Option 2, authorized user: a partner `Landscape_Stage~<Stage>` per stage with an Authorized User entry = that stage's own OAuth client id / user; `SapAuthenticatedUserName` propagated. Needs a distinct client per stage; not usable for polling senders without an authenticated caller.
- Alias mapping: Alternative Partners map the actual business-system name per stage to a stable alias (state agency, scheme, id and resulting partner).
- A sender routing to two stages at once is a recipient list across stages, not one `tenantStage`; name each target in the XSLT.
Do not invent stage-specific entries; type every entry.

## 6. Naming (non-binding recommendations)
| Partner role | Prefix |
|---|---|
| configuration scenario | `CS_` |
| system alias / business component | `BC_` |
| business system | existing system name (or `BS_`) - never renamed to fit a prefix |
| party alias (IDoc partner types other than LS) | `PRTY_` |
Parties: `<Party>.<System>` (period) everywhere - `SAP_Sender`, Alternative Partner agency, XSLT receiver Service, p2p `receiverDetermination`, parameter suffixes (`InterfaceNameDetermination_<ReceiverParty>.<ReceiverAlias>`, `XIAuthenticationType_<ReceiverParty>.<ReceiverAlias>_<ReceiverInterface>`).
On a separate party partner ID, suffix with the actual business-system name instead of the alias. Generic flows may derive `SAP_SenderParty` / `SAP_ReceiverParty` for MPL; Step01 need not set them.
Scenario flows and ProcessDirect endpoints (migration-tool style):
| Flow | Name | Endpoint |
|---|---|---|
| inbound | `<CS>_PIP01_InboundProcessing[_<party>]_<system>` | adapter entry |
| inbound conversion | `<CS>_PIP03_InboundConversion[_<party>_<system>]` | `/<CS>/pip03[/<party>/<system>]` |
| outbound | `<CS>_PIP07_OutboundProcessing[_<party>]_<system>_IFIndex_<n>` | `/<CS>/pip07[/<party>]/<system>/IFIndex<n>` |
| custom receiver determination | `<CS>_PIP04_ReceiverDetermination` | `/<CS>/pip04/customXRD` |
One Step07 flow and index per receiver interface (the interface name alone is not a safe discriminator).
Slash and special characters: replace only where the field forbids them - Alternative Partner Scheme with namespace (`&`, `%`, `/` -> `_`), outbound String Parameter ID suffixes (`/` -> `_`; `&` / `%` not proven). Keep the real name in Alternative Partner Id, parameter values and runtime headers.
Another pipeline: copy Generic Inbound, Generic Pipelines and Generic Outbound from Discover into Design with a package suffix (`[A-Za-z0-9.]`), set a matching queue prefix (`[A-Za-z0-9_]`, e.g. suffix `ORG.ABC` / prefix `ORG_ABC`); copies leave the delivered packages updatable. The sync prefix shapes the sync step's ProcessDirect endpoint.

## 7. Migrating an SAP PO XI scenario (point-to-point XI example only)
- Prerequisite generic artifacts (as named in the source; check the installed names): Step01 inbound for XI, Step02 integrated messaging async, Step06 outbound, Step08 outbound for XI, Script Collection.
- The Cloud Integration migration tool, with the Pipeline approach, generates scenario flows and Partner Directory content from an Integrated Configuration Object: a starting point to review, not a finished result.
- Sender: when the generic XI Step01 is the common entry point (it handles async and sync and duplicate checks with an idempotent process call), the generated scenario inbound flow may be dropped - after checking nothing else references it.
- Receiver: the tool does not wire Step07 to the generic XI Step08. In Step07 keep the mapping, replace the XI receiver adapter by a request-reply ProcessDirect call to the deployed Step08 endpoint (package default `/generic/step08/xi` [check on the system]), following the template "Step07 point-to-point to generic XI outbound";
  add the Script Collection reference when template scripts are reused; add `SapQualityOfService` to the allowed headers only if missing and needed by Step08.
- Partner Directory after migration: verify the generated configuration-scenario partner and Alternative Partner (agency, scheme, id, namespace) against the Step01 lookup form; the p2p `interfaceDetermination_<ReceiverAlias>` value must be the ADJUSTED Step07 endpoint;
  add the Step08 XI parameters (`InterfaceNameDetermination_...`, `InterfaceNamespaceDetermination_...`, `XIEndpoint`, `XICredentialName`, `XIAuthenticationType`, `XIProxyType` with the deployed version's suffixes).
- Verify: Step01 finds the scenario partner, determination resolves the intended receiver and Step07, Step07 reaches Step08 with the required headers, receiver delivery and MPL are as expected.
- Review every generated Partner Directory entry against sections 1-3; validate with `testMode` and one real message per interface on a non-production tenant.
- Not for IDoc, non-XI or other routing patterns without re-design.
