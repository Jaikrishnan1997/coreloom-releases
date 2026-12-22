# Pipeline runtimes, Step01 headers, retries, EOIO and outbound flows (reference of coreloom-cpi-pipeline)

Source: cch-engineering/sap-cloud-integration-pipeline-concept-skill@2e87eb1 (MIT), SKILL.md and references: internal-study-notes.md, restated for Coreloom. Community, not SAP-verified.
Script and flow names are those of the reviewed packages (Generic Inbound 1.0.9, Generic Pipelines 1.0.7, Generic Outbound 1.1.1, Templates 1.2.1); read the deployed flow with `coreloom_cpi_read` before relying on any of them [check on the system].
Source precedence when sources disagree: the deployed generic package (its scripts and routes) > current SAP Help for the Pipeline > SAP package documentation > SAP Community posts by SAP product experts > SAP's Pipeline sample scenarios > this reference. Name the conflict; never merge incompatible behaviour silently.

## 1. The three runtimes
| Runtime | Steps | JMS / retry | Inbound conversion (Step03) | Notes |
|---|---|---|---|---|
| Fully Decoupled (async) | scenario Step01 -> generic Step02 inbound -> optional scenario Step03 -> generic Step04 receiver determination -> generic Step05 interface determination -> generic Step06 outbound -> scenario Step07 (-> generic Step08 for XI / IDoc receivers) | yes, a queue between the generic steps | yes | most isolation; separate receiver and interface determination unless bypassed |
| Integrated Messaging Runtime, async | scenario Step01 -> generic integrated async flow (inbound conversion call + combined receiver / interface determination) -> Step06 -> Step07 | yes | yes | routing uses ONE combined determination XSLT |
| Integrated Messaging Runtime, sync | scenario Step01 -> generic integrated sync flow -> one effective target | no JMS, no retry | no (`InboundConversionEndpoint` does not exist here) | request-reply; pipeline-internal headers are removed before the answer returns (section 4) |

## 2. Step01: headers and properties to list for every scenario
For each: source / value, required or optional, purpose, which generic step or script consumes it. Never leave the source of a Partner Directory lookup key unexplained.
| Header | Meaning |
|---|---|
| `SAP_Sender` | sender system or alias; `<Party>.<System>` when parties are used |
| `SAP_SenderInterface` | sender interface; key of the Alternative Partner lookup |
| `SAP_SenderInterfaceNamespace` | only when the interface has a namespace; changes the Alternative Partner structure (`partner-directory.md` section 1) |
| `SAP_MessageType` | when applicable |
| `SAP_ApplicationID` | business key for MPL search (end-to-end monitoring) |
| `tenantStage` | Virtual Landscape option 1 (explicit stage) |
| `SapAuthenticatedUserName` | propagated for Virtual Landscape option 2 (authorized user per stage) |
| `customHeaderProperties` | extra headers that must cross JMS. Reviewed helper accepts pipe-delimited `name:value` pairs (e.g. `itemId:${property.itemId}|region:${property.region}`) or a Base64 JSON map, normalises it and Base64-encodes it for JMS. It is NOT a comma-separated list of names |
| `testMode` | `'true'`: processed, MPL custom status `ErrorInTestMode`, no outbound call; survives JMS. (Pipelines 1.0.7 / Outbound 1.1.1 fixed a lower-case check on this header) |
| `_dc_*` | dynamic-configuration headers for Step07 and adapters; always pass the JMS filter |
| `partnerID` | only when deliberately overriding the Alternative Partner lookup |
| `InOrderRouteOption` (Partner Directory, not a header) | required for XI / IDoc EOIO (section 6) |

Headers that survive the JMS boundary in the reviewed Step02 / integrated async filter: `SAP_Sender(.*)`, `SAP_Receiver(.*)`, `maxJMSRetries`, `SAP_ApplicationID`, `customX(.*)`, `testMode`, `partnerID`, `customHeaderProperties`, `dc(.*)`, `auditLogHeader`, tenant stage headers, `SapQualityOfService`, `SapQueueId` (async), `SapAuthenticatedUserName`, `SAP_CreatedTime`.
Any other custom header is lost unless named in `customHeaderProperties`. Exchange properties never cross JMS or ProcessDirect on their own.

## 3. Partner Directory lookup in the inbound step (reviewed scripts)
- Configuration scenario: without namespace the lookup is agency = sender, scheme = `SenderInterface`, id = interface; with namespace agency = sender, scheme = interface (with `&`, `%`, `/` replaced by `_`), id = namespace. No entry found -> fallback partner ID `<sender>~<interface>`.
- `bypassOption` (exchange property, computed by `readBypassOptionFromPD` in Step01 for XI / IDoc and again in the generic inbound flow after JMS, because properties do not survive JMS):
| Value | Set by | Meaning |
|---|---|---|
| `p2p` | inbound script | `receiverDetermination` String Parameter AND `interfaceDetermination_<alias>` String Parameter found: both determinations skipped |
| `skipRcvDet` | inbound script | only `receiverDetermination` String Parameter found: receiver determination skipped, interface determination still runs |
| `skipIfDet` | receiver determination step | receiver resolved by XSLT that already carries the interfaces: interface determination skipped |
- Inbound conversion endpoint, highest first (introduced Generic Pipelines 1.0.6): header `customXInboundConversionEndpoint` (from an upstream exit) -> `InboundConversionEndpoint_<SenderParty>.<SenderAlias>` -> `InboundConversionEndpoint_<SenderAlias>` -> `InboundConversionEndpoint`.
  Only add Step03 when the user confirmed a structural conversion before routing (IDoc to XML, canonical format); otherwise omit the parameter and the step.

