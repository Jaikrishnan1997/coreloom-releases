# Activation results: quirks by message (reference of coreloom-activation)

Read when an activation reports an error or a warning, or objects stay inactive. Lessons from real 7.58 runs (R-numbers: recipes).

## Quirks
- Quirks: ED064 on a batch -> retry singly; parent activated but only parts inactive -> add the parts; timeout -> re-read the inactive list before retrying; failed activation leaves a new INACTIVE version while the old stays active (compare with `?version=active`, and the next change activates the pending version).
- Text pool FORMAT (7.58): selections use a bare `@DDICReference` line (never `@DDICReference:true` - SAP answers "Cannot parse the source code, due to invalid syntax"); `@MaxLength:n` only for symbols. Every PARAMETERS / SELECT-OPTIONS needs a selection text (text, or ddicReference: true) and every TEXT-xxx a symbol: the pre-card gate check "Text elements" refuses the plan otherwise (R050).
- Text pools (PROG/PX, parentUri = the program) are saved INACTIVE and activate only in a SECOND request after the program; one request holding both activates only the pool, silently. Then re-read the inactive list (R031).
- DCL: a role inheriting from ZI_X activated in the same wave as ZI_X's role warns "does not yield any access conditions": activate it once more alone after the wave; only a repeated warning counts (R033).
- An object still locked (also by your own session) is not activated: release the lock first (R037). No empty `parentUri` in activation bodies (R038).
- Transport checks take VIT object names (views, search helps, transactions, TMG, Smart Forms) literally: send them in upper case (R032).
- A DDIC activation error after the write ("No active domain MBLNR available", seen live): the objects are in SAP, inactive.
  A NEW domain or data element of the plan: `chg_revise` with source = its corrected definition as JSON of the fields that change (`{"domain":"BELNR"}`), then `chg_execute`.
  SAP is asked first whether what it references exists; the approval stays; the object is written again and the plan activated again.
  Only after a failed activation or a write SAP refused; a value table, search help or parameter id can be removed (`"valueTable":""`), never set or changed - that is a new plan.
  A domain / data element of the classic helper line, or not a new object of this plan: a new assessment, then ONE plan with `changes` for the corrected definition and `activate_only` for the other inactive objects (proven in a live delivery).
