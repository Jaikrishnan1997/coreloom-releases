# Template: behaviour definition and projection behaviour of the request object (reference of coreloom-abap-coding)

Status: 7.58 syntax (strict ( 2 ), side effects), pattern of SAP's 2023 reference scenario. No offline tool checks a behaviour definition; the pack's contract test only proves that every handler declared here exists in `template-rap-pool.md`. NOT yet activated as written: live proof pending. Below 7.58: `rap-services-errors.md` section 2.
Belongs to `template-rap-bo.md` (same names). Before proposing, walk `selfcheck-bdef-dcl.md` on your copy.

## 1. Behaviour definition ZR_XxRequest
<!-- file: zr_xxrequest.bdef -->
```bdef
managed implementation in class zbp_r_xxrequest unique;
strict ( 2 );
with draft;

define behavior for ZR_XxRequest alias Request
persistent table zxx_req
draft table zxx_req_d
etag master LocalLastChangedAt
lock master total etag LastChangedAt
authorization master ( global, instance )
{
  field ( numbering : managed, readonly ) RequestUuid;
  field ( readonly ) RequestStatus, CreatedBy, CreatedAt, LocalLastChangedBy, LocalLastChangedAt, LastChangedAt;
  field ( mandatory ) RequestId, Plant;

  create;
  update;
  delete ( features : instance );
  association _Item { create ( features : instance, authorization : update ); with draft; }

  action ( features : instance, authorization : update ) release result [1] $self;

  determination setInitialStatus on modify { create; }
  validation validateRequestId on save { create; field RequestId; }
  validation validatePlant on save { create; field Plant; }
  determine action checkHeader { validation validateRequestId; validation validatePlant; }

  side effects
  {
    action release affects field RequestStatus, permissions ( action release );
    determine action checkHeader executed on field RequestId, field Plant affects messages;
  }

  draft action Edit;
  draft action Activate optimized;
  draft action Discard;
  draft action Resume;
  draft determine action Prepare
  {
    validation validateRequestId;
    validation validatePlant;
    validation Item~validateQuantity;
  }

  mapping for zxx_req
  {
    RequestUuid        = req_uuid;
    RequestId          = req_id;
    Plant              = werks;
    RequestStatus      = req_status;
    RequestText        = req_text;
    CreatedBy          = created_by;
    CreatedAt          = created_at;
    LocalLastChangedBy = local_last_changed_by;
    LocalLastChangedAt = local_last_changed_at;
    LastChangedAt      = last_changed_at;
  }
}

define behavior for ZR_XxRequestItem alias Item
persistent table zxx_req_i
draft table zxx_req_i_d
etag master LocalLastChangedAt
lock dependent by _Request
authorization dependent by _Request
{
  field ( numbering : managed, readonly ) ItemUuid;
  field ( readonly ) RequestUuid, NetAmount, LocalLastChangedAt;
  field ( mandatory ) RequestedQuantity;

  update;
  delete;
  association _Request { with draft; }

  determination calcAmount on modify { create; field RequestedQuantity, NetPrice; }
  validation validateQuantity on save { create; field RequestedQuantity; }

  side effects
  {
    field RequestedQuantity affects field NetAmount;
    field NetPrice affects field NetAmount;
  }

  mapping for zxx_req_i
  {
    ItemUuid           = item_uuid;
    RequestUuid        = req_uuid;
    Material           = matnr;
    RequestedQuantity  = menge;
    QuantityUnit       = meins;
    NetPrice           = netpr;
    NetAmount          = netwr;
    CurrencyCode       = waers;
    LocalLastChangedAt = local_last_changed_at;
  }
}
```
Header clause order: the pack's one order (`rap-eml.md` section 2).

## 2. What each declaration obliges the pool to contain
| Declared here | Handler in `template-rap-pool.md` |
|---|---|
| authorization master ( global ) | get_global_authorizations (create, update, delete, Edit) |
| authorization master ( instance ) | get_instance_authorizations (update, delete, Edit - release and the item create follow update) |
| features : instance on delete, release, _Item create | get_instance_features |
| action release | release |
| determination setInitialStatus | setinitialstatus |
| validation validateRequestId, validatePlant | validaterequestid, validateplant |
| determination calcAmount, validation validateQuantity (Item) | lhc_item: calcamount, validatequantity |
| draft actions, determine actions, create / update / delete, numbering : managed | none - the framework implements them |
A declaration without its handler, or a handler without its declaration, is an activation error of the pool. Remove both or neither.

## 3. Projection behaviour ZC_XxRequest
<!-- file: zc_xxrequest.bdef -->
```bdef
projection;
strict ( 2 );
use draft;
use side effects;

define behavior for ZC_XxRequest alias Request
use etag
{
  use create;
  use update;
  use delete;
  use action release;
  use action checkHeader;
  use action Edit;
  use action Activate;
  use action Discard;
  use action Resume;
  use action Prepare;
  use association _Item { create; with draft; }
}

define behavior for ZC_XxRequestItem alias Item
use etag
{
  use update;
  use delete;
  use association _Request { with draft; }
}
```

## 4. Add only when needed
- Authorization depends on a value the user types (the plant of a NEW request): `create ( precheck ); update ( precheck );` plus `draft action Resume with additional implementation;` - the instance check sees only the persisted plant. Each adds a handler.
- Events, logs, API calls at save: `with additional save` on the entity; it adds a saver class.
- A business number drawn by the system: field readonly + `determination ... on save { create; }` reading a number range, instead of the typed id and its validation.

## 5. Closing checklist
- [ ] section 2 holds line by line for your copy: every declaration has its handler and the reverse
- [ ] Prepare lists every validation of every entity; each mandatory field has a validation
- [ ] every action and every derived field has a side effect; the determine action is used in the projection
- [ ] the projection uses exactly the operations the UI offers; `use etag` on every entity
- [ ] typed organisational values that decide authorization are prechecked, or the plan says why not