## 4. Determination steps
- Step04 receiver determination: reads `ReceiverNotDeterminedType` (`Error` default, `Ignore`, `Default`) and, for `Default`, `ReceiverNotDeterminedDefault`. The XSLT output also has `<ReceiverNotDetermined><Type>` - which one wins is [check on the system]. Explain the chosen behaviour.
- Step05 interface determination (Fully Decoupled): reads Binary Parameter `pd:<partnerID>:interfaceDetermination_<receiverAlias>:Binary`; an iterating splitter on `/ns0:Interfaces/Interface`, not parallel, stop on first error, in DOCUMENT order.
  Per split it sets `SAP_ReceiverInterfaceIndex` (from `Index`, monitoring only - it does not sort), `SAP_OutboundProcessingEndpoint` (from `Service`, the Step07 ProcessDirect address) and `SAP_ReceiverInterface` (from `Name`, shown in MPL - always fill it).
- Integrated Sync, before answering, deletes (case-insensitive) `SAP_ReceiverAlias`, `partnerid`, `auditlogheader`, `SAP_SenderInterface`, `tenantstage`, `SAP_Sender`, `SAP_OutboundProcessingEndpoint`, `dc(.*)`, `customheaderproperties`, `xsltmapping`, `SAP_ReceiverInterfaceIndex`; from Generic Pipelines 1.0.6 `SAP_Receiver` is no longer removed. The caller does not see the others.

## 5. Retries, queues and errors (async runtimes only)
- Partner Directory String Parameter `MaxJMSRetries` (PascalCase) -> runtime header `maxJMSRetries` (camelCase); read only by the generic inbound flow, not again by Step04 / Step05. Default when missing: 5 - set it explicitly.
- Limit check in the reviewed flows: Fully Decoupled Step02 and Step06 stop when retries >= limit or the limit is `0`; the integrated async inbound flow uses a strict "greater than". Confirm the operator in the deployed flow before stating the exact number of attempts.
- Skip-retry profile (Templates 1.2.x helpers, version-sensitive): String Parameter `SkipRetriesProfile` per partner ID overrides a global value-mapping configuration (`CustomXSkipRetries` true / false, `CustomXSkipRetriesSource` Default / ValueMapping / PartnerDirectory); invalid or missing values mean "retry". Additive to `MaxJMSRetries`.
- Queue names come from the externalised iFlow parameter `PipelineJMSQueuePrefix`, not from Partner Directory: `<prefix>Q01` inbound, `Q02` receiver-specific path, `Q03` Step04 input, `Q04` Step05 input, `Q01_DLQ` dead letter. Generic Outbound Step06 can add `PipelineJMSQueueSuffix` for a receiver-specific queue `<prefix>Q04<suffix>` (+ `_DLQ`).
  Queue names: `[A-Za-z0-9_]`, at most 80 characters in total - count prefix, fixed part and suffix.
- `ReceiverSpecificQueue` (String Parameter, usually on the receiver partner) routes to a receiver-specific outbound queue.
- Keep apart: JMS retry, DLQ, retry via the parent flow (MPL custom status `RetryViaParentFlow` set in a Step07 exception subprocess) and the optional data-store restart extension (an extension, not base behaviour). `restoreMessage` restores the original payload from the DLQ (fixed for non-XML payloads in 1.0.6 / 1.1.0).
- JMS queues are a licensed, limited tenant resource; a design that creates one queue per sender context must state the count.

## 6. XI / IDoc inbound with Exactly Once In Order (Generic Inbound 1.0.9)
- Step01 detects EOIO early and skips most pipeline steps. XI: `SapQualityOfService = ExactlyOnceInOrder`, queue in `SapQueueId`. IDoc: adapter headers `SapPlainSoapQoS` / `SapPlainSoapQueueId` (from control-record field ARCKEY) are mapped to the same two headers.
- String Parameter `InOrderRouteOption` on the configuration-scenario partner ID (compared case-insensitively):
| Value | Effect | Downstream work |
|---|---|---|
| `ExclusiveQueue:UseSenderContextAsQueue` | to an exclusive JMS queue named after the incoming queue id | one flow with an exclusive JMS sender queue of that name per queue id; one consumer keeps order; good only for few, static queue ids |
| `ExclusiveQueue:<queue name>` | to the configured exclusive queue | the consumer flow on that queue |
| `ProcessDirect:<endpoint>` | synchronous call of the target flow | the target flow implements the ordering; optionally `receiverDetermination` or `SAP_Receiver` set, because normal receiver determination is bypassed |
- Missing or invalid value: the message fails with custom status `ConfigurationOptionNotSupported`; there is no default route.
- XI to XI route-through: ProcessDirect target may be the generic XI Step08; QoS and queue id pass to the XI receiver adapter (also dynamic queue ids); the sender system restarts after a failure.

