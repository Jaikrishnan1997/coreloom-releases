# abapGit repository format and Git workflows (reference of coreloom-abapgit-offstack)

Source: likweitan/abap-skills@36e4f66 skills/abapgit/SKILL.md (MIT), community, not SAP-verified; file-naming table from abapGit's documented serializer conventions (doc). Status: doc; abapGit changes between versions - confirm unusual object types on the abapGit version in use [check on the system].

## 1. Repository settings (`.abapgit.xml` in the repo root)
| Setting | Meaning |
|---|---|
| MASTER_LANGUAGE | original language of texts (one letter, e.g. E) - translations are separate |
| STARTING_FOLDER | root folder of objects, usually `/src/` |
| FOLDER_LOGIC | PREFIX: a subpackage folder is the package name minus the parent's prefix (subpackage must start with the parent name); FULL: folder = full package name; newer versions also MIXED [check on the system] |
| IGNORE | repo files that are not objects (README, licence, CI files) |
| REQUIREMENTS | software components and minimum release / SP the repo needs |
- `package.devc.xml` in each folder describes the package. A pull creates the packages it finds (with the person's package-creation rights).
- Language version, translation handling and other options exist in newer abapGit versions; read them from the file, do not add options the installed version does not know.

## 2. File names -> objects
Names are lower case; namespaces `/NS/` become `#ns#`.
| File | Object |
|---|---|
| `zcl_x.clas.abap` + `.clas.xml` | global class (definition + implementation) |
| `zcl_x.clas.locals_def.abap`, `.clas.locals_imp.abap`, `.clas.macros.abap` | local types, local implementations, macros of the class |
| `zcl_x.clas.testclasses.abap` | local test classes - ABAP Unit goes here |
| `zif_x.intf.abap` + `.intf.xml` | interface |
| `zprog.prog.abap` + `.prog.xml` | program (screens, GUI status, texts in the XML) |
| `zfg.fugr.xml`, `zfg.fugr.lzfgtop.abap`, `zfg.fugr.saplzfg.abap`, `zfg.fugr.<fm>.abap` (function module interfaces live in `zfg.fugr.xml`; extra `.xml` files only per include) | function group, its includes and modules |
| `zi_x.ddls.asddls` + `.ddls.xml` | CDS data definition |
| `zi_x.dcls.asdcls` | CDS access control |
| `zc_x.ddlx.asddlxs` | metadata extension |
| `zr_x.bdef.asbdef` | behaviour definition |
| `zui_x.srvd.srvdsrv`, `zui_x_o4.srvb.xml` | service definition, service binding |
| `ztab.tabl.xml`, `zde.dtel.xml`, `zdom.doma.xml`, `ztt.ttyp.xml` | table / structure, data element, domain, table type |
| `zmsg.msag.xml` | message class |
| `zenh.enho.xml` / `.enhs.xml` | enhancement implementation / spot |
Unknown extension = object type abapGit does not serialize on that version: it is not in the repo, whatever the README says.

## 3. Reading a repo with Coreloom
- Map each file to its object with the table; list objects by type and package before reviewing.
- Compare with the system: same name in the client system (`sap_object_info`) -> conflict or version drift, report it; never overwrite by pull.
- Dependencies: objects the repo uses but does not contain (SAP objects, other Z objects) must exist in the target release - check with the signature cards, not by assumption.
- Licence file and headers decide whether the code may be used at all; no licence = not usable without the author's permission.

## 4. Git, gCTS and transports
| Aspect | Transports | abapGit (community) | gCTS (SAP) |
|---|---|---|---|
| delivery to QAS / PRD | standard | not intended for client landscapes | yes, by Git commits and pulls in each system [check on the system] |
| history and review | versions per object, request texts | commits, branches, pull requests | commits, branches |
| rollback | new request with old versions | revert commit + pull (re-activates) | revert commit + pull |
| fits | every client landscape | open source, own products, backups, review, CI | landscapes that decided for it |
- Hybrid used by many teams: develop in DEV, push to Git for history and CI, deliver by transport. One DEV system per branch; branches do not isolate objects inside one SAP system (one active version per object).
- A pull of an older commit is a change like any other: same gates afterwards (activation, ATC, tests).

## 5. Troubleshooting (for the person doing the pull)
| Symptom | Cause |
|---|---|
| TLS / handshake error | Git host certificate missing in the SSL client identity (STRUST) - Basis step |
| object locked | the object is in another open request: coordinate, do not force |
| "not supported" object type | abapGit version does not serialize it; update or create the object manually |
| activation errors after pull | missing dependency or release-specific syntax in the repo |
| authorization error | development authorization (S_DEVELOP) or package rights missing |
