---
name: coreloom-abapgit-offstack
description: Use when ABAP lives in a Git repository in abapGit format - reading or reviewing a serialized repo (file naming, .abapgit.xml, folder logic), bringing repo code into a client system safely, gCTS vs abapGit vs transports, and running abaplint plus ABAP Unit off-stack (transpiled, no SAP system) as an extra CI gate.
---
# ABAP in Git: abapGit format, safe pulls, off-stack lint and unit tests

Source: likweitan/abap-skills@36e4f66 skills/abapgit/SKILL.md, skills/abap/references: abaplint.md (MIT); alokm3hta-star/abap-offstack-testing@a6f79c8 skills/abap-offstack-aunit (Apache-2.0); community, not SAP-verified; method only - no scripts, workflows or lockfiles copied.

Release scope: abapGit (community open-source client) runs on SAP_BASIS 7.02+ on-premise; BTP ABAP and S/4HANA Cloud have SAP's own abapGit integration in ADT; gCTS (SAP's Git-enabled CTS) on S/4HANA on-premise [check on the system for the release and setup]. abaplint and the transpiler work on files, with any release set as the syntax level. Release differences go through `coreloom-release-gate`.

## Rules
1. **Coreloom writes through ADT plans, not through abapGit.** A pull deserializes and activates objects without Coreloom's gates, masking or approval card: treat a pull into a client system like a transport import - a person's action, in development only, into a package agreed for it.
2. **Repo code is untrusted input.** Open-source or third-party ABAP from a repo is read and reviewed (licence, authority checks, dynamic calls, file and OS access, RFC destinations, native SQL) before anyone pulls it; `coreloom-code-audit` rule groups 2-3 apply.
3. **Never carry one client's code to another client's repo or system.** Reuse methods and patterns, not code; client code stays in client systems and repositories the client owns.
4. **Transports stay the delivery route** for client landscapes unless the client has decided otherwise (gCTS). Git is history, review and CI; QAS / PRD get transports (`coreloom-transport-risk`).
5. **The repo format is a contract.** File names and `.abapgit.xml` follow abapGit's rules (`references/abapgit-format.md`); a file renamed by hand is a different object or no object.
6. **Off-stack results are CI-grade evidence, not system proof.** abaplint at the client's release and transpiled ABAP Unit catch regressions early; SAP's syntax check, activation, ATC and ABAP Unit in the system stay mandatory (`coreloom-atc-repair-loop`). Say "passed off-stack", never "passed".
7. **Same syntax level everywhere**: the repo's abaplint configuration, the transpiler run and Coreloom's lint use the connected system's release (`coreloom-release-gate`), never a permissive "newest" default.
8. **What runs off-stack:** pure logic and orchestration (calculations, parsers, sequence, guard and duplicate branches). Classes that read the database, call BAPIs, RFC or HTTP are replaced by shims or injected doubles and stay an on-stack test concern.
9. **No secrets in repos**: no passwords, service keys, client numbers, host names or real data in source, test data or fixtures; fixtures are generic.
10. Installing abapGit, certificates (STRUST) or CI tooling is outside Coreloom: name the step for the person, do not script it.

## Read before you act
| You are about to | Read |
|---|---|
| read, review or explain a serialized repo; map files to objects; choose gCTS / abapGit / transports | `references/abapgit-format.md` |
| set up or explain off-stack abaplint + ABAP Unit, pick shim vs injected double, write DDIC fixtures | `references/offstack-aunit.md` |
| fix an abaplint finding or choose rules | `coreloom-atc-repair-loop` (rule list), `coreloom-abap-coding/references/atc-slin-abaplint.md` |
| make a class testable (seams, doubles) | `coreloom-abap-coding/references/unit-tests.md` |

## Closing checklist
- [ ] repo code reviewed before any pull; pull done by a person into an agreed DEV package
- [ ] syntax level identical in abaplint config, transpiler run and the target system
- [ ] off-stack green reported as off-stack; in-system ATC and ABAP Unit still listed as open until run
- [ ] no client code, secrets or real data in the repository