## 7. Generic outbound Step08 (XI and IDoc receivers, Generic Outbound 1.1.x)
- Receiver parties supported; when a Partner Directory parameter ID ends with the receiver interface, write `/` as `_` in that ID (values keep `/`).
- XI parameters as String Parameters: `InterfaceNameDetermination_<Receiver>` (with party: `_<ReceiverParty>.<Receiver>`), `InterfaceNamespaceDetermination_<InterfaceSuffix>`, connection settings `XIEndpoint`, `XICredentialName`, `XIProxyType`, `XIAuthenticationType` suffixed `_<Receiver>_<InterfaceSuffix>` on the scenario partner, or `_<ActualBusinessSystem>` on a party partner ID.
  A lower-case first letter of the parameter ID is also read.
- IDoc: externalised `EnableControlRecordCheck` (default true; false leaves EDIDC validation to the receiving SAP system). Override list of EDIDC fields, highest first: header `SAP_IDoc_EDIDC_overrideControlRecordParameters` -> String Parameter `OverrideControlRecordParameters_<InterfaceSuffix>` -> externalised `OverrideControlRecordParameters`.
  Field values: header `SAP_IDoc_EDIDC_<Field>` before String Parameter `<Field>_<InterfaceSuffix>` (e.g. `RCVPOR_...`, `RCVPRN_...`).
- Edge Integration Cell: dedicated XI-on-Edge and IDoc-on-Edge Step08 flows; proxy type Internet only in the introduced release (OnPremise unsupported) [check on the system].
- The SAP-side partner profile, port and logical system for the IDoc remain the backend's configuration (`coreloom-integration` IDoc reference).

## 8. Custom exits
| Exit | Configuration |
|---|---|
| global pre-processing (all generic flows) | externalised `CustomXPreGlobal_Enabled`, `CustomXPreGlobal_Endpoint` |
| scenario pre-processing | String Parameters `CustomXPreEnabled`, `CustomXPreEndpoint_<Step>` (checked first, e.g. `_08`) then `CustomXPreEndpoint` |
| Step08 pre-transmission | exit receives `customXPipelineStep = 08`, `customXProtocol = xi` or `idoc` |
| post-processing after Step06 | global `CustomXPostGlobal_Enabled` / `_Endpoint`; scenario `CustomXPostEnabled`, `CustomXPostEndpoint` (Step06 only) |
| receiver / interface determination | `CustomXRDEndpoint`, `ReuseXRDEndpoint` (fallback), `CustomXIDEndpoint` (Step05, Fully Decoupled) |
| error pre-processing | externalised `CustomXErrorPre_Enabled`, `CustomXErrorPre_Endpoint` (before standard error handling) |
In the IDoc Step01 the custom exit runs before the custom-header script, so values it sets can enter `customHeaderProperties`. Copied template flows keep their allowed-header list and exception subprocess.

## 9. Interface split with order AND no duplicate on retry (Fully Decoupled)
Step05 replays every interface from the first one on a retry, so receivers that already got the message get it again. When both order and per-interface idempotency are required, build it in Step07 (SAP sample: scenario 3, in-order Step07):
1. Step07 receives via ProcessDirect from Step06.
2. A Sequential Multicast fans out to one branch per target interface; order from its routing sequence table.
3. Each branch: local process with the mapping for that interface -> Content Modifier property `SplitMessageID = ${header.UniqueID}_Branch<N>` -> Idempotent Process Call (skip on duplicate, message id = that property) around the outbound ProcessDirect call.
4. On retry only unfinished branches run. The exception subprocess sets MPL custom status `RetryViaParentFlow`.
`UniqueID` must reach Step07 (add it to `customHeaderProperties` if it is not a standard pipeline header). Integrated runtimes have no equivalent generic splitter step.

## 10. Reviewing an exported pipeline scenario (read only)
Read with `coreloom_cpi_read` / `coreloom_cpi_diff`: process model, scripts, XSLT, mappings, externalised parameters, JMS queues, ProcessDirect addresses, routes, exception subprocesses, allowed headers, package metadata. Build an evidence table of the actual Partner Directory lookups and their defaults; where the flow and documentation differ, report both with the package version.
Run a script only through `coreloom_cpi_groovy_run` with masked sample payloads.

## 11. Test and monitoring checklist
- [ ] `testMode` run on a development / quality tenant: MPL shows `ErrorInTestMode`, no outbound call
- [ ] MPL carries `SAP_ApplicationID`, sender, receiver, `SAP_ReceiverInterface`
- [ ] negative cases: no Alternative Partner (fallback id), receiver not determined, receiver down (retries until the limit, then DLQ), duplicate after retry
- [ ] EOIO: two messages of one queue id processed in order; invalid `InOrderRouteOption` fails with `ConfigurationOptionNotSupported`
- [ ] sync: caller receives no pipeline-internal headers
